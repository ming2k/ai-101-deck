# Controls, shortcuts, and URL reference

## 1. Runtime modes and content channels

Modes are parsed once at startup by `parseAppMode()` in `src/deck/mode.tsx`, then mapped to a content channel by `channelOf()` in `src/deck/compose.ts`:

| URL | `DeckMode` | Channel | Slides | Description |
| :--- | :--- | :--- | :--- | :--- |
| `/` | `web` | `web` | 28 | Online reader: floating HUD, selectable text, no wake lock unless fullscreen |
| `/?present` or `/?mode=present` | `present` | `present` | 29 | Clean stage mode: HUD hidden, cursor hides after 2 s, wake lock always requested |
| `/?presenter` | `presenter` | `present` | 29 | Speaker console; shares the `present` sequence 1:1 so dual-screen indices never drift |
| `/?print` | `print` | `print` | 28 | Static print view, light theme forced, all steps expanded |
| `/?print&preset=paper` | `print` | `print` | 28 | A4 landscape ink-saving preset |
| `/?print&preset=handout` | `print` | `print` | 28 | A4 portrait handout preset |
| `/?mode=web` | `web` | `web` | 28 | Forces web mode regardless of `VITE_DEFAULT_MODE` |

Channel differences:

- `web` and `print` omit the live audience-participation slide `model-audience`, so online reading and paper flow without a "raise your hand" pause.
- `print` additionally replaces `harness-timeline` with `harness-timeline-print` and `agent-live` with `agent-live-print` — dedicated static pages rather than interactive components.
- Because channels differ in length, prefer slide-id deep links (`#/agent-live`) over page numbers when sharing across channels. See [Layouts and slide schema reference](layouts-and-slide-schema.md) for the composition model.

Notes:

- `?print` is matched first and wins over every other parameter.
- The preset may also be passed as the value of `print` itself (`?print=handout`); anything other than `paper` or `handout` falls back to `slide`.
- Without a query parameter, `VITE_DEFAULT_MODE=present` makes `present` the default; otherwise the default is `web`.

---

## 2. Keyboard shortcuts

### Navigation (active in both the audience and presenter windows)

Registered by `useDeckNav` (`src/deck/useDeckNav.ts`), so it works in `web`, `present`, and `presenter` modes:

| Key | Behavior |
| :--- | :--- |
| `ArrowRight`, `ArrowDown`, `Space`, `PageDown`, `Enter` | Advance one step (step +1 while the current slide still has unrevealed `steps`, otherwise go to the next slide at step 0) |
| `ArrowLeft`, `ArrowUp`, `PageUp`, `Backspace` | Go back one step (step -1 while `step > 0`, otherwise go to the last step of the previous slide) |
| `Home` | Jump to slide 1, step 0 |
| `End` | Jump to the last slide, step 0 |

`PageDown` / `PageUp` cover most presentation remotes.

### Audience window (`Deck.tsx`)

| Key | Behavior |
| :--- | :--- |
| `F` / `f` | Enter or leave browser full screen |
| `D` / `d` | Toggle light / dark theme (broadcast to other windows) |
| `B` / `b` / `.` | Toggle blackout (`.` matches remotes with a blackout key) |
| `G` / `g` | Toggle the thumbnail overview grid |
| `H` / `h` | Show / hide the bottom HUD |
| `?` | Toggle the shortcut help dialog |
| `P` / `p` | Open the presenter window at the current hash (`width=1400,height=860`) |
| `Escape` | Close the help dialog, then the overview, then blackout; otherwise falls through to the browser (for example leaving full screen) |

The HUD itself starts hidden in `present` mode and visible in `web` mode. While the HUD is enabled it only renders when no blackout is active, no overview is open, and the screen is not a portrait phone.

### Presenter window (`Presenter.tsx`)

| Key | Behavior |
| :--- | :--- |
| `T` / `t` | Start the timer, or reset it if already running |
| `B` / `b` / `.` | Toggle blackout on the audience screen |
| `D` / `d` | Toggle theme on both screens |
| `+` / `=` | Increase note font size by 2 px |
| `-` / `_` | Decrease note font size by 2 px |

`F`, `P`, `G`, `H`, and `?` are handled only in the audience window.

### Key filtering rules

Every handler goes through `useKeys` (`src/deck/useKeys.ts`):

- Events carrying a `Meta`, `Ctrl`, or `Alt` modifier are always ignored, so browser shortcuts keep working.
- Events are ignored when the target is an `INPUT`, `TEXTAREA`, `SELECT`, or `contentEditable` element, so typing never pages the deck.
- A key is only `preventDefault()`-ed when the handler reports it as handled.

---

## 3. Idle cursor and touch gestures

### Idle hiding

| Mode | Idle threshold | Effect |
| :--- | :--- | :--- |
| `present` | `2000` ms without `mousemove` / `pointerdown` | Adds `.cursor-hidden` to `.deck` and fades the HUD out |
| `web` | `2800` ms | Fades the HUD out; the cursor itself stays visible |

On touch devices the HUD stays visible while idle.

### Touch gestures

Handled by `useTouchNav` (`src/deck/useTouchNav.ts`). Mouse pointers are ignored entirely, and gestures are disabled while the overview or help dialog is open.

| Gesture | Trigger condition | Behavior |
| :--- | :--- | :--- |
| Swipe left | `\|dx\| > 56px` and `\|dx\| > \|dy\| * 1.2` and `dx < 0` | Advance one step |
| Swipe right | `\|dx\| > 56px` and `\|dx\| > \|dy\| * 1.2` and `dx > 0` | Go back one step |
| Tap left quarter | `\|dx\| < 12px`, `\|dy\| < 12px`, duration `< 500ms`, `clientX < innerWidth * 0.25` | Go back one step |
| Tap anywhere else | Same as above with `clientX >= innerWidth * 0.25` | Advance one step |

While a blackout is active, both swipe and tap simply cancel the blackout instead of navigating.

### Media queries

| Purpose | Media query | Source location |
| :--- | :--- | :--- |
| Portrait-phone gate | `(orientation: portrait) and (hover: none) and (pointer: coarse) and (max-width: 600px)` | `src/deck/usePhonePortrait.ts` |
| Touch full-screen chip, HUD touch adjustments | `(hover: none) and (pointer: coarse)` | `src/deck/Deck.tsx` |

---

## 4. Hash routing

The hash mirrors the current position so a reload or a shared link lands on the same slide:

| Hash form | Description |
| :--- | :--- |
| `#/<slide-id>` | Stable slide ID (recommended), step 0; for example `#/agent-live` |
| `#/<slide-id>/<step>` | Stable slide ID and step; for example `#/pretrain/2` |
| `#/<slide>` | Legacy 1-based slide number fallback; for example `#/17` |
| *(none)* | First slide, step 0 |

Rules:

- Values are clamped to the valid range: the slide index to `0..slides.length - 1`, the step to `0..slide.steps`.
- An unknown id that is not numeric resolves to the first slide; a numeric token is treated as a legacy 1-based page number.
- Writing the hash uses `history.replaceState`, so paging does not pollute browser history.
- The window also listens for `hashchange`, so editing the URL, using back/forward, or opening a deep link all jump correctly.
- The presenter window is opened as `?presenter#/<slide-id>`, which means it starts on the slide currently shown to the audience.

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

The agent BYOK key never leaves the browser; clearing it from the slide-17 panel removes this entry.
