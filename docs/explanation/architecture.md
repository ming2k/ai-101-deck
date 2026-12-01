# Architecture

This page explains the core design ideas behind `ai-101-deck`: how a **single source of content** serves **online reading**, **high-reliability dual-screen talks on site**, and **multi-format PDF export / physical printing** at the same time.

## 1. Uniform scaling of a fixed 1920×1080 canvas

`src/deck/Stage.tsx` draws every slide on a fixed `1920×1080` logical canvas and scales the entire canvas uniformly with a `ResizeObserver` using `Math.min(width / 1920, height / 1080)`, applied as `transform: translate(-50%, -50%) scale(...)`:

1. **What you see is what you get**: online reading, full-screen projection, presenter preview, and PDF export share one coordinate system, so typography never drifts.
2. **Zero duplicated styles across two views**: the "current slide" and "next slide" panes in the presenter console reuse `<Stage>` + `<SlideView>`.
3. **Explicit mobile fallback**: once a portrait phone is `<= 600px` wide, `RotateGate` asks the viewer to rotate to landscape.

## 2. Four runtime shells, three content channels, three render surfaces

`src/main.tsx` parses the mode through `src/deck/mode.tsx` and renders one of four shells:

```text
/             ──▶ Deck      (mode="web": online reader, floating HUD, selectable text)
/?present     ──▶ Deck      (mode="present": no HUD, idle cursor hiding, Wake Lock)
/?presenter   ──▶ Presenter (dual canvas, notes, pacing timer, remote controls)
/?print       ──▶ PrintDeck (static pagination, animation disabled, light theme forced)
```

Slide content comes from three **channels** (`src/deck/compose.ts`): `web`, `present`, and `print`. `presenter` maps onto `present`, so the two windows always resolve the identical sequence. Each channel's list is composed from a typed catalog:

```text
SLIDE_CATALOG (SlideId -> SlideBlueprint)  ← every atomic slide, shared and channel-specific
        │
BASE_SEQUENCE (29 ids)
        │  + CHANNEL_PATCHES: omit / replace / insertBefore / insertAfter / override
        ▼
getSlidesForMode(mode) -> SlideDef[]
```

Resulting sequences: `present` / `presenter` 29 slides, `web` 28, `print` 28. `web` and `print` omit the live audience-participation slide, and `print` swaps the two interactive slides for dedicated static ones (`harness-timeline-print`, `agent-live-print`). Interactive components therefore contain no `isPrint` branching at all.

Independently, `RenderSurfaceContext` (`live` / `thumb` / `print`) tells a slide how it is being drawn — for example the live agent demo runs no audio or network probing inside the overview grid.

## 3. Bidirectional cross-window sync protocol

`src/deck/sync.ts` provides strongly typed bidirectional sync over `BroadcastChannel("ai-101-deck-v2")`:

- Syncs `nav` (position plus the stable `slideId`), `blank` (blackout), and `theme` in real time.
- Receivers resolve a position by `slideId` first, so windows never drift even though channels have different page counts.
- When the presenter window opens it emits `sync-request`, and the audience window replies with `sync-state`, so a late-opened window aligns immediately.

## 4. Offline-first fonts and sub-path asset resolution

- `@fontsource-variable/*` bundles Noto Serif SC, Noto Sans SC, Source Serif 4, and Inter locally, so offline playback does not depend on an external CDN.
- Every `public/` static asset (images, logos, audio) is resolved through `assetUrl()` based on `import.meta.env.BASE_URL`, so root-path and sub-path (`VITE_BASE`) deployments work natively.

## 5. Three-tier runtime strategy for the live agent demo

```text
AgentDemo.tsx
   ├── 1. GET /api/agent ──▶ configured: true  ──▶ server-side proxy (Vite / Vercel / Cloudflare Pages)
   ├── 2. no server-side key ──▶ prompt for a key (DeepSeek by default) + real connectivity check ──▶ direct BYOK from the browser
   └── 3. offline / no key quick experience ──▶ local deterministic ReAct planner (replay.ts)
```

- With a server deployment the key stays in the backend, and the public Serverless handlers add a payload cap, a message cap, and per-IP rate limiting.
- With a static deployment and no backend, the user brings their own key and is let through only after validation passes; the key lives only in the browser's `localStorage`.
- The offline planner keeps the demo — and the "unplug the tools" contrast — working with no network at all. See [ADR-0003](../adr/0003-agent-demo-three-tier-execution.md).

## 6. Multi-preset PDF export and bookmark injection

`PrintDeck.tsx` injects `@page` sizes and ink-saving palettes into the DOM per preset (`slide` 16:9 / `paper` A4 landscape on white / `handout` A4 portrait with speaker notes), and exposes the section-to-page mapping to `window.__DECK_PRINT_META__`. After `scripts/export-pdf.mjs` drives the local headless Chrome to print, it uses `pdf-lib` to write document metadata and a UTF-16BE Chinese section bookmark outline.

## 7. Decision records

The rationale behind these choices is recorded as ADRs:

- [ADR-0001](../adr/0001-fixed-canvas-and-multimode-shell.md) — fixed canvas and the layered multi-mode shell
- [ADR-0002](../adr/0002-slide-catalog-and-channel-composition.md) — slide catalog, channel composition, stable slide ids
- [ADR-0003](../adr/0003-agent-demo-three-tier-execution.md) — three-tier agent execution
- [ADR-0004](../adr/0004-multi-preset-pdf-and-bookmarks.md) — multi-preset PDF export and bookmarks
