# Running the live agent demo

The `agent-live` slide is a living-room agent demo. It is page 17 in the stage channel (`?present` / `?presenter`) and page 16 when reading online, so link to it as `#/agent-live`. From a single sentence the model decides which tools to call — light, curtains, speaker, music — and the `REASON → ACT → OBSERVE` trace streams in beside the room.

The demo has three ways to run, and only the first needs configuration:

| Engine | Badge | Needs a key | What happens |
| :--- | :--- | :--- | :--- |
| Server proxy | 服务端 · `<model>` | `OPENCODE_API_KEY` in `.env.local` (or on the hosting platform) | `POST /api/agent` forwards to the upstream model |
| BYOK | `<model>` | Your own key, entered in the panel | The browser calls the provider directly |
| Offline replay | 离线演示 | No | A local deterministic planner (`src/agent/replay.ts`) produces the same kind of trace |

Before an engine is picked the badge shows 检测环境中… while `GET /api/agent` is in flight, and 请配置 Key when nothing usable is available. On a public static deployment with no backend, the slide opens the BYOK setup form, and "先用离线演示体验" is always one click away.

## 1. Configure `.env.local`

Create `.env.local` in the repository root (already git-ignored):

```bash
OPENCODE_API_KEY=your_api_key_here
OPENCODE_BASE_URL=https://opencode.ai/inference/go/openai/v1
OPENCODE_MODEL=deepseek-v4.1-flash
```

- `OPENCODE_API_KEY` is read only by the server and never reaches the browser.
- `OPENCODE_BASE_URL` and `OPENCODE_MODEL` are optional; the defaults above apply when omitted.

See [Agent proxy and tools reference](../reference/agent-api-and-tools.md) for every variable, including `AGENT_RATE_LIMIT_PER_MIN` used by the Serverless handler.

## 2. Start or restart the server

`.env.local` is read once at startup, so restart after editing:

```bash
npm run dev
# or, for the actual talk:
npm run build && npm run preview
```

Verify the key is visible to the server:

```bash
curl -sS http://localhost:5173/api/agent
# {"configured":true,"model":"deepseek-v4.1-flash"} or {"configured":false}
```

## 3. Run the demo

1. Open `/#/agent-live` (or `#/17` in the stage channel).
2. Browser autoplay rules require one gesture first. The page listens for the first `pointerdown` or `keydown` and silently unlocks audio, so `play_music` can play `public/music/nobody-knows.mp3` (Ludovico Einaudi, "Nobody Knows").
3. Click an example prompt or type your own:
   - 把窗帘拉开，放一首 Nobody Knows
   - 关灯，只留音箱放音乐
   - 我要睡了：关灯、拉上窗帘、关音箱
   - 现在放的是什么？先暂停一下
4. Watch the model run several rounds of tool calls, each shown as `REASON · 想` → `ACT · 做` → `OBSERVE · 看`, while the room on the left updates.

Kinds of behavior to point at:

- Multi-tool rounds: one sentence may trigger several tools in a single round.
- State awareness: the current home state is appended to the system prompt every round, so the model does not re-issue a tool for something already done.
- Round cap: the loop stops after `6` rounds; if the model still has not answered, the trace ends with a hint to press 重来.

## 4. Contrast experiment: unplug the tools

The panel's toggle reads 工具 已接上 / 已拔掉:

1. Switch it to 已拔掉. No `tools` array is sent at all.
2. Send the same prompt, for example 把窗帘拉开，放一首 Nobody Knows.
3. The model can only reply in text — nothing in the room changes. Switch the tools back on and the same sentence now *does* something.

This is the point of the slide: a prompt-only model talks, an agent with tools acts.

## 5. BYOK: your own key, no backend

1. Click the status badge in the top-right to open the setup form (it opens automatically when no server key exists).
2. Pick a preset — DeepSeek is the default — or choose 自定义兼容接口 and fill in `Provider URL`, `Model`, and `API Key`.
3. Press 检测并启用. A real `max_tokens: 8` probe against the provider must return HTTP 200 with a non-empty `choices` array.
4. On success the config is stored in `localStorage` under `ai-101-deck-agent-provider-v1` and the engine switches to your model. Keys never leave the browser.
5. Use 清除本地 Key to forget it, or 切回服务端模型 to return to the server proxy when one is available.

A probe failure usually means one of: wrong key (`HTTP 401`), no balance (`HTTP 402`), wrong model name (`HTTP 404`), rate limiting (`HTTP 429`), or the provider not allowing browser CORS.

## 6. Troubleshooting

| Symptom | Likely cause and fix |
| :--- | :--- |
| Badge shows 请配置 Key and the setup form opens | No server key was detected; either add `OPENCODE_API_KEY` and restart, or verify a BYOK key |
| Trace shows `缺少 OPENCODE_API_KEY：请在 .env.local 里配置` | Dev/preview server has no key; add it and restart `npm run dev` / `npm run preview` |
| Trace shows `服务未配置 OPENCODE_API_KEY` | Same problem on a Serverless deployment: the platform environment variable is missing |
| Trace shows `连不上模型：…` | The upstream is unreachable or timed out (90 s locally, 45 s on Serverless) |
| Trace shows `演示请求过于频繁，请稍后再试` | Serverless per-IP limit reached; raise `AGENT_RATE_LIMIT_PER_MIN` or wait a minute |
| Trace shows `请求体过大` / `单次会话消息数已达上限，请点击「重来」` | Serverless caps: 120 kB body, 24 messages |
| Speaker shows as playing but nothing is audible | The machine is muted, or no click/keypress happened in this tab yet; the browser blocked autoplay |
| Room state looks stale or the model repeats itself | Press 重来 to reset the home state, the log, and the session id |

## 7. Printing and thumbnails

Two things make the demo safe outside the stage:

- **Overview grid and presenter previews** render it on the `thumb` surface: no audio is created, no network probe runs, and the input is disabled.
- **The print channel** does not render `AgentDemo` at all. `CHANNEL_PATCHES` replaces `agent-live` with `agent-live-print`, a dedicated static slide built from `PRINT_SNAPSHOT_HOME` and `PRINT_SNAPSHOT_LOG` (`src/agent/replay.ts`), so a handout always shows a complete ReAct conversation.
