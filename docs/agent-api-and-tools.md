# Agent API and tools

The agent slide (`agent-live`) talks to one endpoint, `/api/agent`, and **one implementation** serves every environment:

| Entry point | File | Runs on |
| :--- | :--- | :--- |
| `server/agent-handler.ts` | the handler | — |
| Vite plugin `agent-proxy` | `vite.config.ts` | `npm run dev`, `npm run preview`, `npm run pdf*` |
| `api/agent.ts` | `config = { runtime: "edge" }` | Vercel |
| `functions/api/agent.ts` | `onRequest` | Cloudflare Pages |

The Vite plugin is a ~30-line `async` adapter that turns a Node request into a `Request` and calls `handleAgentRequest(request, env)`; it does not reimplement any validation. `AGENT_ENV_KEYS` in the handler is the single list of settings, and an exhaustiveness check makes a key the platform adapters fail to forward a build error. Local behaviour is therefore identical to production, including body caps, status codes, and the upstream payload — the only intentional difference is that the dev server never rate limits (`AGENT_RATE_LIMIT_PER_MIN: "0"`), so a rehearsal cannot be throttled.

Browser-side tools and prompts live in `src/agent/config.ts`, and the BYOK client lives in `src/agent/provider.ts`.

## 1. Environment variables

| Variable | Required | Default | Description |
| :--- | :--- | :--- | :--- |
| `OPENCODE_API_KEY` | Yes (to run the live demo) | — | Upstream bearer token; never sent to the browser |
| `OPENCODE_BASE_URL` | No | `https://opencode.ai/inference/go/openai/v1` | OpenAI-compatible base URL |
| `OPENCODE_MODEL` | No | `deepseek-v4.1-flash` | Model name forwarded upstream; a caller cannot override it |
| `AGENT_RATE_LIMIT_PER_MIN` | No | `20` | Per-client requests per minute; `0` disables this ceiling |
| `AGENT_GLOBAL_LIMIT_PER_MIN` | No | `60` | Whole-demo requests per minute; `0` disables this ceiling |
| `VITE_BASE` | No | `BASE_PATH` from `site.config.mjs` (`/ai-101-deck/`) | Override the mount path, e.g. a different sub-path |

`vite.config.ts` loads the environment with `loadEnv(mode, ".", "")`, so `.env.local` supplies every variable above to the dev and preview servers. It is read once at startup — restart after editing.

`OPENCODE_*` values are read on the server only — by the Vite adapter, and by the Serverless handlers via the platform environment. `CHROME_PATH` is not a `.env` variable: `scripts/export-pdf.mjs` runs under plain Node and needs it as a shell variable.

### Where the endpoint lives

The browser calls `` `${import.meta.env.BASE_URL}api/agent` `` (`assetUrl("/api/agent")` in `src/deck/mode.tsx`), which is `/ai-101-deck/api/agent` in a production build and `/api/agent` in dev. The Vite adapter strips the deployment prefix before matching, and the serverless functions are mounted at `/api/agent` by their platform; a parent-site rewrite that maps `/ai-101-deck/:path*` to this deployment forwards the request to `/api/agent` unchanged.

---

## 2. Request and response contract

### `GET /api/agent` — capability probe

Returns whether the host has a key, without revealing it:

```json
{ "configured": true, "model": "deepseek-v4.1-flash" }
```

When no key is configured the response is `{ "configured": false }` and `model` is omitted. The frontend calls this once on mount with a 4-second timeout.

### `POST /api/agent` — chat completion with tools

Request body:

| Field | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `messages` | `array` | Yes | Messages in OpenAI Chat Completions format |
| `tools` | `array` | No | Tool schemas; omitted entirely when the audience switches the tools off |
| `session` | `string` | No | Forwarded as the `x-opencode-session` header, defaults to `"ai-101-deck-demo"` |

The proxy forwards to `${OPENCODE_BASE_URL}/chat/completions` with:

- `Authorization: Bearer ${OPENCODE_API_KEY}`
- `Content-Type: application/json`
- `x-opencode-session: <session>`
- A body containing `model`, `messages`, `tools` (only when non-empty), and a `max_tokens` cap.
- An abort timeout (`AbortSignal.timeout`).

