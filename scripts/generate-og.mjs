#!/usr/bin/env node
/**
 * Bake the social preview card from the deck's own title slide.
 *
 * The card is not a hand-made illustration: it is a screenshot of the real first slide, so it
 * cannot say something the deck stopped saying, and it re-renders in the deck's own typefaces.
 * The only addition is the published address in the empty lower-right corner, taken from
 * `site.config.mjs` — the same file the QR codes, the canonical tags and the asset base come
 * from, so a moved deck cannot keep advertising the old URL on other people's timelines.
 *
 * Usage:
 *   npm run og            # build, render, write public/images/og-card.png
 *   npm run og -- --no-build
 *
 * Why 1200×630: that is the 1.91:1 box every scraper (Slack, X, WeChat, iMessage, Discord)
 * crops to. The deck canvas is 16:9 and `Stage` letterboxes it, so at this viewport the slide
 * fills the card edge to edge on the paper background and nothing important sits in the crop
 * margin. `prefers-reduced-motion` is emulated so the screenshot is of the settled slide, not of
 * an entrance animation caught mid-flight.
 */
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { chromium } from "playwright-core";
import { preview } from "vite";
import { DECK_URL } from "../site.config.mjs";
import { findChrome } from "./find-chrome.mjs";

const WIDTH = 1200;
const HEIGHT = 630;
const OUT = resolve("public/images/og-card.png");
const skipBuild = process.argv.includes("--no-build");

/** The caption is the address people need to type, without the scheme nobody types. */
const ADDRESS = DECK_URL.replace(/^https?:\/\//, "");

if (!skipBuild) {
  const npm = process.platform === "win32" ? "npm.cmd" : "npm";
  const build = spawnSync(npm, ["run", "build"], { stdio: "inherit" });
  if (build.status !== 0) process.exit(build.status ?? 1);
}

if (!existsSync(resolve("dist/present.html"))) {
  throw new Error("dist/ 里没有构建产物，请先运行 npm run build（或去掉 --no-build）。");
}

const server = await preview({
  root: process.cwd(),
  preview: { host: "127.0.0.1", port: 4174, strictPort: false },
});

let browser;
try {
  const origin = server.resolvedUrls?.local?.[0]?.replace(/\/+$/, "");
  if (!origin) throw new Error("预览服务器没有返回本地地址。");
  const base = server.config.base;
  const deckRoot = origin.endsWith(base.replace(/\/$/, "")) ? `${origin}/` : `${origin}${base}`;

  browser = await chromium.launch({
    executablePath: findChrome(),
    args: ["--no-sandbox", "--disable-dev-shm-usage"],
  });

  // The talk entry, not the reading one: no HUD, no floating controls, nothing but the slide.
  const page = await browser.newPage({
    viewport: { width: WIDTH, height: HEIGHT },
    colorScheme: "light",
    deviceScaleFactor: 1,
    reducedMotion: "reduce",
  });

  const url = new URL("present.html", deckRoot).href;
  await page.goto(url, { waitUntil: "networkidle" });
  await page.waitForSelector(".stage");
  await page.waitForFunction(() => document.fonts.status === "loaded");
  await page.waitForFunction(() => Array.from(document.images).every((img) => img.complete));

  // The address sits where the slide is empty, in the deck's own muted ink. It is sized in card
  // pixels because the caption is a caption on the card, not part of the 1920×1080 canvas.
  await page.addStyleTag({
    content: `
      .og-address {
        position: fixed;
        right: 64px;
        bottom: 52px;
        font-family: var(--sans);
        font-size: 16px;
        letter-spacing: var(--tracking-wide);
        color: var(--muted);
        -webkit-font-smoothing: antialiased;
      }
    `,
  });
  await page.evaluate((address) => {
    const el = document.createElement("div");
    el.className = "og-address";
    el.textContent = address;
    document.body.append(el);
  }, ADDRESS);

  await page.waitForTimeout(300);
  mkdirSync(resolve("public/images"), { recursive: true });
  await page.screenshot({ path: OUT });
  await page.close();
} finally {
  await browser?.close();
  await new Promise((done) => server.httpServer.close(done));
}

/**
 * Verify the artifact instead of assuming it: a scraper silently drops a card with the wrong
 * dimensions, and nobody sees that in a terminal. IHDR is the first chunk of every PNG.
 */
const png = readFileSync(OUT);
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
if (!png.subarray(0, 8).equals(PNG_SIGNATURE)) throw new Error(`${OUT} 不是 PNG。`);

const width = png.readUInt32BE(16);
const height = png.readUInt32BE(20);
if (width !== WIDTH || height !== HEIGHT) {
  throw new Error(`${OUT} 尺寸是 ${width}×${height}，应为 ${WIDTH}×${HEIGHT}。`);
}

// The build ran before the card existed, so a `dist/` left over from this command would be the
// one directory that is missing it. Keep the two in step; a fresh `npm run build` copies
// `public/` anyway, so this only saves the confusing intermediate state.
const builtCopy = resolve("dist/images/og-card.png");
if (existsSync(resolve("dist"))) {
  mkdirSync(resolve("dist/images"), { recursive: true });
  copyFileSync(OUT, builtCopy);
}

console.log(`✓ 社交预览卡 → ${OUT}（${width}×${height}，${(png.byteLength / 1024).toFixed(0)} KB）`);
console.log(`  ${ADDRESS}`);
