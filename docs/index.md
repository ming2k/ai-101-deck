# ai-101-deck framework documentation

`ai-101-deck` renders one talk through three scenarios, each shipped as its own HTML entry and bundle. These pages document the framework that makes that work — the canvas, the composition model, the controls, the agent proxy, and the accessibility contract. They do not repeat the talk content, and they do not cover setup or task recipes; the [README](../README.md) is the shortest path to a running deck.

## Pages

| Page | What it documents |
| :--- | :--- |
| [Architecture](architecture.md) | Fixed canvas, shells, scenarios, render surfaces, sync bus, asset resolution, agent tiers, PDF export, accessibility, source tree |
| [Slides and layouts](slides-and-layouts.md) | `SlideDef` / `Section` types, step semantics, catalog and per-scenario sequences, the seven layout components, adding a slide |
| [Controls and URLs](controls-and-urls.md) | Entries and their URL contract, keyboard tables, key filtering, touch gestures, hash routing, cross-window sync, persisted browser state |
| [Agent API and tools](agent-api-and-tools.md) | `/api/agent` contract, one implementation for all hosts, limits and abuse control, home state, the five tools, runtime engines, BYOK validation |
| [Design decisions](decisions.md) | Why the canvas, composition model, agent tiers, and PDF presets are the way they are |

## Reading order

- New to the codebase: [Architecture](architecture.md), then [Slides and layouts](slides-and-layouts.md).
- Changing playback behaviour: [Controls and URLs](controls-and-urls.md).
- Touching the demo or the proxy: [Agent API and tools](agent-api-and-tools.md).
- Asking "why is it built this way": [Design decisions](decisions.md).

## Conventions

- Code paths, identifiers, and URL parameters are written as `code`. Chinese strings appear only where they are literal product copy shown on screen or returned by the API.
- Links are relative and repository-internal; nothing here points at machine-specific paths.
- Claims about behaviour are covered by `tests/`: `agent-handler` (proxy contract), `rate-limiter` (sliding windows, ceilings, memory safety), `agent-env` (settings forwarded to every adapter), `dev-server` (real Vite server, base prefix, SPA fallback), `deck-logic` (composition, routing, offline planner), `harness-data` (timeline derivation), `provider` (BYOK validation), `deploy-config` (`vercel.json`, CSP, Node pinning), `site-config` (published URL vs baked QR codes). `npm run smoke` adds the browser-level pass.
- `npm run lint` is `biome check --error-on-warnings`: lint and formatting in one tool, with type-aware floating-promise rules. Warnings are errors, so nothing accumulates quietly. A pre-commit hook (`biome check --staged`, installed by `npm install`) applies the same gate to what you are about to commit; CI applies it to everything.
- Scope, stated plainly: JS/TS/MJS, JSON and HTML are formatted and linted; CSS is linted but not formatted, and Markdown is neither. Both exclusions are deliberate and annotated in `biome.jsonc` — Biome's CSS formatter reflows the token table's aligned comments, and its Markdown formatter re-pads tables, at ~2900 changed lines for no behavioural gain. YAML has no Biome support; an invalid workflow file fails in CI when GitHub parses it.
