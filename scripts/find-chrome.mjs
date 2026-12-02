#!/usr/bin/env node
/**
 * Locate a Chrome/Chromium executable.
 *
 * Shared by `scripts/export-pdf.mjs` and `scripts/smoke.mjs` so there is one answer to
 * "which browser do the automation scripts drive". `CHROME_PATH` always wins.
 *
 * Two sources, in order:
 *   1. A browser already on PATH or at a well-known install location (a user's desktop).
 *   2. Playwright's downloaded Chromium (CI, where the runner image has no Google Chrome).
 */
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const KNOWN = [
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/Applications/Chromium.app/Contents/MacOS/Chromium",
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
];

function onPath() {
  const lookup = process.platform === "win32" ? "where" : "which";
  const names = ["google-chrome", "google-chrome-stable", "chromium", "chromium-browser", "chrome"];
  for (const name of names) {
    try {
      const found = execFileSync(lookup, [name], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] })
        .split(/\r?\n/)[0]
        .trim();
      if (found) return found;
    } catch {
      /* try the next name */
    }
  }
  return undefined;
}

/** Playwright keeps browsers under a per-platform cache dir; pick the newest chromium build. */
function playwrightChromium() {
  const cache = process.env.PLAYWRIGHT_BROWSERS_PATH || join(homedir(), ".cache", "ms-playwright");
  if (!existsSync(cache)) return undefined;
  const builds = readdirSync(cache)
    .filter((entry) => /^chromium-\d+$/.test(entry))
    .sort((a, b) => Number(b.split("-")[1]) - Number(a.split("-")[1]));
  for (const build of builds) {
    for (const relative of [
      "chrome-linux64/chrome",
      "chrome-linux/chrome",
      "chrome-mac/Chromium.app/Contents/MacOS/Chromium",
    ]) {
      const candidate = join(cache, build, relative);
      if (existsSync(candidate)) return candidate;
    }
  }
  return undefined;
}

export function findChrome() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  const hit = onPath() ?? KNOWN.find((path) => existsSync(path)) ?? playwrightChromium();
  if (hit) return hit;
  throw new Error(
    "找不到 Chrome / Chromium。装一个 Google Chrome，或用 CHROME_PATH 指向可执行文件，\n" +
      "或在 CI 里运行 `npx playwright install chromium`。",
  );
}
