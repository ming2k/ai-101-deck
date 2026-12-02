# Design decisions

The six decisions that shape the framework. Each records the context, the decision, and what it costs.

## 1. Fixed 1920×1080 canvas and a layered multi-mode shell

**Context.** The deck has to serve online reading, a dual-screen projector talk, and PDF printing at the same time. In the early version `?print` was implemented as a module side effect at the end of `src/slides.tsx`: it created a second `createRoot` and hid `#root` with CSS, and there was no shell distinction between "online reading" and "clean presentation".

**Decision.**

1. Keep a fixed `1920×1080` logical canvas with `ResizeObserver`-based uniform scaling (`Stage.tsx`), so projectors at any resolution, the presenter preview, and the print layout never drift.
2. Keep four runtime shells, dispatched by the scenario entries (`src/entries/*`) through `src/deck/mode.tsx`: `web` (online reading: minimal floating HUD, selectable text), `present` (no HUD, idle cursor hiding, Wake Lock), `presenter` (speaker console: dual canvas, remote blackout/theme/paging, note size, pacing timer), and `print` (a separate `PrintDeck` pagination container with animation disabled).
3. Introduce `RenderSurfaceContext` (`live | thumb | print`) instead of overloading `StepContext === Infinity`.
4. Route every `public/` asset through `assetUrl()` based on `import.meta.env.BASE_URL`, so sub-path deployments work natively.

**Consequences.** A single React root, so `?print` renders once; each surface gets the experience it needs with no duplicated styles. The cost: any new page referencing `public/` assets must wrap them in `assetUrl()`.

## 2. Slide catalog, one sequence per scenario, stable slide-id links

**Context.** The three deliveries genuinely need different slide lists: `present` needs the live-room slides (the audience-participation pause and the free-discussion closing page), `web` needs neither, and `print` needs interactive slides replaced by information-complete static pages. A single global array with `if (isPrint)` branches mixes responsibilities, makes "the website version" a derivative of the talk, and breaks index-based deep links such as `#/17` as soon as any scenario's page count changes.

**Decision.**

1. **Separate content channels from view roles**: `DeckChannel = "web" | "present" | "print"`; `presenter` is forced onto `present`, so dual-screen page indices stay exactly 1:1.
2. **Split authoring into two layers** (`src/deck/compose.ts` + `src/slides/`): layered catalogs (`SHARED_CATALOG` → `LIVE_CATALOG` → per-scenario catalogs) plus one **explicit, complete sequence per scenario** — `PRESENT_SEQUENCE`, `WEB_SEQUENCE`, `PRINT_SEQUENCE`. Each scenario owns its own set and order; none is derived from another.
4. **One entry and one bundle per scenario** (see §3 below): the catalog is shared, the shipped code is not.
3. **Stable slide-id deep links and sync**: the hash format is `#/<slide-id>` (or `#/<slide-id>/<step>`), and nothing else — page numbers differ per scenario, so a numeric form would be a second, unstable addressing scheme; sync messages align on `slideId` first.

**Consequences.** `AgentDemo` and the timeline slide contain no `isPrint` branching; `SlideId` catches typos at compile time; cross-channel links stay stable; section page numbers and PDF bookmarks follow the resolved sequence automatically. The price of independence: an id that several scenarios share appears in several lists, so reordering a shared stretch of the talk means editing each list that should follow; and page counts are not forced to match (30 / 28 / 28), so anything asserting counts must be scenario-aware.

## 3. One HTML entry and one bundle per scenario

**Context.** With a single entry, every visitor downloaded every scenario: opening the reading version also fetched the presenter console, the print layout and the interactive demo, then picked a slide list at runtime. "The website version" was a mode flag inside the talk's bundle, so its code could never be deployed, cached or audited on its own — and any interactive slide grew every scenario.

**Decision.**

1. **Build-time scenarios.** `vite.config.ts` declares three HTML inputs (`index.html`, `present.html`, `print.html`); `src/entries/*.tsx` mount one shell each with one catalog + sequence. Nothing decides the scenario at runtime.
2. **Module boundaries mirror scenarios.** Every scenario-only slide lives in its own module (`AgentDemo` vs `AgentDemoPrint`, `HarnessTimelineSlide` vs `HarnessTimelinePrintSlide`, `ModelAudienceSlide`), so a bundle that imports the shared catalog cannot accidentally pull the other variant.
3. **Pinned chunk groups.** Rolldown's default grouping is "used by ≥2 entries", which put the live agent demo into the chunk all three entries share. `output.codeSplitting.groups` in `vite.config.ts` pins the scenario-only modules to `scenario-live` / `scenario-present` / `scenario-print`, with `includeDependenciesRecursively: false` so a group does not swallow the shared slides.
4. **One URL per scenario, no compatibility layer.** The scenario *is* the entry: `/?present`, `/?presenter` and `/?print` are gone rather than redirected, `VITE_DEFAULT_MODE` is gone with them, and the print entry reads `?preset` only. Cross-entry links are built by `entryUrl()` so `VITE_BASE` sub-path deployments work. The reading entry links *out* with a plain anchor (the printable entry) and has no link to the talk or the speaker console: `P` is ignored there, so nothing in the public site reaches a stage tool.

