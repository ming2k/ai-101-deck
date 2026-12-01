# Local development loop

The day-to-day development loop in the source tree: start the servers, preview each delivery scenario locally (online website / on-site talk / print and PDF), iterate module by module, debug, confirm HMR boundaries, and run pre-release verification.

Dependency installation and `.env.local` preparation are covered in [Environment setup](setup.md); directory responsibilities are covered in [Project layout](project-layout.md).

---

## 1. Start the local servers

### Dev server (day-to-day editing and rehearsal)

```bash
npm run dev
```

Listens on `http://localhost:5173` by default. This mode enables Vite HMR and mounts the `agent-proxy` middleware from `vite.config.ts` (`GET/POST /api/agent`).

### Production build and local preview (the real talk and delivery verification)

```bash
npm run build && npm run preview
```

- `npm run build` first runs `tsc -b` for strict type checking, then `vite build` to output into `dist/`.
- `npm run preview` listens on `http://localhost:4173` by default and also mounts the `agent-proxy` middleware.
- All variable fonts, images, SVGs, and audio are bundled locally, so playback still works with no network.

---

## 2. Preview each scenario locally

After starting `npm run dev` (port `5173`) or `npm run preview` (port `4173`), open the corresponding URL to verify every delivery scenario one by one:

| Target scenario | Local preview URL (using `5173`) | Acceptance points |
| :--- | :--- | :--- |
| **Online reading (default)** | `http://localhost:5173/` | Moving the mouse reveals a minimal floating HUD at the bottom (paging / outline / light-dark / PDF / present / full screen / `?`); on desktop the body text can be selected and copied directly; press `H` to hide/show the HUD |
| **Distraction-free on-site talk** | `http://localhost:5173/?present` | No bottom HUD, the cursor hides after 2 seconds of inactivity, a Wake Lock is requested automatically to keep the screen on, press `F` for full screen |
| **Dual-screen presenter console** | `http://localhost:5173/?presenter` | Top timer + remote blackout + light/dark sync + paging buttons + note font size `A-`/`A+`; bidirectional sync of paging, blackout, and theme with the audience screen |
| **Live agent (server-side key)** | `http://localhost:5173/#/agent-live` (key filled in `.env.local`) | Automatically probes `GET /api/agent`, which returns `configured: true`; a green dot labelled "server · model name" appears in the top-right and you can chat directly |
| **Live agent (no key / BYOK)** | Temporarily comment out the key in `.env.local` and restart, then open `http://localhost:5173/#/agent-live` | A "connect a real LLM" form appears automatically, preset to **DeepSeek** by default, supporting a custom `Provider URL + Key + Model` with a real connectivity check; one click at the bottom switches to the "offline demo" |
| **PDF · shareable digital preset (16:9)** | `http://localhost:5173/?print&preset=slide` | 28 pages at `1920×1080` on a warm paper background; page 13 is the five-year milestone summary and page 16 the complete ReAct trace snapshot |
| **PDF · ink-saving paper preset (A4 landscape)** | `http://localhost:5173/?print&preset=paper` | A4 landscape with a pure white background, high contrast, and thin borders, ready for direct laser printing |
| **PDF · handout preset (A4 portrait)** | `http://localhost:5173/?print&preset=handout` | A4 portrait: slide on the top half, `slide.notes` talking points and ruled writing lines on the bottom half |
| **Sub-path static deployment check** | `VITE_BASE=/ai-101-deck/ npm run build && npm run preview` | Open `http://localhost:4173/ai-101-deck/` and confirm that images, logos, and music all load correctly |

> Tip: at the top of the `/?print` page you can click the preset tabs to switch the preview live between "shareable digital / ink-saving paper / handout".

Two build-time switches are worth knowing while testing:

- `?mode=web` forces online-reader mode even when `VITE_DEFAULT_MODE=present` is baked into the build.
- `VITE_DEFAULT_MODE=present` (build-time) makes `/?present` the default entry, so a deployed site opens straight into clean stage mode.

---

## 3. Command cheat sheet

