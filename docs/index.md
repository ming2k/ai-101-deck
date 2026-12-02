# ai-101-deck framework documentation

`ai-101-deck` renders one talk through three scenarios, each shipped as its own HTML entry and bundle. These pages document the framework that makes that work — the canvas, the composition model, the controls, the agent proxy, and the accessibility contract. They do not repeat the talk content, and they do not cover setup or task recipes; the [README](../README.md) is the shortest path to a running deck.

## Pages

| Page | What it documents |
| :--- | :--- |
| [Architecture](architecture.md) | Fixed canvas, shells, scenarios, render surfaces, sync bus, asset resolution, agent tiers, PDF export, accessibility, source tree |
| [Slides and layouts](slides-and-layouts.md) | `SlideDef` / `Section` types, step semantics, catalog and per-scenario sequences, the seven layout components, adding a slide |
| [Controls and URLs](controls-and-urls.md) | Entries and their URL contract, keyboard tables, key filtering, touch gestures, hash routing, cross-window sync, persisted browser state |
| [Agent API and tools](agent-api-and-tools.md) | `/api/agent` contract, implementation differences, home state, the five tools, runtime engines, BYOK validation |
| [Design decisions](decisions.md) | Why the canvas, composition model, agent tiers, and PDF presets are the way they are |

## Reading order

- New to the codebase: [Architecture](architecture.md), then [Slides and layouts](slides-and-layouts.md).
- Changing playback behaviour: [Controls and URLs](controls-and-urls.md).
- Touching the demo or the proxy: [Agent API and tools](agent-api-and-tools.md).
- Asking "why is it built this way": [Design decisions](decisions.md).

## Conventions

- Code paths, identifiers, and URL parameters are written as `code`. Chinese strings appear only where they are literal product copy shown on screen or returned by the API.
- Links are relative and repository-internal; nothing here points at machine-specific paths.
