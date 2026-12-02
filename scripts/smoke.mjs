#!/usr/bin/env node
import { spawnSync } from "node:child_process";
/**
 * Browser smoke test for the built deck.
 *
 * `vitest` covers the server contract; this covers what only a browser can see: that each
 * entry actually renders, that no console error or failed request slips through, that fonts
 * load, that the printed page count matches the sequence, and that the accessibility
 * invariants (named controls, no unmounted SVG) hold.
 *
 * Usage:
 *   npm run smoke                 # build + verify
 *   npm run smoke -- --no-build   # reuse the current dist/
 *
 * Needs Chrome/Chromium (see scripts/find-chrome.mjs). Runs in CI: the runner image ships
 * Google Chrome, otherwise `npx playwright install chromium` satisfies it.
 */
import { existsSync } from "node:fs";
import { chromium } from "playwright-core";
import { preview } from "vite";
import { findChrome } from "./find-chrome.mjs";

const skipBuild = process.argv.includes("--no-build");
const results = [];
let failures = 0;

function check(label, ok, detail = "") {
  results.push(`${ok ? "PASS" : "FAIL"}  ${label}${detail ? `  [${detail}]` : ""}`);
  if (!ok) failures += 1;
}

if (!skipBuild) {
  const npm = process.platform === "win32" ? "npm.cmd" : "npm";
  const build = spawnSync(npm, ["run", "build"], { stdio: "inherit" });
  if (build.status !== 0) {
    console.error("构建失败，冒烟测试中止。");
    process.exit(build.status ?? 1);
  }
}

if (!existsSync("dist/index.html")) {
  console.error("dist/ 里没有构建产物，请先 npm run build（或去掉 --no-build）。");
  process.exit(1);
}

const server = await preview({ preview: { host: "127.0.0.1", port: 4173, strictPort: false } });
let browser;