**Consequences.** Each entry ships only its own code: `print.html` loads no `Deck`, no `Presenter` and no agent demo; the reading entry loads no print presets. Three deployments are now possible (different hosts or paths) because the entries are independent. The cost: three HTML shells to keep in sync, a `manualChunks`-equivalent rule that must be updated when a new scenario-only module appears, and a rounding error of duplicated boot code per entry. Measured: the printable entry drops roughly 30 kB raw (~10 kB gzip) against the reading entry — the win is isolation and independent deployability, not bytes, because 26 of the 28 slides are shared and React/Motion dominate both bundles.

## 4. Three-tier execution for the live agent demo

**Context.** The agent slide must demo a real model calling tools live, but deployments pull in opposite directions: a server key should stay server-side, a static deployment must not error out or silently hide the real capability, and a venue with no network must still demo the ReAct loop and the "unplug the tools" contrast.

**Decision.** Establish three tiers (`src/agent/provider.ts`, `src/agent/replay.ts`, `server/agent-handler.ts`):

1. **Server proxy first**: on mount the page calls `GET /api/agent`, which returns only `{ configured, model? }`. When configured, requests go to same-origin `POST /api/agent` — the local Vite middleware, Vercel `api/agent.ts`, and Cloudflare Pages `functions/api/agent.ts` share the same validation and rate-limiting logic.
2. **Onboarding plus BYOK validation (DeepSeek by default)**: with no server key, a form appears pre-filled with DeepSeek (`https://api.deepseek.com/v1` + `deepseek-chat`), switchable to OpenAI / Qwen / Kimi or any OpenAI-compatible `Provider URL + Key + Model`. The config is stored only in browser `localStorage` and accepted only after a real probe request.
3. **Offline replay fallback**: a deterministic local ReAct planner drives the devices, the audio, and the tool-unplugging contrast with no network at all.

**Consequences.** Key security (the server never leaks it), abuse protection on public deployments (rate limiting plus zero-cost BYOK), and on-site reliability (a one-click fallback). The cost: BYOK requires the target provider to allow browser CORS — DeepSeek, OpenAI, Alibaba Bailian, and Moonshot all do.

## 5. Multi-preset PDF export and UTF-16BE bookmarks

**Context.** A single warm-paper 16:9 PDF reads well on screen but wastes toner on a laser printer and comes out grey; the export also ignored the `slide.notes` speaker notes, and a multi-page PDF without section bookmarks is awkward to navigate.

**Decision.**

1. Offer three presets in `PrintDeck.tsx` and `scripts/export-pdf.mjs`: `slide` (16:9 warm-paper digital edition), `paper` (A4 landscape, white, high contrast, ink-saving), and `handout` (A4 portrait: slide on the top half, notes and ruled lines below).
2. Expose the computed section-to-page mapping through `window.__DECK_PRINT_META__`. After the headless Chrome export, `pdf-lib` writes document metadata and injects a bookmark outline using `PDFHexString.fromText` (UTF-16BE).

**Consequences.** One content source produces three finished artifacts, and the bookmarks render without mojibake in Preview, Chrome, and Acrobat. The cost: `pdf-lib` is a development-time dependency for the export script only; it never enters the frontend bundle.

## 6. The footer is a running head and a folio — no progress bar

**Context.** Every slide carried a third footer element: a two-pixel accent line that filled proportionally to `index / total`. It duplicated `12 / 30` in a coarser form (about 55 px per page on a 1640 px track), and it needed a `motion` animation plus a static-transform branch so the print surfaces could render it at all. In the printed artifacts the metaphor is wrong as well: a book is opened at arbitrary pages, and the `handout` preset already prints section and page number in its page header, so a page carried the same folio twice plus a colour bar.

**Decision.**

1. The footer is exactly the book convention: section name on the left (running head), `index / total` on the right (folio). `SlideView.tsx` renders it on `live` and `print` surfaces only; `thumb` surfaces (overview grid, presenter previews) are pictures whose page number lives in the surrounding label.
2. The `handout` preset's framed slide suppresses the footer (`.handout-slide-frame .chrome`), because that page's header already owns the running head and folio.
3. Pacing stays where it is measurable: the presenter console compares elapsed time against the planned section window. No per-page time cue is added to the audience screen.

**Consequences.** One less element to animate, theme, print, and explain; print pages read like pages rather than like a web widget, and each artifact has exactly one page-numbering system. The cost: the audience no longer sees an at-a-glance "how far along are we" cue — deliberate, since the folio answers it precisely and the speaker has the timer.

