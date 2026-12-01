# ADR-0001: Fixed 1920×1080 canvas and a layered multi-mode shell

- **Status**: Accepted
- **Date**: 2026-12-01

## Context

`ai-101-deck` has to support online reading, dual-screen talks on a projector, and PDF printing at the same time. In the early version `?print` was implemented as a module side effect at the end of `src/slides.tsx`: it created a second `createRoot` and hid `#root` with CSS, and there was no shell distinction between "online reading" and "clean presentation".

## Decision

1. Keep a fixed `1920×1080` logical canvas with `ResizeObserver`-based uniform scaling (`Stage.tsx`), so projectors at any resolution, the presenter preview, and the print layout never drift.
2. Resolve and dispatch four runtime shells from the entry point `src/main.tsx` through `src/deck/mode.tsx`:
   - `web` (default online reading: minimal floating HUD, selectable body text on desktop)
   - `present` (clean presentation: no HUD, idle cursor hiding, Wake Lock against display sleep)
   - `presenter` (speaker console: dual canvas preview, remote blackout/theme/paging, note font size, section timer, Wake Lock)
   - `print` (a separate `PrintDeck` pagination container with animation fully disabled)
3. Introduce `RenderSurfaceContext` (`live | thumb | print`) to replace the previous reuse of `StepContext === Infinity`.
4. Route every `public/` static asset through `assetUrl()` (based on `import.meta.env.BASE_URL`), so root-path and sub-path (`VITE_BASE`) deployments work natively.

## Consequences

- **Positive**: a single React root, so `?print` no longer renders twice; online reading and on-site presenting each get the experience they need, with zero duplicated styles.
- **Cost**: any new page that references `public/` assets must wrap them in `assetUrl()`.
