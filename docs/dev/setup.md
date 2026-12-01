# Environment setup

Preparing a local environment for development, presenting, and PDF export.

## Prerequisites

| Dependency | Notes |
| :--- | :--- |
| Node.js and npm | The current LTS release is recommended (must support ES2022 and ESM `type: "module"`) |
| A modern desktop browser | Used for the audience and presenter windows (must support `BroadcastChannel` and the Fullscreen API) |
| Local Chrome / Chromium (optional) | Only needed for `npm run pdf`; `playwright-core` reuses the browser already installed on the system instead of downloading one |
| OpenCode API key (optional) | Only needed for the live agent demo (`agent-live`); without it every other slide works fully offline |

## 1. Install dependencies

From the repository root:

```bash
npm install
```

All fonts (`@fontsource-variable/noto-serif-sc`, `@fontsource-variable/noto-sans-sc`,
`@fontsource-variable/source-serif-4`, `@fontsource-variable/inter`) are installed as npm
dependencies and bundled into the static build output, so Google Fonts is never accessed.

## 2. Configure the live agent demo (optional)

The agent slide (`agent-live`, page 17 in the stage channel) forwards model requests through the Vite server-side middleware `/api/agent`. Environment variables are read from `.env.local` in the repository root (already ignored by `.gitignore`, so they never enter version control and are never exposed to the browser).

Create `.env.local` in the repository root:

```bash
OPENCODE_API_KEY=your_api_key_here
OPENCODE_BASE_URL=https://opencode.ai/inference/go/openai/v1
OPENCODE_MODEL=deepseek-v4.1-flash
```

- `OPENCODE_API_KEY`: required (when enabling the live agent demo).
- `OPENCODE_BASE_URL`: optional, defaults to `https://opencode.ai/inference/go/openai/v1`.
- `OPENCODE_MODEL`: optional, defaults to `deepseek-v4.1-flash`.

`AGENT_RATE_LIMIT_PER_MIN` (default `20`) is read only by the Serverless handler, so it has no effect on `npm run dev` or `npm run preview`; local runs are never rate limited.

For the full proxy contract and error codes, see [Agent proxy and tools reference](../reference/agent-api-and-tools.md).

## 3. Verify Chrome availability (optional)

If you want to run `npm run pdf`, confirm that one of `google-chrome`, `google-chrome-stable`,
`chromium`, or `chromium-browser` exists on the system `PATH`:

```bash
which google-chrome google-chrome-stable chromium chromium-browser
```

If Chrome is installed in a non-standard location, pass `CHROME_PATH` explicitly when running the export command; see
[Exporting the PDF deck](../how-to/export-pdf.md).

## Next steps

Once the environment is ready, continue with [Local development loop](local-dev.md) to start day-to-day development and verification.
