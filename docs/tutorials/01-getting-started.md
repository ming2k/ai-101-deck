# Getting started tutorial

This tutorial gets `ai-101-deck` running in a few minutes: a first playback session, the presenter view, and the slide-17 agent demo.

## 1. Install and start

From the repository root:

```bash
npm install
npm run dev
```

Open the printed URL (default `http://localhost:5173`). You land on the cover slide, *AI，其实很简单* ("AI is actually simple"), in `web` mode with a floating control bar at the bottom.

## 2. Move around

1. Press `→` or `Space` to advance. Slides with reveals show each step first, then move on.
2. Press `G` to open the thumbnail overview and click any slide to jump; `G` or `Esc` closes it.
3. Press `D` to switch between light and dark (light is the default; dark helps in a dim room).
4. Press `F` for full screen, `B` or `.` to black out.
5. Press `?` for the shortcut sheet, and `H` to hide or show the bottom HUD.

The URL hash tracks your position using the stable slide id (`#/agent-live`, `#/pretrain/2`), so a reload or a copied link returns to the same slide and step. Legacy numeric links such as `#/17` still work.

## 3. Open the presenter window

1. Press `P`. A separate window opens as `?presenter#/<current-slide>`.
2. The speaker console shows:
   - Top: elapsed time, total planned time, the current section's planned window, and a pace hint.
   - Left: the current slide at the current step.
   - Right: the next slide, then the speaker notes for the current slide.
   - Buttons for timer, blackout, theme, and previous/next.
3. Press `T` to start the timer; press `T` again to reset it.
4. Page in either window — both stay in sync, including blackout and theme.

## 4. Try the agent demo (optional)

1. Create `.env.local` in the repository root:
   ```bash
   OPENCODE_API_KEY=your_api_key_here
   ```
2. Restart `npm run dev` so the server picks the key up.
3. Check the server sees it: `curl -sS http://localhost:5173/api/agent` should return `"configured": true`.
4. Open `http://localhost:5173/#/agent-live`, click anywhere once (this unlocks browser audio), then send one of the examples, for example 把窗帘拉开，放一首 Nobody Knows.
5. Watch the `REASON · 想` → `ACT · 做` → `OBSERVE · 看` trace on the right while the room updates on the left.

No key, or no network? The agent slide still demos: click 先用离线演示体验 for the local replay planner, or enter your own provider key in the setup form (DeepSeek by default) and press 检测并启用. Details are in [Running the live agent demo](../how-to/live-agent-demo.md).

## 5. Where to go next

- Deliver the talk, run dual screens, or use a phone: [Rehearsing and delivering the talk](../how-to/present-and-rehearse.md).
- Produce a PDF handout: [Exporting the PDF deck](../how-to/export-pdf.md).
- Understand the canvas, sync protocol, and proxy boundary: [Architecture](../explanation/architecture.md).
- Look up a key, URL parameter, or tool schema: [Reference](../reference/index.md).
