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
/**
 * Rendered text of the page.
 *
 * `innerText`, not `textContent`: these assertions are about what a visitor actually sees, so
 * `aria-hidden` decorations and not-yet-revealed steps must not count. That makes the
 * `useDomNodeTextContent` advice inapplicable — kept in one place with one reason instead of
 * repeated at every call site.
 */
// biome-ignore lint/performance/useDomNodeTextContent: assertions are about rendered text, not the DOM source
const renderedText = (page) => page.evaluate(() => document.body.innerText);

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
  /** Every audio/video fetch the pages make, so "nothing downloads until asked" is verifiable. */
  const mediaRequests = [];
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  context.on("page", (page) => {
    page.on("console", (msg) => {
      if (msg.type() === "error") pageErrors.push(`${page.url()}: ${msg.text().slice(0, 160)}`);
    });
    page.on("pageerror", (err) => pageErrors.push(`${page.url()}: ${err.message.slice(0, 160)}`));
    page.on("request", (req) => {
      if (req.resourceType() === "media") mediaRequests.push(req.url().replace(origin, ""));
    });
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
        // biome-ignore lint/performance/useDomNodeTextContent: an accessible name is rendered text
        (el.getAttribute("aria-label") || el.getAttribute("title") || el.innerText || "").trim();
      return {
        // biome-ignore lint/performance/useDomNodeTextContent: rendered text, not the DOM source
        text: document.body.innerText.replace(/\s+/g, " ").trim(),
        fonts: document.fonts.status,
        pages: document.querySelectorAll(".print-page").length,
        lang: document.documentElement.lang,
        h1: document.querySelectorAll("h1").length,
        unnamedControls: [...document.querySelectorAll("button, a")].filter((el) => !named(el)).length,
        // Print and thumbnail surfaces must be still pictures, and ids must stay unique
        // (SVG gradient ids are document-global).
        staticHome: document.querySelectorAll(".home.is-static").length,
        animatingParts: [...document.querySelectorAll(".home-eq i, .home-notes span, .speaker-eq rect")].filter(
          (el) => getComputedStyle(el).animationName !== "none",
        ).length,
        duplicateIds: (() => {
          const seen = new Map();
          for (const el of document.querySelectorAll("[id]")) seen.set(el.id, (seen.get(el.id) ?? 0) + 1);
          return [...seen.values()].filter((n) => n > 1).length;
        })(),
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
    check(`${path} element ids are unique`, snapshot.duplicateIds === 0, String(snapshot.duplicateIds));
    await page.close();
    return snapshot;
  };

  // The bare form is the URL the printed QR codes carry: it must survive in a real browser.
  const bare = await context.newPage();
  const response = await bare.goto(`${origin}${base.replace(/\/$/, "")}`, { waitUntil: "networkidle" });
  const landed = new URL(bare.url());
  check(
    "bare base URL resolves",
    response.status() === 200 && landed.pathname === base && (await renderedText(bare)).length > 0,
    `${landed.pathname} ${response.status()}`,
  );
  await bare.close();

  await visit("/", "第 1 / 28 页");
  await visit("/present.html", "第 1 / 30 页");
  await visit("/present.html?presenter", "开始计时");
  const printPages = await visit("/print.html?preset=slide", "打印");
  check("print entry paginates the full sequence", printPages.pages === 28, String(printPages.pages));
  check(
    "print snapshot renders the home scene as a still frame",
    printPages.staticHome > 0,
    `${printPages.staticHome} scene(s)`,
  );
  check("nothing animates on the printed page", printPages.animatingParts === 0, String(printPages.animatingParts));

  // Interaction: deep link, keyboard paging, overview dialog, theme persistence.
  const page = await context.newPage();
  await page.goto(`${root}#/pretrain/2`, { waitUntil: "networkidle" });
  await page.waitForTimeout(400);
  check("deep link lands on the slide and step", (await renderedText(page)).includes("第 2 步"));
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

  // Agent live demo: scene must be visible (no opaque overlay) and keep unique SVG defs IDs in overview.
  const mediaBefore = mediaRequests.length;
  await page.goto(`${root}#/agent-live`, { waitUntil: "networkidle" });
  await page.waitForTimeout(400);
  const homeCheck = await page.evaluate(() => {
    const svg = document.querySelector(".home-svg");
    if (!svg) return { ok: false, detail: "missing .home-svg" };
    const rect = svg.getBoundingClientRect();
    const darkWash = svg.querySelector(".dark-wash");
    const darkOpacity = darkWash ? Number.parseFloat(getComputedStyle(darkWash).opacity) : Number.NaN;
    const opaqueSolidOverlays = [...svg.querySelectorAll('rect[width="900"][height="680"]')].filter((el) => {
      const style = getComputedStyle(el);
      const fill = el.getAttribute("fill") ?? "";
      return !fill.startsWith("url(") && Number.parseFloat(style.opacity) >= 0.9;
    }).length;
    const ok = rect.width > 100 && rect.height > 100 && darkOpacity < 0.5 && opaqueSolidOverlays === 0;
    return {
      ok,
      detail: `${Math.round(rect.width)}x${Math.round(rect.height)} dark=${darkOpacity} solid=${opaqueSolidOverlays}`,
    };
  });
  check("agent-live renders visible home scene", homeCheck.ok, homeCheck.detail);
  // 4.3 MB of music that nobody asked for is the kind of cost that only shows up on venue Wi-Fi.
  check(
    "agent slide downloads no audio until it is asked to play",
    mediaRequests.length === mediaBefore,
    mediaRequests.slice(mediaBefore).join(" | "),
  );

  await page.keyboard.press("g");
  await page.waitForTimeout(300);
  const dupSvgIds = await page.evaluate(() => {
    const seen = new Set();
    let dups = 0;
    for (const el of document.querySelectorAll("svg [id]")) {
      if (seen.has(el.id)) dups += 1;
      else seen.add(el.id);
    }
    return dups;
  });
  check("agent-live keeps unique svg defs ids in overview", dupSvgIds === 0, String(dupSvgIds));
  await page.keyboard.press("Escape");
  await page.waitForFunction(() => !document.querySelector('[role="dialog"]'), null, { timeout: 3000 });

  // The closing page is printed, mailed and photographed: its text must match its QR payload.
  await page.goto(`${root}#/sign-off`, { waitUntil: "networkidle" });
  await page.waitForTimeout(400);
  const signOff = await page.evaluate(() => ({
    // biome-ignore lint/performance/useDomNodeTextContent: rendered text, not the DOM source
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
