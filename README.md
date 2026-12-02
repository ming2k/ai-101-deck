# AI，其实很简单 (AI Is Actually Simple) — a multi-context talk deck

React + Motion slides for a 45-minute introduction to AI. One source of content serves three delivery channels: **reading online**, **presenting on site with two screens**, and **PDF export / physical printing**.

[中文说明](README-zh.md) · [Documentation](docs/index.md)

## Quick start

```bash
npm install
npm run dev                        # one dev server, all three entries (HMR, /api/agent proxy)
npm run dev:web                    # …opening the reading entry
npm run dev:present                # …opening the talk entry
npm run dev:print                  # …opening the print view
npm run lint                       # Biome: lint + format check, warnings are errors
npm test                           # proxy contract, dev server, slide + provider logic, deploy config
npm run smoke                      # build + drive a real browser over the three entries
npm run verify                     # lint + typecheck + tests + smoke — the same gates CI runs
npm run typecheck                  # tsc, no emit
npm run build && npm run preview   # the real talk: fonts, images, audio bundled, works offline
npm run pdf                        # 16:9 digital PDF (with section bookmarks)
npm run pdf:paper                  # A4 landscape, ink-saving, high contrast
npm run pdf:handout                # A4 portrait: slide on top, notes and ruled lines below
npm run pdf:all                    # build once, export all three
npm run qr                         # re-bake the two sign-off QR codes from site.config.mjs
npm run og                         # re-bake the social preview card from the real title slide
```

Node.js 22.12+ is required (Vite 8). No global CLIs required; `npm run pdf` additionally needs a locally installed Chrome/Chromium (`npm run og` uses the same browser).

The dev server serves the deck at its real address, `http://localhost:5173/ai-101-deck/`, because the mount path comes from `site.config.mjs` — a link that works locally is a link that works in production.

---

## Three channels, four shells

Each scenario is its **own HTML entry with its own bundle**: one catalog of slides, three slide sets, three builds. Opening the reading version never downloads the presenter console or the print presets, and `print.html` never downloads the live agent demo.

| Scenario | Entry | Slides | What it is for |
| :--- | :--- | :--- | :--- |
| Website / visitor walkthrough | `/` (`index.html`) | 28 | Online reading: floating HUD, selectable text |
| Talk, audience screen | `/present.html` | 30 | Clean stage mode: no HUD, idle cursor hiding, wake lock |
| Talk, speaker console | `/present.html?presenter` | 30 | Speaker console, 1:1 with the audience screen |
| Print / PDF | `/print.html` | 28 | Static print view, light theme forced, all steps expanded |