try {
  const origin = new URL(server.resolvedUrls.local[0]).origin;
  const base = server.config.base;
  const root = `${origin}${base}`;

  browser = await chromium.launch({ executablePath: findChrome(), args: ["--no-sandbox", "--disable-dev-shm-usage"] });

  const pageErrors = [];
  const failedRequests = [];
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  context.on("page", (page) => {
    page.on("console", (msg) => {
      if (msg.type() === "error") pageErrors.push(`${page.url()}: ${msg.text().slice(0, 160)}`);
    });
    page.on("pageerror", (err) => pageErrors.push(`${page.url()}: ${err.message.slice(0, 160)}`));
    page.on("requestfailed", (req) => {
      // A media element that the demo pauses mid-flight aborts on purpose.
      if (req.resourceType() === "media") return;
      failedRequests.push(`${page.url()}: ${req.url().replace(origin, "")}`);
    });
    page.on("response", (res) => {
      if (res.status() >= 400)
        failedRequests.push(`${page.url()}: HTTP ${res.status()} ${res.url().replace(origin, "")}`);
    });
  });

  const visit = async (path, expect) => {
    const page = await context.newPage();
    await page.goto(`${root}${path}`, { waitUntil: "networkidle", timeout: 30_000 });
    await page.waitForTimeout(600);
    const snapshot = await page.evaluate(() => {
      const named = (el) =>
        // biome-ignore lint/performance/useDomNodeTextContent: accessible name = what is rendered
        (el.getAttribute("aria-label") || el.getAttribute("title") || el.innerText || "").trim();
      return {
        // biome-ignore lint/performance/useDomNodeTextContent: rendered text only; textContent would include aria-hidden content
        text: document.body.innerText.replace(/\s+/g, " ").trim(),
        fonts: document.fonts.status,
        pages: document.querySelectorAll(".print-page").length,
        lang: document.documentElement.lang,
        h1: document.querySelectorAll("h1").length,
        unnamedControls: [...document.querySelectorAll("button, a")].filter((el) => !named(el)).length,
        unnamedSvg: [...document.querySelectorAll("svg")].filter(
          (svg) =>
            !svg.closest('[aria-hidden="true"]') &&
            !svg.getAttribute("aria-hidden") &&
            !svg.getAttribute("aria-label") &&
            !svg.querySelector("title"),
        ).length,
      };
    });
    check(`${path} renders`, snapshot.text.includes(expect), expect);
    check(`${path} fonts loaded`, snapshot.fonts === "loaded", snapshot.fonts);
    check(
      `${path} lang + single h1`,
      snapshot.lang === "zh-CN" && snapshot.h1 === 1,
      `${snapshot.lang}/${snapshot.h1}`,
    );
    check(`${path} every control named`, snapshot.unnamedControls === 0, String(snapshot.unnamedControls));
    check(`${path} every svg labelled or hidden`, snapshot.unnamedSvg === 0, String(snapshot.unnamedSvg));
    await page.close();
    return snapshot;
  };

  // The bare form is the URL the printed QR codes carry: it must survive in a real browser.
  const bare = await context.newPage();
  const response = await bare.goto(`${origin}${base.replace(/\/$/, "")}`, { waitUntil: "networkidle" });
  const landed = new URL(bare.url());
  check(
    "bare base URL resolves",
    response.status() === 200 &&
      landed.pathname === base &&
      // biome-ignore lint/performance/useDomNodeTextContent: rendered text only
      (await bare.evaluate(() => document.body.innerText.length)) > 0,
    `${landed.pathname} ${response.status()}`,
  );
  await bare.close();

  await visit("/", "第 1 / 28 页");
  await visit("/present.html", "第 1 / 30 页");
  await visit("/present.html?presenter", "开始计时");
  const printPages = await visit("/print.html?preset=slide", "打印");
  check("print entry paginates the full sequence", printPages.pages === 28, String(printPages.pages));

  // Interaction: deep link, keyboard paging, overview dialog, theme persistence.
  const page = await context.newPage();
  await page.goto(`${root}#/pretrain/2`, { waitUntil: "networkidle" });
  await page.waitForTimeout(400);
  check(
    "deep link lands on the slide and step",
    // biome-ignore lint/performance/useDomNodeTextContent: rendered text only
    (await page.evaluate(() => document.body.innerText)).includes("第 2 步"),
  );
  await page.keyboard.press("ArrowRight");
  await page.waitForTimeout(200);
  const moved = (await page.evaluate(() => location.hash)).length > 2;
  check("keyboard paging updates the hash", moved);
  await page.keyboard.press("g");
  await page.waitForTimeout(400);
  check("overview dialog opens on G", await page.evaluate(() => !!document.querySelector('[role="dialog"]')));
  check(
    "focus moves into the dialog",
    await page.evaluate(() => !!document.querySelector('[role="dialog"]')?.contains(document.activeElement)),
  );
  await page.keyboard.press("Escape");
  const closed = await page
    .waitForFunction(() => !document.querySelector('[role="dialog"]'), null, { timeout: 3000 })
    .then(() => true)
    .catch(() => false);
  check("escape closes the dialog", closed);
  await page.keyboard.press("d");
  await page.waitForTimeout(200);
  check(
    "theme toggle writes html[data-theme]",
    (await page.evaluate(() => document.documentElement.dataset.theme)) === "dark",
  );

  // The closing page is printed, mailed and photographed: its text must match its QR payload.
  await page.goto(`${root}#/sign-off`, { waitUntil: "networkidle" });
  await page.waitForTimeout(400);
  const signOff = await page.evaluate(() => ({
    // biome-ignore lint/performance/useDomNodeTextContent: rendered text only
    text: document.body.innerText.replace(/\s+/g, " "),
    labels: [...document.querySelectorAll("svg[role='img']")].map((svg) => svg.getAttribute("aria-label") ?? ""),
  }));
  const deckUrl = signOff.labels.find((label) => label.includes("演示文档")) ?? "";
  const printed = signOff.text.match(/hihusky\.com\/ai-101-deck/)?.[0] ?? "";
  check(
    "sign-off prints the address its code encodes",
    deckUrl.includes("https://hihusky.com/ai-101-deck") && printed === "hihusky.com/ai-101-deck",
    printed,
  );
  check("sign-off shows both codes", signOff.labels.length === 2, String(signOff.labels.length));
  await page.close();

  check("no console errors", pageErrors.length === 0, pageErrors.slice(0, 3).join(" | "));
  check("no failed requests", failedRequests.length === 0, failedRequests.slice(0, 3).join(" | "));
} finally {
  await browser?.close();
  await new Promise((done) => server.httpServer.close(done));
}

console.log(results.join("\n"));
console.log(
  failures === 0 ? `\n✓ 全部通过（${results.length} 项）` : `\n✗ ${failures} 项失败（共 ${results.length} 项）`,
);
process.exit(failures === 0 ? 0 : 1);
