# Architecture

How one source of content serves **online reading**, **dual-screen talks on site**, and **multi-format PDF export** at the same time, without per-surface branching inside slide components.

## 1. Uniform scaling of a fixed 1920×1080 canvas

`src/deck/Stage.tsx` draws every slide on a fixed `1920×1080` logical canvas and scales the whole canvas uniformly with a `ResizeObserver` using `Math.min(width / 1920, height / 1080)`, applied as `transform: translate(-50%, -50%) scale(...)`.

1. **What you see is what you get**: online reading, full-screen projection, the presenter preview, and PDF export share one coordinate system, so typography never drifts.
2. **Zero duplicated styles**: the presenter console's current/next panes reuse `<Stage>` + `<SlideView>`.
3. **Explicit mobile fallback**: once a portrait phone is `<= 600px` wide, `RotateGate` asks the viewer to rotate to landscape instead of shipping 11px body text.

## 2. Three entries, three shells, three render surfaces

A scenario is a **build-time** decision, not a runtime one. `vite.config.ts` declares three HTML inputs, and each entry mounts exactly one shell with its own slide set:

```text
index.html    ──▶ src/entries/web.tsx      ▶ Deck      (online reader: HUD, selectable text)
present.html  ──▶ src/entries/present.tsx  ▶ Deck      (no HUD, idle cursor hiding, Wake Lock)
                                           ▶ Presenter (only with ?presenter: dual canvas, notes, timer)
print.html    ──▶ src/entries/print.tsx    ▶ PrintDeck (static pagination, animation off, light theme)
```

Because the entries are separate graphs, the reading version never downloads the presenter console and `print.html` never downloads the interactive agent demo. Everything else — canvas, scaling, keys, sync, accessibility — is shared engine code in the common chunk.

Content is one catalog with **three independent sequences** (`src/slides/`):

```text
sections + SHARED_CATALOG        slides every scenario shows (25)
        ├── live.tsx             + harness-timeline, agent-live          → web + present
        │     ├── present.tsx    + model-audience, open-floor            → the talk (30)
        │     └── web.tsx        (no additions)                          → reading (28)
        └── print.tsx            + harness-timeline-print, agent-live-print → print (28)
```

Nothing is derived from another scenario: a page can be added, swapped or reordered for one scenario without touching the other two. `web` and `print` both leave out the two live-room pages (the audience-participation pause and `open-floor`), and `print` runs paper-native replacements instead of the two interactive components, so no component needs an `isPrint` branch.

Slide counts: the talk 30, the online walkthrough 28, the printable set 28 (`presenter` mirrors the talk 1:1).

Independently, `RenderSurfaceContext` (`live` / `thumb` / `print`) tells a slide how it is being drawn — for example the live agent demo runs no audio or network probing inside the overview grid.

## 3. Bidirectional cross-window sync protocol

`src/deck/sync.ts` provides strongly typed bidirectional sync over `BroadcastChannel("ai-101-deck-v2")`:

- Syncs `nav` (position plus the stable `slideId`), `blank` (blackout), and `theme` in real time.
- Receivers resolve a position by `slideId` first, so windows never drift even though channels have different page counts.
- When the presenter window opens it emits `sync-request`, and the audience window replies with `sync-state`, so a late-opened window aligns immediately.
- Without `BroadcastChannel` the module degrades to a no-op.