| Goal | Command |
| :--- | :--- |
| Start the dev server with HMR | `npm run dev` |
| Run the TypeScript type check only | `npx tsc -b` |
| Full type check + production build | `npm run build` |
| Build with clean stage mode as the default entry | `VITE_DEFAULT_MODE=present npm run build` |
| Build for a sub-path deployment | `VITE_BASE=/ai-101-deck/ npm run build` |
| Serve the production build locally | `npm run preview` |
| Export the shareable digital PDF (16:9, with bookmarks) | `npm run pdf` |
| Export the ink-saving paper PDF (A4 landscape, with bookmarks) | `npm run pdf:paper` |
| Export the handout PDF (A4 portrait, with bookmarks) | `npm run pdf:handout` |
| Build once and export all 3 PDF variants | `npm run pdf:all` |
| Export one preset explicitly | `npm run pdf -- --preset=paper` |
| Quickly re-export all PDFs from the existing `dist/` | `npm run pdf:all -- --no-build` |
| Set the output path for a single PDF | `npm run pdf -- --out=~/Desktop/ai.pdf` |
| Export a PDF with a specific local Chrome | `CHROME_PATH=/path/to/chrome npm run pdf` |

---

## 4. Iterating on a specific module

| Change target | Files to look at | Verification entry point |
| :--- | :--- | :--- |
| Slide order, step counts (`steps`), speaker notes (`notes`) | `src/slides.tsx` (`SLIDE_CATALOG`, `BASE_SEQUENCE`, `CHANNEL_PATCHES`) | `http://localhost:5173/#/<slide-id>` plus `?presenter` and `?print&preset=handout` |
| Section slide content, animation, and print-state snapshots | `src/sections/*.tsx`, `src/prompt/PromptSlides.tsx` | The matching `#/<slide-id>` and `/?print` |
| Shared layout components (`Title`, `Points`, `Compare`, etc.) | `src/layouts/index.tsx`, `src/styles.css` | The matching slides and all three `?print` presets |
| Live agent prompts, tools, DeepSeek/BYOK validation, or offline replay | `src/agent/config.ts`, `src/agent/provider.ts`, `src/agent/replay.ts`, `src/agent/AgentDemo.tsx` | `http://localhost:5173/#/agent-live` |
| Server-side proxy and Serverless rate-limiting logic | `vite.config.ts`, `server/agent-handler.ts`, `api/agent.ts`, `functions/api/agent.ts` | Restart `npm run dev` / `npm run preview` after changes |
| Playback shell (modes, HUD, dual-screen sync, presenter screen, print shell) | `src/deck/*.tsx`, `src/deck/*.ts` | Test desktop shortcuts, dual-screen sync, mobile, and `?print` |
| Headless PDF export and bookmark injection script | `scripts/export-pdf.mjs` | Run `npm run pdf:all -- --no-build` |

### Testing the audience and presenter windows together

1. Open `http://localhost:5173/?present` (or `/`).
2. Press `P` to pop out the presenter window (equivalent to `http://localhost:5173/?presenter#/1`); on startup the presenter screen automatically syncs the audience screen's current slide, blackout state, and theme.
3. On either side press `→` / `←` to page, `B` for blackout, and `D` to toggle light/dark, and confirm both windows stay consistent in real time over `BroadcastChannel("ai-101-deck-v2")`.
4. In the presenter window, test the timer button (`T`), the remote blackout banner, and the note font size `A-`/`A+` (`-`/`+`).

### Testing mobile and the portrait gate

1. Open device emulation (Device Toolbar) in DevTools and switch to a portrait phone `<= 600px` wide (for example an iPhone or Pixel).
2. Confirm that portrait triggers the `RotateGate` screen (the media query is defined in `src/deck/usePhonePortrait.ts`).
3. After tapping "仍然竖屏查看" ("view in portrait anyway"), confirm that a "横屏观看" ("watch in landscape") hint button appears at the bottom; after rotating to landscape, confirm that swipe and tap paging work.

---

## 5. Debugging

### Debugging the live agent proxy (`/api/agent`)

- Check whether the server has a key configured:
  ```bash
  curl -sS http://localhost:5173/api/agent
  # returns {"configured":true,"model":"deepseek-v4.1-flash"} or {"configured":false}
  ```
