#!/usr/bin/env node
/**
 * Export the deck to a single PDF.
 *
 * The app already ships a print view at `?print`: it renders every slide on a
 * fixed 1920×1080 page with `break-after: page`, and hides the on-screen deck.
 * This script builds the site, serves the build, opens that view in headless
 * Chrome, and prints it with backgrounds intact.
 *
 * Usage:
 *   npm run pdf                 # build, then export to dist/ai-101-deck.pdf
 *   npm run pdf -- --no-build   # reuse an existing dist/
 *   npm run pdf -- --out=foo.pdf
 *
 * Chrome is taken from CHROME_PATH, or the usual system names. No browser is
 * downloaded: playwright-core drives the Chrome you already have.
 */
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, resolve } from "node:path";
import { chromium } from "playwright-core";
import { preview } from "vite";

const args = process.argv.slice(2);
const skipBuild = args.includes("--no-build");
const outArg = args.find((a) => a.startsWith("--out="));
const outPath = (outArg ? outArg.slice("--out=".length) : "dist/ai-101-deck.pdf").replace(/^~(?=$|[\\/])/, homedir());
const outFile = resolve(outPath);

const root = process.cwd();

function findChrome() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;

  const names = ["google-chrome", "google-chrome-stable", "chromium", "chromium-browser", "chrome"];
  const lookup = process.platform === "win32" ? "where" : "which";
  for (const name of names) {
    try {
      const found = execFileSync(lookup, [name], { encoding: "utf8" }).split(/\r?\n/)[0].trim();
      if (found) return found;
    } catch {
      // Not on PATH; try the next name.
    }
  }

  const known = [
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  ];
  const hit = known.find((p) => existsSync(p));
  if (hit) return hit;

  throw new Error("找不到 Chrome。请安装 Chrome，或用 CHROME_PATH 指向它的可执行文件。");
}

if (!skipBuild) {
  const npm = process.platform === "win32" ? "npm.cmd" : "npm";
  const build = spawnSync(npm, ["run", "build"], { stdio: "inherit" });
  if (build.status !== 0) process.exit(build.status ?? 1);
}

if (!existsSync(resolve(root, "dist/index.html"))) {
  throw new Error("dist/ 里没有构建产物，请先运行 npm run build（或去掉 --no-build）。");
}

mkdirSync(dirname(outFile), { recursive: true });

const server = await preview({
  root,
  preview: { host: "127.0.0.1", port: 4173, strictPort: false },
});

let browser;
try {
  const base = server.resolvedUrls?.local?.[0];
  if (!base) throw new Error("预览服务器没有返回本地地址。");
  const url = `${base.replace(/\/$/, "")}/?print`;

  browser = await chromium.launch({
    executablePath: findChrome(),
    args: ["--no-sandbox", "--disable-dev-shm-usage"],
  });
  const page = await browser.newPage({
    viewport: { width: 1920, height: 1080 },
    colorScheme: "light",
  });

  console.log(`打开打印视图：${url}`);
  await page.emulateMedia({ media: "print" });
  await page.goto(url, { waitUntil: "networkidle" });

  await page.waitForSelector(".print-page");
  await page.waitForFunction(() => document.fonts.status === "loaded");
  await page.waitForFunction(() => Array.from(document.images).every((img) => img.complete));
  // The print view waits 900ms for fonts; keep animations settled as well.
  await page.waitForTimeout(1000);

  const pages = await page.locator(".print-page").count();
  if (!pages) throw new Error("打印视图里没有找到任何页面。");

  await page.pdf({
    path: outFile,
    printBackground: true,
    preferCSSPageSize: true,
    margin: { top: "0", right: "0", bottom: "0", left: "0" },
  });

  console.log(`已导出 ${pages} 页：${outFile}`);
} finally {
  await browser?.close();
  await new Promise((done) => server.httpServer.close(done));
}