On success the upstream body is passed through verbatim with `Content-Type: application/json; charset=utf-8`; the upstream status code is preserved.

The endpoint is only used by the interactive slide. The print channel renders `agent-live-print` instead, which makes no request at all.

---

## 3. Limits, errors, and abuse control

Every environment enforces the same numbers (constants at the top of `server/agent-handler.ts`):

| Rule | Value | On violation |
| :--- | :--- | :--- |
| Request body | 120 000 bytes, counted on the wire (CJK text is 3 bytes/char) and aborted mid-stream | `413` |
| Messages per request | 24 | `400` |
| Upstream `max_tokens` | `2048`, fixed — never taken from the caller | — |
| Upstream response body | 1 000 000 bytes, aborted mid-stream | `502` |
| Upstream timeout (connect **and** body) | 45 s | `504` |
| Methods | `GET`, `POST` | `405` + `Allow: GET, POST` |
| Rate limit, per client | `AGENT_RATE_LIMIT_PER_MIN` (default 20) | `429` + `Retry-After` (computed) |
| Rate limit, whole demo | `AGENT_GLOBAL_LIMIT_PER_MIN` (default 60) | `429` + `Retry-After` (computed) |

### Client identity

The limiter honours, in order: `cf-connecting-ip`, `true-client-ip`, `x-real-ip`, `x-vercel-forwarded-for`, `x-forwarded-for` (leftmost hop only). A single-value header outranks a forwarded chain on purpose: the leftmost entry of `x-forwarded-for` is the client only when every hop in front rewrote it, whereas the platform's own header is written from the accepted connection.

The value is normalised, not trusted blindly: a port (`203.0.113.7:51322`), the brackets around an IPv6 literal (`[2001:db8::1]:443`), a zone index (`fe80::1%eth0`) and letter case are all folded into one stable key, so the same client cannot mint a fresh budget by arriving in a different form. Anything that is not an address — junk, or a value too long to be one — is skipped, and when no header yields an address every caller shares a single `"unknown"` bucket. Both fallbacks fail closed: tighter, never looser.

This ordering assumes the platform overwrites client-supplied values, which Vercel, Cloudflare and every mainstream proxy do. On a host that forwards the client's own copy the per-client ceiling is spoofable — put a platform-level rate limit in front instead (see [What is still per instance](#what-is-still-per-instance)).

**Verify it once after the first deploy**, because a parent-site rewrite can hide the header: open the deck from two different networks and compare `X-RateLimit-Remaining` on `POST /api/agent`. Two clients behind the same NAT may legitimately share a bucket; every visitor in the world sharing one is the symptom of a missing header, and the quota would then shrink to a single 20-request pool (the global ceiling still bounds the bill, but the fairness guard is gone).

### Response headers

Every response after admission advertises the quota, so a client can pace itself instead of walking into a wall, and an operator can confirm the ceiling is live without reading logs:

| Header | Meaning |
| :--- | :--- |
| `X-RateLimit-Limit` | The ceiling that actually binds this caller (the tighter of the two); omitted when both are off |
| `X-RateLimit-Remaining` | Requests left in the current minute under that ceiling |
| `X-RateLimit-Reset` | Seconds until headroom can grow again |
| `Retry-After` | On `429` only: seconds until the oldest hit leaves the window |

`Retry-After` is computed from the window, not fixed. A constant `60` is wrong in both directions: it makes the next client wait longer than needed, and it would keep saying `60` under a shorter window.

### Memory is bounded in O(excess), not O(capacity)

Tracked clients live in an insertion-ordered map that doubles as an LRU list. Past 10 000 entries the least-recently-seen clients are dropped until the map fits again — a bounded, constant-cost operation.

This replaced a full-map sweep that ran *after* the map had already exceeded its cap. With every bucket still live, that sweep deleted nothing, so the next request swept again: O(n) per request, O(n²) across a spray of addresses. Measured: 3 000 addresses cost 225 ms that way and 50 000 cost about 20 ms after the fix; the old version could not admit 20 000 addresses in two minutes. A "safety cap" that degrades quadratically under exactly the attack it exists for is worse than no cap.

