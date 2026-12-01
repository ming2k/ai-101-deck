# ADR-0003: Three-tier execution strategy for the live agent demo

- **Status**: Accepted
- **Date**: 2026-12-01

## Context

The agent slide (`agent-live`, page 17 in the stage channel) has to demo a real model calling tools (a ReAct loop) live, but different deployment environments pull in opposite directions:

- For local talks or a self-hosted backend, the API key should be hidden behind a server-side proxy.
- On a purely static deployment (no backend, or no key configured), it must not 404 or error out, and it should not silently hide the real capability.
- In a venue with no network, or with an audience member who has no key, the ReAct loop and the "unplug the tools" contrast experiment must still be fully demoable.

## Decision

Establish a three-tier execution strategy (`src/agent/provider.ts`, `src/agent/replay.ts`, `server/agent-handler.ts`):

1. **Server proxy first**: on mount the page calls `GET /api/agent` to probe the server (which returns only `{ configured, model? }`). When configured, requests go to same-origin `POST /api/agent` — the local Vite middleware, Vercel `api/agent.ts`, and Cloudflare Pages `functions/api/agent.ts` share the same rate limiting and validation logic.
2. **Automatic onboarding without a key, plus BYOK connectivity validation (DeepSeek by default)**: when no server key is detected, an onboarding form appears pre-filled with DeepSeek (`https://api.deepseek.com/v1` + `deepseek-chat`), with switching to OpenAI / Qwen / Kimi or any custom OpenAI-compatible `Provider URL + Key + Model`. The config is only saved to browser `localStorage` and allowed through after clicking "检测并启用" and passing a real probe request (`max_tokens: 8`).
3. **Offline replay fallback**: the local deterministic ReAct planner (`replay.ts`) is always one click away and drives the living-room devices, the audio, and the tool-unplugging contrast experiment.

## Consequences

- **Positive**: covers key security (the server never leaks it), public-deployment abuse protection (Serverless rate limiting plus zero-cost BYOK), and on-site reliability (a one-second fallback when the network dies).
- **Cost**: BYOK mode requires the target model endpoint to allow browser CORS (DeepSeek / OpenAI / Alibaba Bailian / Moonshot all do).
