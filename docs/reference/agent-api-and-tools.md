# Agent proxy and tools reference

The agent demo (`agent-live`) talks to one endpoint, `/api/agent`, which has two interchangeable implementations:

| Implementation | File | Runs on |
| :--- | :--- | :--- |
| Vite middleware `agent-proxy` | `vite.config.ts` | `npm run dev`, `npm run preview` |
| Platform-agnostic Web Fetch handler | `server/agent-handler.ts`, wired by `api/agent.ts` (Vercel, edge runtime) and `functions/api/agent.ts` (Cloudflare Pages) | Public deployments |

The two implementations share the request/response shape but differ in limits and status codes; see [§3](#3-implementation-differences). The browser-side tools and prompt live in `src/agent/config.ts`, and the BYOK client lives in `src/agent/provider.ts`.

## 1. Environment variables

| Variable | Required | Default | Read by | Description |
| :--- | :--- | :--- | :--- | :--- |
| `OPENCODE_API_KEY` | Yes (to run the live demo) | — | Both | Upstream bearer token; never sent to the browser |
| `OPENCODE_BASE_URL` | No | `https://opencode.ai/inference/go/openai/v1` | Both | OpenAI-compatible base URL |
| `OPENCODE_MODEL` | No | `deepseek-v4.1-flash` | Both | Model name forwarded upstream |
| `AGENT_RATE_LIMIT_PER_MIN` | No | `20` | Serverless handler only | Per-IP requests per minute; `0` disables limiting |
| `VITE_BASE` | No | `/` | Build | Sub-path deployment, e.g. `/ai-101-deck/` |
| `VITE_DEFAULT_MODE` | No | `web` | Build | `present` makes clean stage mode the default entry |

`vite.config.ts` loads the environment with `loadEnv(mode, ".", "")`, so `.env.local` supplies every variable above to the dev and preview servers.

`.env.example` also lists `VITE_AGENT_LIVE`. No current code path reads it: the demo always probes the server first (see [§6](#6-client-runtime-engines)).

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

## 3. Implementation differences

| Behavior | Vite middleware (`vite.config.ts`) | Serverless handler (`server/agent-handler.ts`) |
| :--- | :--- | :--- |
| Missing `OPENCODE_API_KEY` | `500` | `503` |
| Request body cap | `400_000` characters → `413` | `120_000` characters → `413` |
| Message count cap | none | `24` messages → `400` |
| Rate limiting | none | `AGENT_RATE_LIMIT_PER_MIN` per IP (default 20/min) → `429` |
| Invalid JSON body | `502` (parse error is caught by the generic handler) | `400` |
| Empty / missing `messages` | forwarded upstream | `400` |
| Methods other than `GET` / `POST` | `405` | `405` |
| Upstream `max_tokens` | `4096` | `2048` |
| Upstream timeout | `90_000` ms | `45_000` ms |
| `User-Agent` | `ai-101-deck-demo/1.0` | `ai-101-deck-demo/2.0` |
| Connection failure / timeout | `502` | `502` |

The serverless handler identifies the caller from `cf-connecting-ip`, then `x-forwarded-for`, then `unknown`, and keeps a sliding one-minute window per IP in memory.

All error bodies use `{ "error": { "message": "..." } }`. The client surfaces `error.message` directly, which is why the demo shows Chinese messages such as `连不上模型：…` in the trace.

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

Before every round the client appends `homeBrief(home)` to `SYSTEM_PROMPT`, so the model always sees the current state in Chinese prose (`当前家居状态：灯开着；窗帘已拉上；…`).

---

## 5. Tools

The five tools are declared in `TOOLS` (`src/agent/config.ts`) and converted to OpenAI `type: "function"` schemas by `TOOL_SCHEMAS`.

| Tool | Title | Parameters | Effect in the demo |
| :--- | :--- | :--- | :--- |
| `set_light` | 开关灯 | `on: boolean` (required) | Turns the living-room floor lamp on or off |
| `set_curtain` | 开合窗帘 | `open: boolean` (required) | Opens or closes the curtains |
| `set_speaker` | 开关音箱 | `on: boolean` (required) | Turns the speaker on or off; turning it off also stops playback |
| `play_music` | 播放音乐 | none (`properties: {}`) | Plays `public/music/nobody-knows.mp3` and switches the speaker on if needed |
| `pause_music` | 暂停音乐 | none (`properties: {}`) | Pauses playback but leaves the speaker on |

Each declaration also carries UI metadata: `icon`, `summary`, `signature` (for example `on: boolean` or `无参数`), and a Chinese `description` that is what the model actually receives.

Tool results are written back as Chinese sentences (for example `窗帘已拉开，窗外的光透进来了。`), which is what the trace shows under `OBSERVE`.

Built-in example prompts (`EXAMPLES`):

```text
把窗帘拉开，放一首 Nobody Knows
关灯，只留音箱放音乐
我要睡了：关灯、拉上窗帘、关音箱
现在放的是什么？先暂停一下
```

---

## 6. Client runtime engines

`AgentDemo.tsx` tracks the runtime state in `EngineMode`; the status badge in the panel reflects it:

| State | Badge | When |
| :--- | :--- | :--- |
| `probing` | 检测环境中… | Initial state while `GET /api/agent` is in flight |
| `server` | 服务端 · `<model>` | The probe reported `configured: true` |
| `custom` | `<model>` | A previously verified BYOK config is in `localStorage` |
| `replay` | 离线演示 | The user chose "先用离线演示体验", or the slide is rendered on the `thumb` surface (overview grid, presenter preview) |
| `setup` | 请配置 Key | No server key and no verified local key, so the setup form opens |

Behavior details worth knowing:

- The ReAct loop runs at most `MAX_ROUNDS = 6` rounds; if the model never produces a final answer the trace ends with an error asking the user to press 重来.
- Reasoning text comes from `msg.reasoning_content` when the model provides it, otherwise a generic prompt is shown.
- Switching the tools toggle off sends no `tools` array at all, so the model can only reply in text.
- A failed request is reported in the trace; the demo does **not** silently fall back to the offline engine. The user switches engines explicitly.

### BYOK (bring your own key)

Used when the deployment has no server key. `src/agent/provider.ts` defines five presets:

| Preset | Base URL | Default model |
| :--- | :--- | :--- |
| DeepSeek (default) | `https://api.deepseek.com/v1` | `deepseek-chat` |
| OpenAI | `https://api.openai.com/v1` | `gpt-4o-mini` |
| 通义千问 (Qwen) | `https://dashscope.aliyuncs.com/compatible-mode/v1` | `qwen-plus` |
| Kimi (Moonshot) | `https://api.moonshot.cn/v1` | `kimi-k2-0711-preview` |
| 自定义兼容接口 (Custom) | — | — |

Validation before a key is accepted:

- `Provider URL` must start with `http://` or `https://`; `/chat/completions` is appended unless already present.
- A probe request (`max_tokens: 8`, 15 s timeout) must return HTTP 200 **and** a non-empty `choices` array; otherwise the user sees a humanized error such as `API Key 无效或未授权（HTTP 401）` or the CORS warning.
- On success the config is stored under `ai-101-deck-agent-provider-v1` with `verified: true`, and the engine switches to `custom`.

BYOK calls go straight from the browser to the provider (`max_tokens: 2048`, 60 s timeout), so the provider must allow browser CORS.