The cost of bounded memory is honest and specific: eviction forgets a client's spent quota, so an attacker with a large address pool can reset their own per-client budget. That is why the **global** ceiling is the one that matters — it does not depend on per-client accounting at all.

### Why there are two ceilings

They defend against different things:

- **Per client** is fairness. Without it one audience member holding down the button starves everyone in the room.
- **Whole demo** is the bill. A per-client limit is trivially bypassed by anyone with a second address, so on its own it bounds nothing: 1 000 addresses × 20/min is still 20 000 paid requests a minute. The global ceiling is what makes the worst case computable.

The ceiling also decides the spend envelope, which is why it is worth doing the arithmetic:

```
requests/min × 60 × max_tokens(2048) = worst-case tokens/hour
60/min  →  7.4 M tokens/hour per instance
```

Set `AGENT_GLOBAL_LIMIT_PER_MIN` to something the budget can absorb for a full hour, not to the number a single rehearsal needs.

A request turned away by the global ceiling is **not** charged to that client's own budget — a busy demo must not put a well-behaved visitor in timeout.

### What is still per instance

The counter lives in module memory. On a platform running several instances the effective ceiling is `ceiling × instances`, and a cold start resets the window. That is a deliberate trade-off for a stateless public demo: a shared counter would put a network round-trip (and a new failure mode) in the hot path of a talk.

This is the one place where the implementation is not "best practice for a high-traffic API", and it is a decision rather than an oversight. A Redis/Upstash-backed limiter buys an exact global cap for a talk demo at the price of a dependency, a network hop on every request, and a new way for the stage to break when the store is slow. The interface is the seam: `handleAgentRequest(request, env, limiter)` accepts any `RateLimiter`, so a shared implementation is a one-line substitution with no call-site changes and its own tests.

The genuinely global layer belongs at the edge, and it is configuration rather than code:

- **Vercel** — a Firewall rate-limit rule on `/api/agent` (dashboard → Firewall).
- **Cloudflare** — a Rate Limiting rule on `/api/agent`.

Put that in front for a public deployment; the in-process ceilings then act as the inner guard that keeps a single misbehaving instance cheap.

### What the tests pin

`tests/rate-limiter.test.ts` drives the limiter with an injected clock, so no test sleeps: exact limit boundaries, sliding (not fixed-bucket) expiry, per-client isolation, the global ceiling, `Retry-After` derived from the window, custom window lengths, LRU eviction semantics, and a regression guard that admission cost stays linear under an address spray. `tests/agent-handler.test.ts` covers the HTTP surface: quota headers on success and on `429`, the countdown, that a `400` after admission still advertises the quota, and client identity — header precedence, chain order, port/bracket normalisation, and the shared `"unknown"` bucket. `tests/platform-entries.test.ts` invokes the Vercel and Cloudflare adapters the way their platforms invoke them, so a broken import specifier, a runtime change, or an environment key that stops being forwarded fails in CI instead of on deploy.

What a caller may influence: `messages`, `tools`, and a `session` label. The label is forwarded as `x-opencode-session` only when it matches `[A-Za-z0-9._:-]{1,64}`; anything else becomes `"ai-101-deck-demo"`, so a header cannot be forged.

What a caller may never influence: the model, the token budget, the upstream URL, the key.

Error bodies are always `{ "error": { "message": "…" } }`. Provider errors pass through verbatim (the UI shows them, e.g. an invalid key), but two cases are normalised so internals stay private:

- No server key (`OPENCODE_API_KEY` missing) → `503` telling the visitor to use the offline demo or their own key. The variable name goes to the server log, not to the browser: it is an operator's business, and a public page should not advertise its own configuration.
- Upstream unreachable or timed out → `502` / `504` with a generic message; the address and the cause go to the server log, not the response. The timeout covers the body read too, so a provider that sends headers and then stalls is a `504`, not a hung request.
- Upstream answered with something that is not JSON (a gateway HTML page) → `502` naming only the upstream status.
- Upstream body over 1 MB, or cut off mid-stream → `502`; the partial bytes are discarded rather than buffered.

---