Message-by-message detail is in [Controls and URLs](controls-and-urls.md#5-cross-window-sync-protocol).

## 4. Offline-first fonts and sub-path asset resolution

- `@fontsource-variable/*` bundles Noto Serif SC, Noto Sans SC, Source Serif 4, and Inter locally, so offline playback does not depend on an external CDN.
- Every `public/` static asset (images, logos, audio) resolves through `assetUrl()` based on `import.meta.env.BASE_URL`, so the build works under any mount prefix.
- The prefix itself is not typed into code: `site.config.mjs` holds the published origin and `BASE_PATH`, and `vite.config.ts` uses it as `base` (dev included). The same file feeds the canonical/OG tags via a `transformIndexHtml` token and the baked QR codes, so the asset prefix, the advertised URL, and the printed codes cannot disagree.

## 5. Three-tier runtime strategy for the live agent demo

```text
AgentDemo.tsx
   ├── 1. GET /api/agent ──▶ configured: true  ──▶ server-side proxy (Vite / Vercel / Cloudflare Pages)
   ├── 2. no server-side key ──▶ prompt for a key (DeepSeek by default) + real connectivity check ──▶ direct BYOK from the browser
   └── 3. offline / no key quick experience ──▶ local deterministic ReAct planner (replay.ts)
```

- With a server deployment the key stays in the backend, and the public Serverless handlers add a payload cap, a message cap, and per-IP rate limiting.
- With a static deployment and no backend, the user brings their own key and is let through only after validation passes; the key lives only in the browser's `localStorage`.
- The offline planner keeps the demo — and the "unplug the tools" contrast — working with no network at all.

The endpoint contract is in [Agent API and tools](agent-api-and-tools.md).

## 6. Multi-preset PDF export and bookmark injection

`PrintDeck.tsx` injects `@page` sizes and ink-saving palettes into the DOM per preset (`slide` 16:9 / `paper` A4 landscape on white / `handout` A4 portrait with speaker notes), and exposes the section-to-page mapping to `window.__DECK_PRINT_META__`. After `scripts/export-pdf.mjs` drives the local headless Chrome to print, it uses `pdf-lib` to write document metadata and a UTF-16BE bookmark outline, so Chinese section titles render correctly in Preview, Chrome, and Acrobat.

## 7. Accessibility contract

Accessibility is scoped to **online reading** (`web` mode): that is the only surface where someone drives the deck with their own browser and assistive tech. `print` is a PDF, and `present` is projection. The framework guarantees:

| Contract | Implementation |
| :--- | :--- |
| The slide position is announced, not silent | A visually hidden `role="status" aria-live="polite"` region in `Deck.tsx` reports page, section, and in-slide step after every navigation (`slideAnnouncement()` in `src/deck/a11y.tsx`); an active blackout announces `黑屏` |
| Overlays are dialogs | The shortcut sheet, the overview grid, and the rotate gate carry `role="dialog"`, `aria-modal="true"`, and an accessible name |
| Focus enters and leaves dialogs predictably | `useDialogFocus()` moves focus to the first control on open, keeps `Tab` inside, closes on `Escape`, and returns focus to the opener so the auto-hiding HUD stays reachable by keyboard |
| Thumbnails are pictures, not documents | Each overview button is named `第 N 页 · <section>`, carries `aria-current="page"`, and its slide body is `inert` + `aria-hidden`, so nested demo controls never enter the tab order |
| Decorative layers are hidden | Watermarks, arrows, and separators are `aria-hidden`; `Reveal` marks hidden steps `aria-hidden` as well |
| Activation keys belong to focused controls | `useKeys` ignores `Enter` / `Space` when the target is a button, link, tab, or summary, so pressing a HUD button never pages the deck |
| Keyboard focus is always visible | One `:focus-visible` rule in `styles.css` draws the accent ring; pointer clicks stay clean |
| Motion is optional | `prefers-reduced-motion` removes CSS animation and `useReducedMotion()` drops the slide/reveal drift |

Known limits, deliberately not addressed: the canvas is not reflowed into a linear reading order, and the palette is not audited against WCAG AA — `--faint` is decorative-contrast by design.

## 8. Source tree

```text
src/
  entries/        one entry per scenario: web.tsx / present.tsx / print.tsx (MPA inputs)
  slides/         shared.tsx (sections + SHARED_CATALOG), live.tsx, present.tsx, web.tsx,
                  print.tsx (collections + sequences), notes.ts (shared speaker notes)
  styles.css      tokens, themes, the 1920×1080 canvas, HUD and print preset styles
  deck/           playback engine, decoupled from any specific talk copy:
                  Stage, SlideView, Reveal, Deck, Presenter, PrintDeck, Overview,
                  WebHud, RotateGate, compose, sync, mode, theme, a11y, hooks,
                  entryUrls (entry links, ?presenter, ?preset)
  layouts/        Title, SectionTitle, Statement, Points, Compare, Flow, Placeholder
  sections/       act content (models & principles, harness evolution, product choice,
                  prompting) + the shared sign-off page (SignOffSlide / QrSign),
                  scenario-only pages (ModelAudienceSlide, HarnessTimelinePrint) and harnessData
  assets/         qr-codes.ts — the two baked sign-off QR codes (`npm run qr` regenerates it)
  agent/          agent concepts, tool config, BYOK provider, offline replay, live demo
                  (AgentDemo) and its paper snapshot (AgentDemoPrint + HomeScene)
  prompt/         prompt-toolkit interactive slide
server/           platform-agnostic /api/agent handler — validation, caps, rate limiting, probe.
                  The Vite dev/preview plugin calls this same function; there is no second copy.
api/, functions/  Vercel and Cloudflare Pages entry points
scripts/          export-pdf.mjs (headless Chrome + pdf-lib bookmarks),
                  generate-qr.mjs (URL → static QR path for the closing pages),
                  smoke.mjs (browser smoke test), find-chrome.mjs (shared locator)
tests/            vitest: agent-proxy contract, rate limiting, env forwarding, real
                  dev-server behaviour, slide/harness logic, deployment-config/QR consistency
biome.jsonc       lint + format in one tool (type-aware promise rules; CSS linted, not formatted)
.editorconfig     editor convention shared with Biome
.githooks/        pre-commit: biome check --staged
site.config.mjs   published origin + sub-path (build base, canonical URL, QR addresses)
tsconfig.json     the app program (`src`, DOM + vite/client types)
tsconfig.node.json  everything that runs in Node (`tests`, `server`, `api`, `functions`, configs)
docs/             this framework documentation
```

Two TypeScript programs, on purpose: Node globals are available in `tests/` and the deploy adapters but are a type error inside `src/`, so a browser module can never quietly reach for `process` or `Buffer`.

Module-level responsibilities are listed in [Slides and layouts](slides-and-layouts.md#4-adding-a-slide); the reasoning behind the boundaries is in [Design decisions](decisions.md).
