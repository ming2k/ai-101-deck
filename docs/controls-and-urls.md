# Controls and URLs

Every input the deck accepts — modes, keys, gestures, hashes — and the state it shares between windows.

## 1. Entries, modes and scenarios

Each scenario is a separate HTML entry (`src/entries/*.tsx`, built by the MPA config in `vite.config.ts`). The entry decides the shell and the slide set; there is no runtime mode switch between scenarios any more.

Paths below are relative to the deployment base — `BASE_PATH` in `site.config.mjs`, published as `/ai-101-deck/`. In dev the same base is used, so a link that works locally works in production.

The bare base (`/ai-101-deck`, no trailing slash — the form the sign-off QR codes encode) is answered with a `308` to `/ai-101-deck/` by the dev and preview servers, mirroring the parent-site rewrite. Every other URL has exactly one form.

| URL | Entry | `DeckMode` | Sequence | Slides | Description |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `/` | `index.html` | `web` | `WEB_SEQUENCE` | 28 | Online reader: floating HUD, selectable text, no Wake Lock unless fullscreen |
| `/present.html` | `present.html` | `present` | `PRESENT_SEQUENCE` | 30 | Clean stage mode: HUD hidden, cursor hides after 2 s, Wake Lock always requested |
| `/present.html?presenter` | `present.html` | `presenter` | `PRESENT_SEQUENCE` | 30 | Speaker console; shares the talk's sequence 1:1 so dual-screen indices never drift |
| `/print.html` | `print.html` | `print` | `PRINT_SEQUENCE` | 28 | Static print view, light theme forced, all steps expanded |
| `/print.html?preset=paper` | `print.html` | `print` | `PRINT_SEQUENCE` | 28 | A4 landscape ink-saving preset |
| `/print.html?preset=handout` | `print.html` | `print` | `PRINT_SEQUENCE` | 28 | A4 portrait handout preset |

Scenario differences — each scenario owns a complete, independent sequence (`PRESENT_SEQUENCE` / `WEB_SEQUENCE` / `PRINT_SEQUENCE`):

