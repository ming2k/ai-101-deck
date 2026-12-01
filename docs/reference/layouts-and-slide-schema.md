# Layouts and slide schema reference

## 1. Core data structures

Defined in `src/deck/types.ts`:

### `Section`

Describes an act of the talk and its time budget; the presenter console uses it to show pacing:

| Field | Type | Description |
| :--- | :--- | :--- |
| `id` | `string` | Unique section id, referenced by `SlideDef.section` |
| `title` | `string` | Section name shown in the footer, handout header, and presenter bar |
| `minutes` | `number` | Planned duration in minutes; the sum across sections drives the pacing timer |

### `SlideDef`

One resolved slide. Slides are not written as `SlideDef` literals: they are `SlideBlueprint`s (a `SlideDef` without `id`) stored in the catalog and materialized by the composer.

| Field | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `id` | `string` | Yes | Stable slide id, also the React `key` and the deep-link token |
| `section` | `string` | Yes | Owning `Section.id` |
| `steps` | `number` | No | Number of in-slide reveals (the highest `<Reveal at={n}>`); `0` or omitted shows everything at once |
| `notes` | `string` | No | Speaker notes; rendered in the presenter window and in the PDF handout |
| `bare` | `boolean` | No | When `true`, hides the footer (section name, slide number, progress line) |
| `content` | `ReactNode` | Yes | The slide content |

### `Position`

`{ index: number; step: number }` — the navigation cursor broadcast between windows.

### Step semantics

`Reveal` (`src/deck/Reveal.tsx`) compares the current step against its `at` prop and fades content in once `step >= at`. Two consequences matter when authoring slides:

- `StepContext` defaults to `Infinity`, so thumbnails and print pages always show the fully revealed slide.
- Hidden content still occupies its space, so revealing an item never reflows the slide.

---

## 2. Composition model

`src/deck/compose.ts` plus `src/slides.tsx` split authoring into two layers, so each channel gets its own sequence without `isPrint`-style branches inside components.

### Channel

```ts
export type DeckChannel = "web" | "present" | "print";
export function channelOf(mode: DeckMode): DeckChannel; // presenter -> present
```

`presenter` deliberately shares the `present` sequence, so the two windows can never disagree about page numbers.

### Layer 1 — `SLIDE_CATALOG`

`src/slides.tsx` exports `SLIDE_CATALOG`, a typed record from `SlideId` to `SlideBlueprint`. It holds every atomic slide, including channel-specific ones:

- `harness-timeline` (interactive, 30 milestones with 29 reveal steps) and `harness-timeline-print` (static milestone overview)
- `agent-live` (interactive demo) and `agent-live-print` (static ReAct snapshot)

`SlideId` is `keyof typeof SLIDE_CATALOG`, so a typo in a sequence or patch fails at compile time.

### Layer 2 — `BASE_SEQUENCE` + `CHANNEL_PATCHES`

The shared backbone lists the 29 narrative slides in order. Each channel then applies declarative patches:

| Primitive | Signature | Effect |
| :--- | :--- | :--- |
| `omit` | `omit(id)` | Drop a slide from this channel |
| `replace` | `replace(id, nextIds)` | Swap one slide for one or more others (1→N) |
| `insertBefore` | `insertBefore(target, ids)` | Insert slides before a target |
| `insertAfter` | `insertAfter(target, ids)` | Insert slides after a target |
| `override` | `override(id, patch)` | Override fields (`steps`, `notes`, `bare`, …) for this channel only |

`composeSlides(catalog, baseSequence, patches)` applies the patches and returns concrete `SlideDef[]`; `getSlidesForMode(mode)` is what `src/main.tsx` calls.

### Current channel composition

| Channel | Patches | Slides |
| :--- | :--- | :--- |
| `present` (and `presenter`) | none | 29 |
| `web` | `omit("model-audience")` | 28 |
| `print` | `omit("model-audience")`, `replace("harness-timeline", ["harness-timeline-print"])`, `replace("agent-live", ["agent-live-print"])` | 28 |

Because page counts differ per channel, deep links use the stable id (`#/agent-live`) rather than a number.

---

## 3. Built-in layout components

Defined in `src/layouts/index.tsx`:

| Component | Props | Step (`Reveal`) behavior |
| :--- | :--- | :--- |
| `Title` | `kicker?: string`, `title: ReactNode`, `subtitle?: ReactNode` | No steps; cover and closing slides |
| `SectionTitle` | `number: number`, `title: ReactNode`, `intro?: ReactNode`, `eyebrow?: string` | No steps; `number` is zero-padded to two digits, `eyebrow` is a small English label |
| `Statement` | `children: ReactNode`, `note?: ReactNode` | No steps; one core sentence |
| `Points` | `kicker?: string`, `title: ReactNode`, `items: ReactNode[]`, `reveal?: boolean` (default `true`) | With `reveal`, item *n* appears at step *n*; set `steps` to `items.length` |
| `Compare` | `title?: ReactNode`, `left: { label, body }`, `right: { label, body }`, `reveal?: boolean` (default `true`) | With `reveal`, the right column appears at step `1`; `steps: 1` |
| `Flow` | `title?: ReactNode`, `steps: ReactNode[]`, `reveal?: boolean` (default `true`) | First node is visible immediately; node *n* and its arrow appear at step *n-1*, so set `steps` to `nodes.length - 1` |
| `Placeholder` | `title?: ReactNode`, `label: string`, `hint?: string` | No steps; stand-in for a photo, screenshot, or live demo |

When a slide mixes a stepped layout with a custom `<Reveal at={n}>`, set `steps` on its blueprint to the highest step used.

---

## 4. Talk structure

Seven sections, 45 planned minutes (`sections` in `src/slides.tsx`):

| Section `id` | Title | Minutes |
| :--- | :--- | :--- |
| `open` | 开场 | 3 |
| `model` | 模型与原理 | 10 |
| `harness` | 给模型套上缰绳（流程控制） | 7 |
| `agent` | 做一个 Agent | 6 |
| `choice` | 选产品与选模型 | 7 |
| `prompt` | 提示词与表现力 | 8 |
| `close` | 应对与自由交流 | 4 |

Section titles stay in Chinese because the audience reads them on screen.

Notable slides and their page numbers per channel:

| Slide id | `present` / `presenter` | `web` | `print` | Notes |
| :--- | :--- | :--- | :--- | :--- |
| `title` | 1 | 1 | 1 | `bare: true` |
| `model-audience` | 6 | — | — | Live audience-participation pause, omitted outside `present` |
| `harness-timeline` | 14 | 13 | — | Interactive timeline |
| `harness-timeline-print` | — | — | 13 | Static milestone overview |
| `agent-live` | 17 | 16 | — | Interactive agent demo |
| `agent-live-print` | — | — | 16 | Static ReAct snapshot |
| `thanks` | 28 | 27 | 27 | `bare: true` |
| `buy-cheaper` | 29 | 28 | 28 | Closing page |

Use `#/agent-live` (not `#/17`) when sharing a link, and remember that printed page numbers differ by one after the omitted `model-audience` slide.
