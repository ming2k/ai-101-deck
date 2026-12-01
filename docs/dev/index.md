# Contributor docs

Internal development documentation for `ai-101-deck` maintainers and contributors. Public documentation for speakers and users lives in the other `docs/` sections; see the [documentation index](../index.md).

## Pages

| Page | Purpose |
| :--- | :--- |
| [Environment setup](setup.md) | Preparing Node.js, npm, local Chrome, and `.env.local` |
| [Local development loop](local-dev.md) | Starting the dev/preview servers, type checking, debugging, HMR boundaries, and PDF verification |
| [Project layout](project-layout.md) | Source tree map, core module responsibilities, and file boundaries |

Architecture rationale lives in [the ADRs](../adr/README.md).

## Documentation boundary conventions

This repository follows a two-layer structure: the four Diátaxis quadrants plus the `docs/dev/` contributor area.

- `docs/tutorials/`, `docs/how-to/`, `docs/reference/`, and `docs/explanation/` are public docs and **must not** link to `docs/dev/` via relative links.
- `docs/dev/` is internal development documentation and may freely reference the public reference manuals and how-to guides.
- The one exception is the root index `docs/index.md`, which lists every section, including this one, so contributor docs stay discoverable.
- All in-repo references use relative paths, never machine-specific absolute paths.
