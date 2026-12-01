# ai-101-deck documentation

`ai-101-deck` is the interactive deck for *AI，其实很简单*, a 45-minute introductory AI talk. It is built with React, TypeScript, Motion, and Vite, and ships a presenter console, a live agent demo, a print view, and PDF export from a single source of slides. For the project overview and the shortest startup path, start with the [README](../README.md). Chinese readers: [README-zh](../README-zh.md).

## Documentation map

The docs follow the Diátaxis structure, plus an internal contributor area:

| Section | Purpose |
| :--- | :--- |
| [Tutorials](tutorials/01-getting-started.md) | End-to-end first run: install, navigate, presenter view, agent demo |
| [How-to guides](how-to/index.md) | Task recipes: rehearse and deliver, run the live demo, export PDF |
| [Reference](reference/index.md) | Modes, shortcuts, gestures, URL and sync contracts, proxy API, tool and slide schemas |
| [Explanation](explanation/index.md) | Why the canvas, channel composition, sync protocol, render surfaces, and proxy boundary work the way they do |
| [ADRs](adr/README.md) | Architecture decision records: canvas and shells, slide catalog and channels, agent tiers, PDF presets |
| [Contributor docs](dev/index.md) | Environment setup, the local development loop, and the source tree |

## Find what you need

- **First run**: [Getting started tutorial](tutorials/01-getting-started.md).
- **Rehearse, go on stage, or use a phone**: [Rehearsing and delivering the talk](how-to/present-and-rehearse.md).
- **Demo the living-room agent (`#/agent-live`)**: [Running the live agent demo](how-to/live-agent-demo.md).
- **Produce handouts**: [Exporting the PDF deck](how-to/export-pdf.md).
- **Look up a key, gesture, or URL**: [Controls, shortcuts, and URL reference](reference/controls-and-urls.md).
- **Look up `/api/agent`, environment variables, or the 5 home tools**: [Agent proxy and tools reference](reference/agent-api-and-tools.md).
- **Look up `SlideDef` or a layout component**: [Layouts and slide schema reference](reference/layouts-and-slide-schema.md).
- **Understand the design**: [Architecture](explanation/architecture.md), and the [decision records](adr/README.md) behind it.
- **Set up a dev environment**: [Environment setup](dev/setup.md).
- **Day-to-day dev loop, debugging, HMR boundaries**: [Local development loop](dev/local-dev.md).
- **Source tree and module boundaries**: [Project layout](dev/project-layout.md).