- `web` leaves out the two live-room-only slides: the audience-participation pause `model-audience` and the free-discussion closing page `open-floor`.
- `print` also leaves those two out, and runs `harness-timeline-print` and `agent-live-print` in place of `harness-timeline` and `agent-live` — dedicated static pages rather than interactive components.
- Because scenarios differ in length, prefer slide-id deep links over page numbers when sharing across them. See [Slides and layouts](slides-and-layouts.md#2-composition-model).

Notes:

- **Dev shortcuts.** `npm run dev:web` / `dev:present` / `dev:print` all start the same dev server and just open a different URL (`vite --open …`), so HMR behaves identically whichever one you use.
- `?presenter` is the only mode flag left inside an entry: `present.html` renders the speaker console when it is present.
- The print entry reads `?preset=paper|handout`; anything else means the 16:9 `slide` preset. There are no other query parameters.

---

## 2. Keyboard shortcuts

### Navigation (audience and presenter windows)

Registered by `useDeckNav` (`src/deck/useDeckNav.ts`), so it works in `web`, `present`, and `presenter` modes:

| Key | Behavior |
| :--- | :--- |
| `ArrowRight`, `ArrowDown`, `Space`, `PageDown`, `Enter` | Advance one step (step +1 while the current slide still has unrevealed `steps`, otherwise the next slide at step 0) |
| `ArrowLeft`, `ArrowUp`, `PageUp`, `Backspace` | Go back one step (step -1 while `step > 0`, otherwise the last step of the previous slide) |
| `Home` | Jump to slide 1, step 0 |
| `End` | Jump to the last slide, step 0 |

`PageDown` / `PageUp` cover most presentation remotes.

### Audience window (`Deck.tsx`)

| Key | Behavior |
| :--- | :--- |
| `F` / `f` | Enter or leave browser full screen |
| `D` / `d` | Toggle light / dark theme (broadcast to other windows) |
| `B` / `b` / `.` | Toggle blackout (`.` matches remotes with a blackout key) |
| `G` / `g` | Toggle the thumbnail overview dialog; it opens scrolled to the current page, and clicking a thumbnail jumps there |
| `H` / `h` | Show / hide the bottom HUD (reading entry only) |
| `?` | Toggle the shortcut help dialog |
| `P` / `p` | Talk entry only: open the speaker console at the current hash (`width=1400,height=860`) |
| `Escape` | Close the open dialog, then blackout; otherwise falls through to the browser (for example leaving full screen) |

The HUD starts hidden in `present` mode and visible in `web` mode. While enabled it only renders when no blackout is active, no overview is open, and the screen is not a portrait phone.

### Presenter window (`Presenter.tsx`)

| Key | Behavior |
| :--- | :--- |
| `T` / `t` | Start the timer, or reset it if already running |
| `B` / `b` / `.` | Toggle blackout on the audience screen |
| `D` / `d` | Toggle theme on both screens |
| `+` / `=` | Increase note font size by 2 px |
| `-` / `_` | Decrease note font size by 2 px |

`F`, `P`, `G`, `H`, and `?` are handled in the audience window; `P` is ignored in the reading entry, which never links to the speaker console.

### Key filtering rules

Every handler goes through `useKeys` (`src/deck/useKeys.ts`):

- Events carrying a `Meta`, `Ctrl`, or `Alt` modifier are always ignored, so browser shortcuts keep working.
- Events are ignored when the target is an `INPUT`, `TEXTAREA`, `SELECT`, or `contentEditable` element, so typing never pages the deck.
- `Enter` and `Space` are ignored when the target is a button, link, `[role="button"]`, `[role="tab"]`, or `summary` element, so activating a focused HUD or demo control never pages the deck instead.
- A key is only `preventDefault()`-ed when the handler reports it as handled.

Dialogs follow the focus contract described in [Architecture §7](architecture.md#7-accessibility-contract): focus moves inside on open, `Tab` stays within, `Escape` closes, and focus returns to the opener.

---

## 3. Idle cursor and touch gestures

### Idle hiding

| Mode | Idle threshold | Effect |
| :--- | :--- | :--- |
| `present` | `2000` ms without `mousemove` / `pointerdown` | Adds `.cursor-hidden` to `.deck` and fades the HUD out |
| `web` | `2800` ms | Fades the HUD out; the cursor itself stays visible |

On touch devices the HUD stays visible while idle. When the HUD is faded out, keyboard focus inside it (`.web-hud:focus-within`) brings it back, so it never becomes an invisible tab stop.

### Touch gestures

Handled by `useTouchNav` (`src/deck/useTouchNav.ts`). Mouse pointers are ignored entirely, and gestures are disabled while the overview or help dialog is open.

| Gesture | Trigger condition | Behavior |
| :--- | :--- | :--- |
| Swipe left | `\|dx\| > 56px` and `\|dx\| > \|dy\| * 1.2` and `dx < 0` | Advance one step |
| Swipe right | `\|dx\| > 56px` and `\|dx\| > \|dy\| * 1.2` and `dx > 0` | Go back one step |
| Tap left quarter | `\|dx\| < 12px`, `\|dy\| < 12px`, duration `< 500ms`, `clientX < innerWidth * 0.25` | Go back one step |
| Tap anywhere else | Same as above with `clientX >= innerWidth * 0.25` | Advance one step |

While a blackout is active, both swipe and tap cancel the blackout instead of navigating.

### Media queries

| Purpose | Media query | Source location |
| :--- | :--- | :--- |
| Portrait-phone gate | `(orientation: portrait) and (hover: none) and (pointer: coarse) and (max-width: 600px)` | `src/deck/usePhonePortrait.ts` |
| Touch full-screen chip, HUD touch adjustments | `(hover: none) and (pointer: coarse)` | `src/deck/Deck.tsx` |
| Reduced motion | `(prefers-reduced-motion: reduce)` | `src/styles.css`, `useReducedMotion()` in `Reveal.tsx` and `Deck.tsx` |

---

## 4. Hash routing

The hash mirrors the current position so a reload or a shared link lands on the same slide:

| Hash form | Description |
| :--- | :--- |
| `#/<slide-id>` | Stable slide ID (recommended), step 0; for example `#/agent-live` |
| `#/<slide-id>/<step>` | Stable slide ID and step; for example `#/pretrain/2` |
| *(none)* | First slide, step 0 |

Rules:

- Values are clamped to the valid range: the slide index to `0..slides.length - 1`, the step to `0..slide.steps`.
- An unknown id resolves to the first slide — there is no numeric fallback, because page numbers differ per scenario.
- Writing the hash uses `history.replaceState`, so paging does not pollute browser history.
- The window also listens for `hashchange`, so editing the URL, using back/forward, or opening a deep link all jump correctly.
- The presenter window is opened as `?presenter#/<slide-id>`, so it starts on the slide currently shown to the audience.

---

## 5. Cross-window sync protocol

`src/deck/sync.ts` wraps a single `BroadcastChannel` named `ai-101-deck-v2`:

| Message | Payload | Purpose |
| :--- | :--- | :--- |
| `nav` | `pos: Position`, `slideId?: string` | Slide / step changed in one window |
| `blank` | `blank: boolean` | Blackout toggled |
| `theme` | `theme: "light" \| "dark"` | Theme toggled |
| `sync-request` | — | A newly opened window asks for the current state |
| `sync-state` | `pos`, `slideId?`, `blank`, `theme` | The audience window answers a `sync-request` |

- Peers resolve an incoming position by `slideId` first and only fall back to `pos.index`, so windows on channels with different page counts still land on the same slide.
- The presenter window posts `sync-request` on mount, so a late-opened window aligns immediately instead of starting from the first slide.
- Echo suppression: `useDeckNav` records the last remote position in a ref and skips re-broadcasting a position it just received.
- In browsers without `BroadcastChannel`, the module degrades to a no-op and each window simply works on its own.

---

## 6. Persisted browser state

| Key | Store | Values | Written by |
| :--- | :--- | :--- | :--- |
| `ai-101-deck-theme` | `localStorage` | `"light"` \| `"dark"` (mirrored to `html[data-theme]`) | `src/deck/theme.ts` |
| `ai-101-deck-note-size` | `localStorage` | `14`–`32` (px, default `18`) | `src/deck/Presenter.tsx` |
| `ai-101-deck-agent-provider-v1` | `localStorage` | JSON: `presetId`, `baseUrl`, `apiKey`, `model`, `verified` | `src/agent/provider.ts` |

The agent BYOK key never leaves the browser; clearing it from the agent slide's panel removes this entry.