## 4. Home state (`HomeState`)

Defined in `src/agent/config.ts`:

```ts
export type HomeState = {
  lightOn: boolean;
  curtainOpen: boolean;
  speakerOn: boolean;
  playing: boolean;
};

export const INITIAL_HOME: HomeState = {
  lightOn: true,
  curtainOpen: false,
  speakerOn: false,
  playing: false,
};
```

Before every round the client appends `homeBrief(home)` to `SYSTEM_PROMPT`, so the model always sees the current state in prose.

---

## 5. Tools

The five tools are declared in `TOOLS` (`src/agent/config.ts`) and converted to OpenAI `type: "function"` schemas by `TOOL_SCHEMAS`.

| Tool | Parameters | Effect in the demo |
| :--- | :--- | :--- |
| `set_light` | `on: boolean` (required) | Turns the living-room floor lamp on or off |
| `set_curtain` | `open: boolean` (required) | Opens or closes the curtains |
| `set_speaker` | `on: boolean` (required) | Turns the speaker on or off; turning it off also stops playback |
| `play_music` | none (`properties: {}`) | Plays `public/music/nobody-knows.mp3` and switches the speaker on if needed |

The audio element is created on the first gesture that asks for sound, not on mount: the track is 4.3 MB, and nothing about reading or clicking around the slide justifies downloading it. `preload` stays `none` until playback is requested, and the print / overview-grid surfaces never build an element at all.
| `pause_music` | none (`properties: {}`) | Pauses playback but leaves the speaker on |

Each declaration also carries UI metadata (`icon`, `summary`, `signature`, and a `description` that is what the model actually receives). Tool results are written back as sentences, which is what the trace shows under `OBSERVE`.

Built-in example prompts (`EXAMPLES`) are Chinese one-liners that exercise one, two, and three tools in a row.

---

## 6. Client runtime engines

`AgentDemo.tsx` tracks the runtime state in `EngineMode`; the status badge reflects it:

| State | When |
| :--- | :--- |
| `probing` | Initial state while `GET /api/agent` is in flight |
| `server` | The probe reported `configured: true` |
| `custom` | A previously verified BYOK config is in `localStorage` |
| `replay` | The user chose the offline demo, or the slide is rendered on the `thumb` surface (overview grid, presenter preview) |
| `setup` | No server key and no verified local key, so the setup form opens |

Behavior worth knowing:

- The ReAct loop runs at most `MAX_ROUNDS = 6` rounds; if the model never produces a final answer the trace ends with an error asking the user to retry.
- Reasoning text comes from `msg.reasoning_content` when the model provides it.
- Switching the tools toggle off sends no `tools` array at all, so the model can only reply in text.
- A failed request is reported in the trace; the demo does **not** silently fall back to the offline engine. The user switches engines explicitly.

### BYOK (bring your own key)

Used when the deployment has no server key. `src/agent/provider.ts` defines five presets:

| Preset | Base URL | Default model |
| :--- | :--- | :--- |
| DeepSeek (default) | `https://api.deepseek.com/v1` | `deepseek-chat` |
| OpenAI | `https://api.openai.com/v1` | `gpt-4o-mini` |
| Qwen | `https://dashscope.aliyuncs.com/compatible-mode/v1` | `qwen-plus` |
| Kimi (Moonshot) | `https://api.moonshot.cn/v1` | `kimi-k2-0711-preview` |
| Custom | — | — |

Validation before a key is accepted:

- `Provider URL` must start with `https://`; `/chat/completions` is appended unless already present. Plain `http://` is rejected at validation time on purpose — the deployed page's CSP allows `connect-src 'self' https:`, so an `http://` endpoint would be accepted by the form and then blocked by the browser.
- A probe request (`max_tokens: 8`, 15 s timeout) must return HTTP 200 **and** a non-empty `choices` array; otherwise the user sees a humanized error such as an invalid-key or CORS message.
- On success the config is stored under `ai-101-deck-agent-provider-v1` with `verified: true`, and the engine switches to `custom`.

BYOK calls go straight from the browser to the provider (`max_tokens: 2048`, 60 s timeout), so the provider must allow browser CORS.