`web` and `print` both drop the two live-room-only slides (the audience-participation pause and the free-discussion closing page); `print` additionally swaps the two interactive slides for dedicated static ones, so no component needs an `isPrint` branch. Each scenario has exactly one URL — the old single-page `?present` / `?presenter` / `?print` parameters no longer exist. See [Architecture](docs/architecture.md) and [Design decisions](docs/decisions.md#2-slide-catalog-one-sequence-per-scenario-stable-slide-id-links).

### 1. Online reading (`web`, the default)

- **Floating HUD**: paging, outline (`G`), theme, a PDF link to the printable entry, full screen, and shortcut help appear when the mouse moves and fade out when it is idle. Press `H` to toggle it. The reading entry deliberately has no path to the speaker console — that belongs to the talk.
- **Selectable text**: body copy and prompts can be selected and copied on desktop.
- **Accessible by default**: the current page and section are announced to screen readers, overlays are real dialogs with focus handling, and `prefers-reduced-motion` turns transitions off. Details in [Architecture §7](docs/architecture.md#7-accessibility-contract).
- **Interactive agent slide** (`#/agent-live`): probes `GET /api/agent` on mount.
  - If the host has a key, it talks to the server proxy directly.
  - If not (a purely static deployment), an onboarding form appears, pre-filled with **DeepSeek** (`https://api.deepseek.com/v1` + `deepseek-chat`). OpenAI, Qwen, Kimi, or any OpenAI-compatible `Provider URL + Key + Model` also work. The key is validated with a real probe request, stored only in the browser, and never uploaded.
  - "先用离线演示体验" switches to a local deterministic ReAct planner at any time.
- **Sub-path deployments**: the published address lives in `site.config.mjs`. Assets, entry links and the agent endpoint all resolve through `import.meta.env.BASE_URL`, so the same source builds for `/ai-101-deck/` (the default) or any other prefix (`VITE_BASE=…`).

### 2. On site (`present` / `presenter`)

- **Clean stage mode**: open `/present.html` for no HUD. The cursor hides after 2 seconds of inactivity and a **Screen Wake Lock** keeps the projector awake.
- **Dual-screen speaker console**: press `P` (or open `/present.html?presenter`). Both windows stay in sync over `BroadcastChannel("ai-101-deck-v2")`, which carries the slide id, step, blackout state, and theme.
  - Top bar: elapsed time, total plan, the current section's planned window, and a pace hint (ahead / on pace / behind).
  - Buttons for timer, blackout (with a reminder banner), theme, and paging.
  - Notes area resizes with `A-` / `A+` or the `-` / `+` keys, and the size is remembered.
- **Agent slide fallback**: with a server key the demo runs the real model; with no network or no key, one click switches to the offline planner. Nothing on stage ever stalls.

### 3. Print and PDF (`print`)

The print view (`/print.html`) drives all three presets, and the preset tabs at the top switch the preview live:

| Preset | Command | Page size | Intended use |
| :--- | :--- | :--- | :--- |
| Digital | `npm run pdf` | 1920×1080 (16:9, no margins) | Keeps the warm paper background; chat/email distribution, site download |
| Paper | `npm run pdf:paper` | A4 landscape (297×210mm) | White background, high contrast, thin rules; clean laser output |
| Handout | `npm run pdf:handout` | A4 portrait (210×297mm) | Slide on the top half, `slide.notes` and ruled lines on the bottom half |

- **28 pages per preset**: both live-room slides (audience participation and open floor) are omitted, and the two interactive slides are replaced by static counterparts that carry the full information.
- **Automatic bookmarks and metadata**: every PDF gets document metadata plus a section bookmark outline, written as UTF-16BE so Chinese titles render correctly in Preview, Chrome, and Acrobat.
- **Output**: PDFs land in `export/` (git-ignored), never in `dist/` — `dist/` is the deployable site and every build wipes it.
- **Useful flags**: `--no-build` reuses the existing `dist/`, `--out=~/Desktop/ai.pdf` sets the path, `--preset=handout` picks one preset, and `CHROME_PATH=/path/to/chrome` points at a specific browser.

---

## Keyboard shortcuts

| Key | Action |
| :--- | :--- |
| `→` `↓` `Space` `PageDown` `Enter` | Next step, then next slide |
| `←` `↑` `PageUp` `Backspace` | Previous step, then previous slide |
| `Home` / `End` | First / last slide |
| `F` | Full screen |
| `P` | Open the speaker console (talk entry only — notes, next slide, pacing timer, remote blackout) |
| `T` | Speaker window: start / reset the timer |
| `+` / `-` | Speaker window: grow / shrink the notes text |
| `B` or `.` | Blackout (synced across windows) |
| `G` | Slide overview grid — opens on the current page, click a thumbnail to jump |
| `D` | Light / dark theme (synced across windows) |
| `H` | Show / hide the bottom HUD (reading entry only) |
| `?` | Shortcut cheat sheet |
| `Escape` | Close help, then overview, then blackout |

Keys pressed inside an input are ignored, and `Meta` / `Ctrl` / `Alt` combinations are left to the browser. Full tables, gestures, and URL contracts: [Controls and URLs](docs/controls-and-urls.md).

## Deep links

Links use the stable slide id, so they survive channel differences and future reordering:

```text
#/agent-live        the living-room agent demo
#/pretrain/2        a specific slide and step
```

Slide ids are the only addressing scheme: page numbers differ per scenario, so there is no numeric form.

## The sign-off page (`#/sign-off`)

The deck ends on a page of its own: two codes side by side — **更多关于我** → `https://hihusky.com/` and **演示文档** → `https://hihusky.com/ai-101-deck` — with their addresses and nothing else. It is a real slide in the catalog (`sign-off`, shared by all three scenarios, always last), not a footer bolted onto the closing content pages: on stage it is the page that stays up while people get their coats, and in the PDF it is the page they photograph. Markup: `src/sections/SignOffSlide.tsx` (the page) and `src/sections/QrSign.tsx` (the pair).

The codes are **baked at build time**, not fetched from a QR service: `npm run qr` encodes each URL once and writes one SVG path per code into `src/assets/qr-codes.ts` (error correction M, two modules of quiet zone). That keeps them working offline, in dark theme, and in all three PDF presets. The addresses come from `site.config.mjs` — the same file that sets the build base and the canonical URL — so a moved deck cannot end up with codes pointing at the old address. To change the address: edit `site.config.mjs`, run `npm run qr`, re-export the PDFs, and commit.

`tests/site-config.test.ts` asserts that the baked codes still match `site.config.mjs`, so that drift fails in CI instead of in print.

## The social preview card

The one thing about the deck that is seen on someone else's timeline: `public/images/og-card.png`, baked by `npm run og`. It is not a hand-drawn illustration — `scripts/generate-og.mjs` screenshots the **real title slide** at 1200×630 (the 1.91:1 box every scraper crops to) with motion reduced, then adds the published address from `site.config.mjs` in the slide's empty corner. So the card cannot say something the deck stopped saying, it renders in the deck's own typefaces, and a moved deck cannot keep advertising the old URL. `index.html` carries `og:image` / `twitter:image` as `%DECK_OG_IMAGE%` placeholders filled at build time from the same config; `tests/og-card.test.ts` reads the PNG header and fails if the artifact is missing or not 1200×630, and fails on any `%DECK_*%` placeholder that no value is mapped to.

To regenerate after a title change: `npm run og`, then commit the PNG.

## Environment variables

Copy `.env.example` to `.env.local` (git-ignored). Everything except the build-time flag is server-side only.

| Variable | Required | Default | Notes |
| :--- | :--- | :--- | :--- |
| `OPENCODE_API_KEY` | For the live agent demo | — | Never sent to the browser |
| `OPENCODE_BASE_URL` | No | `https://opencode.ai/inference/go/openai/v1` | OpenAI-compatible base URL |
| `OPENCODE_MODEL` | No | `deepseek-v4.1-flash` | Model name forwarded upstream; callers cannot override it |
| `AGENT_RATE_LIMIT_PER_MIN` | No | `20` | Per client per minute — fairness; `0` disables it; the dev server always runs unlimited |
| `AGENT_GLOBAL_LIMIT_PER_MIN` | No | `60` | Whole-demo per minute — this is the one that bounds the bill; `0` disables it |
| `VITE_BASE` | No | `BASE_PATH` from `site.config.mjs` (`/ai-101-deck/`) | Mount the same build somewhere else |

Both ceilings are advertised on every response (`X-RateLimit-Limit` / `-Remaining` / `-Reset`), and a `429` carries a computed `Retry-After` rather than a fixed 60.

`.env.local` is read once at startup: restart `npm run dev` / `npm run preview` after editing it.

## Deployment

The deck is published at a **sub-path** of a parent site — `https://hihusky.com/ai-101-deck/` — and `site.config.mjs` is the only place that address is written down.

- **Contract**: a build with the default base emits absolute asset URLs under `/ai-101-deck/`, so the parent must forward the prefix to this deployment **with it stripped**. Two rules are required, not one — the printed QR codes use the bare form, which `/ai-101-deck/:path*` does not match. In the parent Vercel project:

  ```json
  { "rewrites": [
    { "source": "/ai-101-deck",         "destination": "https://<this-deployment>/" },
    { "source": "/ai-101-deck/:path*",  "destination": "https://<this-deployment>/:path*" }
  ] }
  ```

  Both the dev server and this build answer the bare form with a `308` to the slash-terminated mount (`vite.config.ts`, `baseTrailingSlash`), so the QR URL is exercised locally instead of only in production.
- **Vercel**: `api/agent.ts` (edge runtime), `installCommand: npm ci`, cache and security headers in `vercel.json` (including a CSP that still permits BYOK to any HTTPS provider). `dist/` is the deployment output.
- **Cloudflare Pages**: `functions/api/agent.ts` uses the same handler.
- **Static hosting without a proxy**: upload `dist/` and set `VITE_BASE=/…/` to the real path. The agent slide then runs on BYOK or the offline demo; nothing else breaks.
- **Required secret**: set `OPENCODE_API_KEY` (plus the optional `OPENCODE_BASE_URL`, `OPENCODE_MODEL`, `AGENT_RATE_LIMIT_PER_MIN`, `AGENT_GLOBAL_LIMIT_PER_MIN`) in the platform dashboard — never in the repo.
- **Edge rate limit**: the in-process ceilings bound one instance; add a Vercel Firewall / Cloudflare Rate Limiting rule on `/api/agent` for the global layer. Rationale and the cost arithmetic: [Agent API §3](docs/agent-api-and-tools.md#3-limits-errors-and-abuse-control).
- **CI**: `.github/workflows/verify.yml` runs two jobs on every push and pull request — `verify` (`npm ci && npm run lint && npm run typecheck && npm test`) and `smoke` (`npm run build && npm run smoke -- --no-build`, a real browser against the built site). Node comes from `.nvmrc`.

Endpoint contract, limits, and the five home tools: [Agent API and tools](docs/agent-api-and-tools.md).

## Documentation

- [Documentation index](docs/index.md) — the framework docs, five pages
- [Architecture](docs/architecture.md) — canvas, shells, channels, sync bus, accessibility, source tree
- [Slides and layouts](docs/slides-and-layouts.md) — `SlideDef`, step semantics, catalog composition, layouts, adding a slide
- [Controls and URLs](docs/controls-and-urls.md) — modes, keys, gestures, hash routing, sync protocol
- [Agent API and tools](docs/agent-api-and-tools.md) — `/api/agent` contract, tools, engines, BYOK
- [Design decisions](docs/decisions.md) — why the canvas, composition model, agent tiers, and PDF presets are the way they are

The docs cover the framework only; the talk content itself lives in `src/slides/` and `src/sections/`.

## Source tree

```text
site.config.mjs   the published origin + sub-path: base, canonical URL, QR codes, social card
index.html,       the three scenario entries (MPA inputs, see vite.config.ts)
present.html,
print.html
src/
  entries/        web.tsx / present.tsx / print.tsx — one shell + one slide set each
  slides/         shared.tsx (sections + SHARED_CATALOG), live.tsx, present.tsx, web.tsx,
                  print.tsx (collections and sequences), notes.ts
  deck/           playback engine: Stage, SlideView, Reveal, Deck, Presenter, PrintDeck,
                  compose, sync, mode, theme, hooks, entryUrls
  layouts/        Title, SectionTitle, Statement, Points, Compare, Flow, Placeholder
  sections/       act content (models & principles, harness evolution, product choice, prompting)
                  + the sign-off page, scenario-only pages and harness timeline data
  assets/         qr-codes.ts — the two baked sign-off QR codes (`npm run qr` regenerates it)
  agent/          agent concepts, tool config, BYOK provider, offline replay, live demo,
                  paper snapshot (AgentDemoPrint + HomeScene)
  prompt/         prompt-toolkit interactive slide
server/           platform-agnostic /api/agent handler (the only implementation)
api/, functions/  Vercel and Cloudflare Pages entry points
scripts/          export-pdf.mjs (headless Chrome + pdf-lib bookmarks),
                  generate-qr.mjs (URL → static QR path),
                  generate-og.mjs (title slide → 1200×630 social card), smoke.mjs (browser smoke test),
                  find-chrome.mjs (browser locator), setup-hooks.mjs (install the git hook)
public/           images/, logos/, music/ — ship as-is; `images/og-card.png` is the social card
tests/            vitest: proxy contract, rate limiting, client identity, platform entries,
                  env forwarding, real dev server, slide/harness logic, BYOK, deploy config,
                  QR/OG consistency
biome.jsonc       lint + format in one tool; every deviation from `recommended` is annotated
.editorconfig     shared editor convention (Biome reads it too)
.githooks/        pre-commit: `biome check --staged` (installed by `npm install`)
.github/          CI: verify (lint/typecheck/test) + smoke (real browser) on every push and PR
```

Details and module boundaries: [Architecture §8](docs/architecture.md#8-source-tree).

## License

Content and code are shared for reference and reuse. Model names, prices, and links on the closing slide change frequently — verify them before reusing the deck.
