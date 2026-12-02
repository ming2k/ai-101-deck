#!/usr/bin/env node
/**
 * Export the deck to PDF in one or all presets, with PDF metadata & section bookmarks.
 *
 * Presets:
 *   slide   - 1920×1080 16:9 full-bleed digital handout (default)
 *   paper   - A4 landscape eco-ink white background for office/laser printing
 *   handout - A4 portrait with slide on top + speaker notes & ruled lines below
 *   all     - export all three presets in one pass
 *
 * Usage:
 *   npm run pdf                           # build + export slide preset
 *   npm run pdf:paper                     # build + export A4 eco-ink paper preset
 *   npm run pdf:handout                   # build + export A4 handout with notes
 *   npm run pdf:all                       # build + export all 3 presets
 *   npm run pdf -- --no-build --preset=handout --out=~/Desktop/handout.pdf
 */
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, resolve } from "node:path";
import { PDFArray, PDFDocument, PDFHexString, PDFName, PDFNumber } from "pdf-lib";
import { chromium } from "playwright-core";
import { preview } from "vite";

const args = process.argv.slice(2);
const skipBuild = args.includes("--no-build");
const presetArg = args.find((a) => a.startsWith("--preset="))?.slice("--preset=".length) ?? "slide";
const outArg = args.find((a) => a.startsWith("--out="))?.slice("--out=".length);

const VALID_PRESETS = ["slide", "paper", "handout"];
const presetsToRun =
  presetArg === "all"
    ? VALID_PRESETS
    : VALID_PRESETS.includes(presetArg)
      ? [presetArg]
      : (() => {
          throw new Error(`未知 preset：${presetArg}（可选：slide | paper | handout | all）`);
        })();

const root = process.cwd();

/**
 * Distribution artifacts live outside `dist/` on purpose: `dist/` is the deployable site and
 * every `vite build` wipes it, while a PDF is something you mail, print, or archive.
 */
function defaultOutPath(preset) {
  if (preset === "slide") return "export/ai-101-deck.pdf";
  return `export/ai-101-deck-${preset}.pdf`;
}

function resolveOut(p) {
  return resolve(p.replace(/^~(?=$|[\\/])/, homedir()));
}

function findChrome() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;

  const names = ["google-chrome", "google-chrome-stable", "chromium", "chromium-browser", "chrome"];
  const lookup = process.platform === "win32" ? "where" : "which";
  for (const name of names) {
    try {
      const found = execFileSync(lookup, [name], { encoding: "utf8" }).split(/\r?\n/)[0].trim();
      if (found) return found;
    } catch {
      /* try next */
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

/** Inject PDF document metadata and UTF-16BE section bookmarks (Outlines). */
async function enrichPdf(filePath, meta) {
  const bytes = readFileSync(filePath);
  const pdfDoc = await PDFDocument.load(bytes);

  const presetLabel =
    meta.preset === "paper" ? "纸质省墨版" : meta.preset === "handout" ? "演讲讲义版" : "电子传阅版";
  pdfDoc.setTitle(`${meta.title}（${presetLabel}）`, { showInWindowTitleBar: true });
  pdfDoc.setSubject("一场 45 分钟的 AI 入门讲座");
  pdfDoc.setCreator("ai-101-deck");
  pdfDoc.setProducer("Playwright Chromium + pdf-lib");

  const pages = pdfDoc.getPages();
  const items = (meta.outline ?? []).filter((o) => o.pageIndex >= 0 && o.pageIndex < pages.length);

  if (items.length > 0) {
    const ctx = pdfDoc.context;
    const outlineRootRef = ctx.nextRef();
    const itemRefs = items.map(() => ctx.nextRef());

    items.forEach((item, idx) => {
      const dest = PDFArray.withContext(ctx);
      dest.push(pages[item.pageIndex].ref);
      dest.push(PDFName.of("Fit"));

      const dict = ctx.obj({
        Title: PDFHexString.fromText(item.title),
        Parent: outlineRootRef,
        Dest: dest,
        ...(idx > 0 ? { Prev: itemRefs[idx - 1] } : {}),
        ...(idx < items.length - 1 ? { Next: itemRefs[idx + 1] } : {}),
      });
      ctx.assign(itemRefs[idx], dict);
    });

    const outlineRoot = ctx.obj({
      Type: PDFName.of("Outlines"),
      First: itemRefs[0],
      Last: itemRefs[itemRefs.length - 1],
      Count: PDFNumber.of(items.length),
    });
    ctx.assign(outlineRootRef, outlineRoot);
    pdfDoc.catalog.set(PDFName.of("Outlines"), outlineRootRef);
    pdfDoc.catalog.set(PDFName.of("PageMode"), PDFName.of("UseOutlines"));
  }

  const enriched = await pdfDoc.save();
  writeFileSync(filePath, enriched);
}

if (!skipBuild) {
  const npm = process.platform === "win32" ? "npm.cmd" : "npm";
  const build = spawnSync(npm, ["run", "build"], { stdio: "inherit" });
  if (build.status !== 0) process.exit(build.status ?? 1);
}

if (!existsSync(resolve(root, "dist/index.html"))) {
  throw new Error("dist/ 里没有构建产物，请先运行 npm run build（或去掉 --no-build）。");
}

const server = await preview({
  root,
  preview: { host: "127.0.0.1", port: 4173, strictPort: false },
});

let browser;
try {
  // `resolvedUrls` already ends with the deployment base in Vite 8; tolerate a bare origin too.
  const origin = server.resolvedUrls?.local?.[0]?.replace(/\/+$/, "");
  if (!origin) throw new Error("预览服务器没有返回本地地址。");
  const base = server.config.base;
  const root = origin.endsWith(base.replace(/\/$/, "")) ? `${origin}/` : `${origin}${base}`;

  browser = await chromium.launch({
    executablePath: findChrome(),
    args: ["--no-sandbox", "--disable-dev-shm-usage"],
  });

  for (const preset of presetsToRun) {
    const outFile = resolveOut(outArg && presetsToRun.length === 1 ? outArg : defaultOutPath(preset));
    mkdirSync(dirname(outFile), { recursive: true });

    const url = new URL(`print.html?preset=${preset}`, root).href;
    const page = await browser.newPage({
      viewport: { width: 1920, height: 1080 },
      colorScheme: "light",
    });

    console.log(`[${preset}] 打开打印视图：${url}`);
    await page.emulateMedia({ media: "print" });
    await page.goto(url, { waitUntil: "networkidle" });

    await page.waitForSelector(".print-page");
    await page.waitForFunction(() => document.fonts.status === "loaded");
    await page.waitForFunction(() => Array.from(document.images).every((img) => img.complete));
    await page.waitForTimeout(800);

    const pageCount = await page.locator(".print-page").count();
    if (!pageCount) throw new Error(`[${preset}] 打印视图里没有找到任何页面。`);

    const meta = await page.evaluate(() => window.__DECK_PRINT_META__ ?? null);

    await page.pdf({
      path: outFile,
      printBackground: true,
      preferCSSPageSize: true,
      margin: { top: "0", right: "0", bottom: "0", left: "0" },
    });

    if (meta) {
      await enrichPdf(outFile, meta);
    }

    await page.close();
    console.log(`[${preset}] 已导出 ${pageCount} 页（含 ${meta?.outline?.length ?? 0} 个章节书签）：${outFile}`);
  }
} finally {
  await browser?.close();
  await new Promise((done) => server.httpServer.close(done));
}
