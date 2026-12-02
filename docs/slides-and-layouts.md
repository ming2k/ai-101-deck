# Slides and layouts

How a slide is defined, how channels compose sequences out of them, and how to add one.

## 1. Core data structures

Defined in `src/deck/types.ts`.

### `Section`

Describes an act of the talk and its time budget; the presenter console uses it for pacing:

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
| `bare` | `boolean` | No | When `true`, hides the footer (section name and page number) |
| `content` | `ReactNode` | Yes | The slide content |

### Footer chrome

A slide's footer is exactly the book convention: the section title as a running head on the left, `index / total` as a folio on the right. It is the only position indicator a slide has — there is no progress bar, and reintroducing one re-opens the decision recorded in [Design decisions](decisions.md) §6 (it duplicated the folio in coarser form and had to be printed, themed, and animated).

| Surface | Footer | Why |
| :--- | :--- | :--- |
| `live`, `print` | Shown | The slide *is* the document, so the folio is its page number |
| `thumb` — overview grid, presenter previews | Hidden (`SlideView.tsx`) | The surrounding button or presenter label already prints the page number |
| `print` + `handout` preset | Hidden (`styles.css`) | The handout page header already prints section and folio |

`bare: true` removes the footer for the cover and closing pages, where a running head would be noise.

### `Position`

`{ index: number; step: number }` — the navigation cursor broadcast between windows.

### Step semantics

`Reveal` (`src/deck/Reveal.tsx`) compares the current step against its `at` prop and fades content in once `step >= at`. Two consequences matter when authoring:

- `StepContext` defaults to `Infinity`, so thumbnails and print pages always show the fully revealed slide.
- Hidden content still occupies its space, so revealing an item never reflows the slide.
- Hidden steps are `aria-hidden`, so a screen reader never reads content that is not on screen yet.

## 2. Composition model

One catalog of slides, three independent slide sets, three HTML entries. `src/deck/compose.ts` keeps the mechanics; the content lives in `src/slides/`.

### Scenario

```ts
export type DeckChannel = "web" | "present" | "print";
export function channelOf(mode: DeckMode): DeckChannel; // presenter -> present
```

A scenario is chosen *before* the app boots, by which HTML entry loads (`src/entries/web.tsx`, `present.tsx`, `print.tsx`). `presenter` is a view role inside the talk entry and shares its sequence, so the two windows can never disagree about page numbers.

### Layer 1 — the catalogs

`SlideBlueprint` is "one slide without its id". Catalogs are plain typed records, layered so that every module a scenario imports is a module it actually needs:

| Module | Holds | Imported by |
| :--- | :--- | :--- |
| `src/slides/shared.tsx` | `sections` + `SHARED_CATALOG` (25 slides every scenario shows) | all three |
| `src/slides/live.tsx` | `LIVE_CATALOG` = shared + `harness-timeline`, `agent-live` | web, present |
| `src/slides/present.tsx` | `PRESENT_CATALOG` = live + `model-audience`, `open-floor` | present |
| `src/slides/web.tsx` | `WEB_CATALOG` = `LIVE_CATALOG` (no additions) | web |
| `src/slides/print.tsx` | `PRINT_CATALOG` = shared + `harness-timeline-print`, `agent-live-print` | print |

Component placement follows the same boundary: `AgentDemo` (live) and `AgentDemoPrint` (paper) are separate modules, as are `HarnessTimelineSlide` and `HarnessTimelinePrintSlide`, and `PRESENT`-only `ModelAudienceSlide`. That is what lets `vite.config.ts` pin scenario-only modules to scenario-only chunks — a shared file would drag both variants into every bundle.

Every sequence element is typed against its own catalog (`keyof typeof PRESENT_CATALOG`), so a typo or a page that belongs to another scenario fails at compile time.

### Layer 2 — one sequence per scenario

