# Exporting the PDF deck

The deck can be exported as PDF in three presets, each with document metadata and Chinese section bookmarks. Every preset renders the static print view (`/?print`), which uses the `print` content channel — 28 pages, with the two interactive slides replaced by their static counterparts.

| Preset | npm script | Page size | Intended use |
| :--- | :--- | :--- | :--- |
| `slide` | `npm run pdf` | `1920×1080` (16:9, no margins) | Digital distribution by mail or chat, download from the site; keeps the warm paper background |
| `paper` | `npm run pdf:paper` | A4 landscape (`297×210mm`) | Laser printing: white background, high contrast, thin frames |
| `handout` | `npm run pdf:handout` | A4 portrait (`210×297mm`) | Slide on the top half, speaker notes plus ruled lines on the bottom half |
| all three | `npm run pdf:all` | — | Build once, export everything |

Output files default to `dist/ai-101-deck.pdf` for `slide` and `dist/ai-101-deck-<preset>.pdf` for the others.

## 1. One-command export (recommended)

```bash
npm run pdf          # or pdf:paper / pdf:handout / pdf:all
```

`scripts/export-pdf.mjs` then:

1. Runs `npm run build` (`tsc -b` + `vite build`) unless `--no-build` is passed.
2. Fails early with a clear message if `dist/index.html` is missing.
3. Starts a Vite preview server on `127.0.0.1:4173`.
4. Launches the locally installed Chrome/Chromium through `playwright-core` and opens `/?print&preset=<preset>` with a `1920×1080` viewport and `colorScheme: "light"`.
5. Emulates print media, waits for `.print-page`, `document.fonts.status === "loaded"`, all images, and an extra 800 ms settle.
6. Prints with `printBackground: true`, `preferCSSPageSize: true`, and zero margins.
7. Injects metadata (title, subject, creator, producer) and a UTF-16BE bookmark outline built from `window.__DECK_PRINT_META__`, then closes the browser and server.

### Flags and environment variables

| Scenario | Command |
| :--- | :--- |
| Reuse the existing `dist/` | `npm run pdf -- --no-build` |
| Choose a preset explicitly | `npm run pdf -- --preset=handout` |
| Custom output path (supports `~`) | `npm run pdf -- --out=~/Desktop/ai.pdf` |
| Specific Chrome binary | `CHROME_PATH=/path/to/chrome npm run pdf` |
| Everything combined | `CHROME_PATH=/usr/bin/chromium npm run pdf -- --no-build --preset=paper --out=~/Desktop/ai.pdf` |

Notes:

- `--preset` accepts `slide`, `paper`, `handout`, or `all`; anything else throws. `--out` is only honoured when a single preset is being exported, because one path cannot hold three files.
- The script never downloads a browser. It looks for `CHROME_PATH` first, then `google-chrome`, `google-chrome-stable`, `chromium`, `chromium-browser`, `chrome` on `PATH` (via `where` on Windows), then well-known macOS/Windows install locations.
- Each run logs the exported page count and the number of bookmarks inserted.

## 2. Print manually from the browser

If headless export is inconvenient:

1. Start `npm run dev` or `npm run preview`.
2. Open `http://localhost:5173/?print` (or port `4173`).
3. Pick a preset from the tabs at the top — 电子传阅 (16:9), 纸质省墨 (A4 landscape), 演讲讲义 (A4 portrait). Switching tabs updates the `@page` rule and the URL (`?print&preset=…`) without reloading.
4. Wait for the button to read 打印 / 存为 PDF. It stays disabled as 资源加载中… until fonts, images, and a short settle delay are done.
5. In the print dialog choose *Save as PDF*, margins *None*, and enable *Background graphics*.

## 3. What the print presets contain

- All 28 slides of the print channel at full reveal, one `.print-page` per slide.
- Light theme forced (`html[data-theme="light"]`), independent of the on-screen theme.
- The live audience-participation slide (`model-audience`) is omitted.
- `harness-timeline` is replaced by `harness-timeline-print`, a static five-year milestone overview (page 13).
- `agent-live` is replaced by `agent-live-print`, a complete static ReAct snapshot (page 16).
- Handouts use each slide's `notes`; slides without notes print a prompt to write them by hand.
- Bookmarks come from the first slide of each section, so the PDF sidebar has 7 Chinese entries.

## 4. Verifying an export

- Page count must be exactly 28 with no overflow blank pages; the console reports it per preset.
- Printed page numbers run one behind the stage deck after slide 5, because the audience-participation slide is not printed.
- Open the PDF and check the outline sidebar shows the 7 section titles.
- `?print&preset=…` can be opened in a normal browser at any time, which is much faster to iterate on than re-running headless Chrome.
