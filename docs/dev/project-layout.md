# Project layout

`ai-101-deck` is a single-package Vite + React + TypeScript frontend project with cross-platform Serverless proxy entry points. The source is split into "playback engine / shared layouts / section content / interactive demos / server-side proxy". Slide content is a typed catalog in `src/slides.tsx`, and each runtime channel composes its sequence through `src/deck/compose.ts`.

## Repository directory map

```text
.
├── api/
│   └── agent.ts                    Vercel Edge Function proxy entry (/api/agent)
├── functions/
│   └── api/agent.ts                Cloudflare Pages Function proxy entry (/api/agent)
├── server/
│   └── agent-handler.ts            Cross-platform standard Web Fetch handler (rate limiting, validation, GET status probe)
├── docs/                           Documentation (public Diátaxis docs + dev/ contributor docs)
├── public/                         Static assets copied verbatim into dist/
│   ├── images/                     Illustrations (model-forecast / model-runway / model-scale)
│   ├── logos/                      SVG logos of major models and vendors
│   └── music/                      Live agent demo audio (nobody-knows.mp3)
├── scripts/
│   └── export-pdf.mjs              Multi-preset headless Chrome PDF export with pdf-lib bookmark injection
├── src/
│   ├── main.tsx                    Entry: resolves the runtime mode and dispatches Deck / Presenter / PrintDeck
│   ├── slides.tsx                  SLIDE_CATALOG + BASE_SEQUENCE (29) + CHANNEL_PATCHES + 7-section budget
│   ├── styles.css                  Design tokens, light/dark themes, the 1920×1080 canvas, HUD and print preset styles
│   ├── deck/                       Slide playback engine (decoupled from any specific talk content)
│   ├── layouts/                    Shared layout components (Title, SectionTitle, Statement, Points, etc.)
│   ├── sections/                   Business slide components for each act
│   ├── agent/                      Slides 15–18 agent concepts, BYOK validation, offline replay, and the live demo
│   └── prompt/                     Slide 25 prompt-toolkit interactive page
├── .env.example                    Environment variable template
├── vercel.json                     Vercel build and static asset caching configuration
├── index.html                      HTML host page (with Open Graph / Twitter Card metadata)
├── package.json                    Dependencies and npm scripts (dev / build / preview / pdf*)
├── tsconfig.json                   TypeScript strict-mode configuration (noEmit: true)
└── vite.config.ts                  Vite config (including VITE_BASE and the local agentProxy middleware)
```

## Core directory responsibilities

### `src/deck/` — playback and multi-mode engine

Handles generic playback, online reading, and print export, without depending on any specific talk copy:

| File | Responsibility |
| :--- | :--- |
| `mode.tsx` | Resolves the `web` / `present` / `presenter` / `print` modes, provides `RenderSurfaceContext` (`live` / `thumb` / `print`) and `assetUrl()` sub-path resolution |
| `compose.ts` | `DeckChannel` (`web` / `present` / `print`), `channelOf()`, the five declarative patch primitives (`omit` / `replace` / `insertBefore` / `insertAfter` / `override`), and `composeSlides()` |
| `sync.ts` | Strongly typed `BroadcastChannel("ai-101-deck-v2")` sync bus (paging with `slideId`, blackout, theme, and initial state pull) |
| `Deck.tsx` | Main audience / online-reading container: transition animation, blackout, overview grid, web HUD, shortcut help, Wake Lock, and the mobile gate |
| `WebHud.tsx` | Floating navigation bar for online reading and the shortcut help dialog |
| `Presenter.tsx` | Presenter console: dual canvas preview, remote blackout/theme/paging controls, note font size adjustment, section timer, and Wake Lock |
| `PrintDeck.tsx` | Standalone print view: supports the `slide` (16:9), `paper` (A4 landscape, ink-saving white background), and `handout` (A4 portrait with notes) presets and exposes bookmark metadata |
| `Stage.tsx` | Fixed `1920×1080` canvas that scales proportionally into any container via `ResizeObserver` |
| `SlideView.tsx` | Single-slide renderer providing `RenderSurfaceContext`, `StepContext`, the footer, and the progress bar |
| `Reveal.tsx` | Progressive reveal component driven by `step` |
| `Overview.tsx` | Thumbnail overview grid opened with `G` (passes `surface="thumb"`) |
| `RotateGate.tsx` | Landscape / full-screen gate for portrait phones |
| `useDeckNav.ts` | Paging state machine (`move`), stable-slide-id hash persistence (numeric legacy fallback), and cross-window navigation sync |
| `useWakeLock.ts` | Wrapper around the Screen Wake Lock API to prevent the display from sleeping during a talk |
| `useKeys.ts` | Global keyboard listener (automatically skips modifier keys and form input controls) |
| `useTouchNav.ts` | Mobile swipe and tap paging gestures (ignores mouse input) |
| `useFullscreen.ts` | Fullscreen API wrapper plus a landscape lock attempt |
| `usePhonePortrait.ts` | Portrait-phone media query detection (`max-width: 600px` with a coarse pointer) |
| `useMediaQuery.ts` | Generic media query hook |
| `theme.ts` | Light/dark theme switching, `localStorage` persistence, `BroadcastChannel` sync, and the `useTheme()` hook |
| `motion.ts` | Motion animation parameters for slide transitions and reveals |
| `types.ts` | `Section`, `SlideDef`, and `Position` type definitions |
| `icons.tsx` | Inline SVG icons used by the UI |

### `src/layouts/` — shared layouts

`src/layouts/index.tsx` exports seven reusable layouts: `Title`, `SectionTitle`, `Statement`, `Points`, `Compare`, `Flow`, and `Placeholder`. See [Layouts and slide schema reference](../reference/layouts-and-slide-schema.md).

### `src/sections/` — section content components

| File | Corresponding section |
| :--- | :--- |
| `IntroAndPrinciples.tsx` | Opening question wall + act 1 "models and how they work" (static assets go through `assetUrl`) |
| `EvolutionSlides.tsx` | Act 2 "putting the model on a leash (harness evolution)"; also exports `HarnessTimelinePrintSlide`, the static milestone overview used by the print channel |
| `ProductAndModelChoice.tsx` | Act 4 "choosing products and models" |
| `PromptTheoryAndOutput.tsx` | Act 5 "prompts and expressiveness" + the closing coping slide |

### `src/agent/` and `src/prompt/` — topic and interactive demos

| File | Responsibility |
| :--- | :--- |
| `src/agent/config.ts` | System prompt for the live agent, initial home state, the 5 tool definitions, and example prompts |
| `src/agent/provider.ts` | DeepSeek default preset, multi-vendor/custom `URL + Key + Model` configuration, local storage, and real connectivity validation |
| `src/agent/replay.ts` | Local deterministic ReAct planner for the offline demo, plus `PRINT_SNAPSHOT_HOME` / `PRINT_SNAPSHOT_LOG` used by the print slide |
| `src/agent/AgentDemo.tsx` | Interactive agent demo (server probe / no-key onboarding / offline demo) plus `AgentDemoPrintSlide`, the dedicated static slide used by the print channel |
| `src/agent/AgentSlides.tsx` | Slides 15–16: agent concepts and recipe explanation |
| `src/agent/HarnessExtension.tsx` | Slide 18: harness extension notes |
| `src/agent/ToolIcon.tsx` | Home tool icon component |
| `src/prompt/PromptSlides.tsx` | Slide 25: interactive page of common prompting principles (distinguishes live-copy vs. print-state copy) |
