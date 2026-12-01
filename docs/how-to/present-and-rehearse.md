# Rehearsing and delivering the talk

This guide covers running `ai-101-deck` for rehearsal, for the real talk on stage, for a dual-screen setup, and on phones and tablets. For the print/PDF path see [Exporting the PDF deck](export-pdf.md).

## 1. Rehearsal (dev server)

```bash
npm run dev
```

Open `http://localhost:5173`. Editing `src/slides.tsx` hot-reloads without losing your place, and the dev server also mounts the `/api/agent` proxy so slide 17 behaves like production.

The default entry is `web` mode: a floating HUD at the bottom with paging, outline (`G`), theme, PDF, presenter, full screen, and `?`. Press `H` to hide it, `?` for the shortcut sheet.

## 2. The real talk (build + preview)

```bash
npm run build && npm run preview
```

Serves `http://localhost:4173` and differs from dev in three useful ways:

- **Offline-safe**: all variable fonts (Noto Serif SC, Noto Sans SC, Source Serif 4, Inter), images, SVGs, and the audio file are bundled; no CDN is contacted.
- **Sub-path aware**: pass `VITE_BASE=/ai-101-deck/ npm run build` to deploy under a prefix; every asset goes through `assetUrl()`.
- **Same agent proxy**: `vite preview` mounts `/api/agent` too, so the agent slide (`#/agent-live`) still works when a network is available.

For the stage, open `/?present`:

- No HUD (press `H` if you ever want it back).
- The cursor hides after 2 seconds of inactivity and reappears on movement.
- A Screen Wake Lock is requested so the projector does not sleep; the lock is also held whenever full screen is active in `web` mode.
- Press `F` for full screen.

If you would rather have clean mode as the default entry point, build with `VITE_DEFAULT_MODE=present`.

## 3. Dual-screen setup (audience screen + speaker screen)

1. Set the external projector to "extended display", not mirroring.
2. Press `P` in the deck. A presenter window opens as `?presenter#/<current-slide-id>` at `1400×860`. It resolves the same 29-slide `present` channel, so page numbers match the audience screen exactly.
3. Drag the main window to the projector and press `F`; keep the presenter window on the laptop.
4. Start the timer with `T` in the presenter window. It reads the section budgets from `src/slides.tsx` and shows:
   - Elapsed time, total planned time, and the planned window for the current section (for example `计划 13:00–20:00`).
   - A pace hint: `比计划快 …`, `进度正常`, or `比计划慢 …`.
5. Advance slides with a clicker (`PageDown` / `PageUp`), the arrow keys, or the `←` / `→` buttons. Both windows stay in sync.
6. Press `B` (or `.`) to black out the audience screen; a banner in the presenter window reminds you it is active, and pressing `B` again restores it.
7. Press `D` to switch light/dark on both screens at once.
8. Adjust note size with `A-` / `A+` or the `-` / `+` keys. The size (14–32 px, default 18) is remembered in `localStorage`.

### How the two windows stay in sync

A single `BroadcastChannel("ai-101-deck-v2")` carries navigation, blackout, and theme messages. When the presenter window opens it sends `sync-request`, and the audience window answers with `sync-state`, so the speaker console starts on the slide the audience is already looking at instead of slide 1. Either window can drive.

## 4. Phones and tablets

The deck is a fixed 16:9 canvas, so phones get an explicit gate instead of a squashed slide:

- **Landscape phone / tablet**: fills the screen; swipe left/right to page, tap the left quarter to go back, tap elsewhere to go forward. While blacked out, the first gesture restores the screen instead of navigating.
- **Portrait phone (≤ 600px wide)**: the 请横屏观看 gate appears, offering 横屏全屏观看 (which also attempts an orientation lock where supported) and 仍然竖屏查看. After dismissing, a small 横屏观看 button stays at the bottom to bring the gate back.
- **iPhone Safari**: no Fullscreen API for pages, so the gate only prompts you to rotate; the full-screen button is not offered.
- **Portrait tablet (> 600px wide)**: no gate; the slide simply scales to the width.
- **Touch devices in general**: a small 全屏 chip sits in the top corner while full screen is not active.

## 5. Pre-talk checklist

1. `npm run build && npm run preview` succeeds and the deck opens on the cover slide.
2. `/?present` shows no HUD, hides the cursor after 2 seconds, and requests a wake lock.
3. `P` opens the presenter window on the right slide, notes are legible at your chosen size, and `T` starts the timer.
4. `B` blacks out the audience screen and shows the banner; `B` again restores it.
5. The agent slide (`#/agent-live`) responds — through the server key, a verified BYOK key, or the offline demo — and audio plays after the first click.
6. A PDF export exists as a backup: see [Exporting the PDF deck](export-pdf.md).

Full key tables and gesture thresholds are in [Controls, shortcuts, and URL reference](../reference/controls-and-urls.md).