- Verify proxy forwarding directly:
  ```bash
  curl -sS -X POST http://localhost:5173/api/agent \
    -H 'Content-Type: application/json' \
    -d '{"messages":[{"role":"user","content":"你好"}]}'
  ```
- Common status codes: `405` (not GET/POST), `413` (body too large), `429` (Serverless public rate limiting), `500`/`503` (missing `OPENCODE_API_KEY`), `502` (upstream connection failure or timeout).
- To reset the custom key (BYOK) stored in the browser, click "清除本地 Key" ("clear local key") in the agent slide's configuration panel, or delete `localStorage["ai-101-deck-agent-provider-v1"]` in DevTools.

### Debugging the print view and PDF export

- Open `http://localhost:5173/?print&preset=slide|paper|handout` directly in the browser to debug layout quickly without launching headless Chrome every time.
- After exporting, use `pdf-lib` or open `dist/ai-101-deck*.pdf` directly to check the page count (exactly 28 pages for the print channel, with no overflowing blank pages) and the 7 Chinese section bookmarks in the sidebar.

### Debugging keyboard handling and state persistence

- `useKeys` automatically ignores events with `Meta` / `Ctrl` / `Alt` modifiers, as well as keys pressed while focus is inside an `INPUT`, `TEXTAREA`, `SELECT`, or `contentEditable` element. To regain shortcut control, blur the field (the slide-17 API-key input does this on `Escape`) or click outside it.
- Persistence keys:
  - `localStorage["ai-101-deck-theme"]`: theme (`light` / `dark`)
  - `localStorage["ai-101-deck-note-size"]`: presenter note font size (`14`–`32`, default `18`)
  - `localStorage["ai-101-deck-agent-provider-v1"]`: the slide-17 BYOK custom model configuration

---

## 6. HMR and restart boundaries

| What you change | Behavior |
| :--- | :--- |
| `src/**/*.tsx`, `src/**/*.ts`, `src/styles.css` | Vite HMR hot update; no dev server restart needed |
| `public/**` (images, logos, audio) | Static assets take effect immediately; refresh the page to see the latest content |
| `.env.local` (`OPENCODE_*` / `VITE_*`) | **Read by `loadEnv` only at server startup**; you must restart `npm run dev` or `npm run preview` after changing it |
| `vite.config.ts` | Vite restarts automatically; after changing proxy logic a manual restart is recommended to confirm |
| `server/**`, `api/**`, `functions/**` | Only take effect when deployed to the corresponding Serverless platform or simulated locally |
| `scripts/export-pdf.mjs` | Only runs when executing `npm run pdf*` |

---

## 7. Pre-commit checklist

1. **Type check and production build**: `npm run build` passes with exit code `0`.
2. **Manual walkthrough of every scenario**: under `npm run preview`, check `/` (web HUD), `/?present` (distraction-free talk), and `/?presenter` (dual-screen sync and note controls).
3. **Verify all three PDF exports**:
   ```bash
   npm run pdf:all -- --no-build
   ```
   Confirm that `slide`, `paper`, and `handout` each output exactly 28 pages and include 7 section bookmarks.
4. **Verify the agent demo (`agent-live`)**: check automatic server-side key detection, the DeepSeek onboarding and connectivity check when no key is present, a custom URL/model, and the offline demo fallback.
5. **Sensitive-information check**: confirm that `.env.local` is untracked (no key file should appear in `git status`).

---

## 8. Related documentation

- [Environment setup](setup.md) — preparing Node.js, Chrome, and `.env.local`
- [Project layout](project-layout.md) — source tree and module responsibility boundaries
- [Rehearsing and delivering the talk](../how-to/present-and-rehearse.md) — speaker-facing run and playback steps
- [Running the live agent demo](../how-to/live-agent-demo.md) — server-side proxy, BYOK, and offline demo guide
- [Exporting the PDF deck](../how-to/export-pdf.md) — the three PDF presets and bookmark export
- [Controls, shortcuts, and URL reference](../reference/controls-and-urls.md) — complete interaction and parameter tables
- [Agent proxy and tools reference](../reference/agent-api-and-tools.md) — `/api/agent` protocol, the Serverless proxy, and the tool schema