| Sequence | Scenario | Slides |
| :--- | :--- | :--- |
| `PRESENT_SEQUENCE` | in-room talk (`present`, `presenter` 1:1) | 30 |
| `WEB_SEQUENCE` | online reading / visitor walkthrough (`web`) | 28 |
| `PRINT_SEQUENCE` | printable set driving the PDF export (`print`) | 28 |

`composeSlides(catalog, sequence)` materializes `SlideDef[]`; each entry calls it once with its own pair. Every scenario is a full, independent run — nothing is derived from another scenario, so reordering or dropping a page for one scenario is an edit to one list.

Because page counts differ per scenario, deep links use the stable id (`#/agent-live`) rather than a number.

## 3. Built-in layout components

Defined in `src/layouts/index.tsx`:

| Component | Props | Step (`Reveal`) behavior |
| :--- | :--- | :--- |
| `Title` | `kicker?: string`, `title: ReactNode`, `subtitle?: ReactNode` | No steps; cover and closing slides |
| `SectionTitle` | `number: number`, `title: ReactNode`, `intro?: ReactNode`, `eyebrow?: string` | No steps; `number` is zero-padded to two digits |
| `Statement` | `children: ReactNode`, `note?: ReactNode` | No steps; one core sentence |
| `Points` | `kicker?: string`, `title: ReactNode`, `items: ReactNode[]`, `reveal?: boolean` (default `true`) | With `reveal`, item *n* appears at step *n*; set `steps` to `items.length` |
| `Compare` | `title?: ReactNode`, `left: { label, body }`, `right: { label, body }`, `reveal?: boolean` (default `true`) | With `reveal`, the right column appears at step `1`; `steps: 1` |
| `Flow` | `title?: ReactNode`, `steps: ReactNode[]`, `reveal?: boolean` (default `true`) | First node is visible immediately; node *n* and its arrow appear at step *n-1*, so set `steps` to `nodes.length - 1` |
| `Placeholder` | `title?: ReactNode`, `label: string`, `hint?: string` | No steps; stand-in for a photo, screenshot, or live demo |

When a slide mixes a stepped layout with a custom `<Reveal at={n}>`, set `steps` on its blueprint to the highest step used.

## 4. Adding a slide

1. **Write the content component.** Put act-specific slides in `src/sections/`, interactive demos in `src/agent/` or `src/prompt/`, and reusable layouts in `src/layouts/index.tsx`. Static assets go through `assetUrl()`. If only one scenario can run it, give it its own module (the `AgentDemoPrint` / `ModelAudienceSlide` pattern) so the other bundles never import it.
2. **Register the blueprint** in the catalog that matches its audience — `SHARED_CATALOG` (`src/slides/shared.tsx`) if more than one scenario shows it, otherwise in `live.tsx` / `present.tsx` / `print.tsx` — with a stable, kebab-case `id`, its `section`, the highest `steps` value, and optional `notes`.
3. **Place it in the scenario sequences.** Add the id to whichever of `PRESENT_SEQUENCE` / `WEB_SEQUENCE` / `PRINT_SEQUENCE` should show it, then run `npm run build` and confirm the chunk sizes: a page that belongs to one scenario must not appear in another scenario's entry chunks. There is no implicit fallback — an id that appears in no sequence never renders.
4. **If a scenario cannot run it interactively**, register a static counterpart (the pattern used by `harness-timeline-print` and `agent-live-print`) and list that id in place of the interactive one in that scenario, instead of branching on the surface inside the component.
5. **Check both surfaces.** The slide must read correctly on the `live` surface and inside the overview grid (`thumb`), where the agent demo does no network probing or audio.
6. **Baked assets are generated, not hand-written.** The sign-off page's QR codes live in `src/assets/qr-codes.ts`, which `npm run qr` (`scripts/generate-qr.mjs`) writes from the URLs in its `CODES` map; the shared block that draws them is `src/sections/QrSign.tsx`. Edit the script, re-run it, and commit both files — the deck never requests a QR service at runtime.

Deep-link ids are permanent: renaming an id breaks shared links and the cross-window sync handshake, so prefer adding a new id over renaming an existing one.
