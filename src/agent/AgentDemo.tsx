import { type PointerEvent, useCallback, useEffect, useRef, useState } from "react";
import { assetUrl, useRenderSurface } from "../deck/mode";
import { EXAMPLES, type HomeState, homeBrief, INITIAL_HOME, SYSTEM_PROMPT, TOOL_SCHEMAS, TOOLS } from "./config";
import { HomeScene, LogLine } from "./HomeScene";
import {
  type CustomProviderConfig,
  callCustomProvider,
  clearProviderConfig,
  defaultProviderConfig,
  loadProviderConfig,
  PROVIDER_PRESETS,
  type ProviderPresetId,
  probeServerAgent,
  saveProviderConfig,
  verifyProviderConfig,
} from "./provider";
import { planReplay, type ReplayLogEntry } from "./replay";

/* ── The agent loop ─────────────────────────────────────────
   1. send prompt + history + tools to server proxy / BYOK provider / replay
   2. if it asks for tools: run them here, send results back, repeat
   3. if it answers in words: done                                  */

type ChatMsg = {
  role: "system" | "user" | "assistant" | "tool";
  content: string | null;
  tool_calls?: { id: string; type: "function"; function: { name: string; arguments: string } }[];
  tool_call_id?: string;
  reasoning_content?: string;
};

type LogEntry = ReplayLogEntry;
type EngineMode = "probing" | "server" | "custom" | "setup" | "replay";

const MAX_ROUNDS = 6;
const newSession = () => `ai-101-deck-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const MUSIC = assetUrl("/music/nobody-knows.mp3");

function argSummary(name: string, args: Record<string, unknown>) {
  switch (name) {
    case "set_light":
      return args.on ? "on: true · 开灯" : "on: false · 关灯";
    case "set_curtain":
      return args.open ? "open: true · 拉开" : "open: false · 拉上";
    case "set_speaker":
      return args.on ? "on: true · 打开" : "on: false · 关闭";
    case "play_music":
      return "播放《Nobody Knows》";
    case "pause_music":
      return "暂停播放";
    default:
      return JSON.stringify(args);
  }
}

/* ── Dedicated static print slide for the print channel ───── */

/* ── Live / BYOK / Replay interactive agent demo ──────────── */

export function AgentDemo() {
  const surface = useRenderSurface();
  const isStatic = surface !== "live";

  const [serverReady, setServerReady] = useState(false);
  const [serverModel, setServerModel] = useState<string | undefined>(undefined);
  const [engine, setEngine] = useState<EngineMode>(() => {
    if (isStatic) return "replay";
    const saved = loadProviderConfig();
    return saved.verified ? "custom" : "probing";
  });

  // BYOK provider config (DeepSeek preset by default)
  const [provider, setProvider] = useState<CustomProviderConfig>(() => loadProviderConfig());
  const [draft, setDraft] = useState<CustomProviderConfig>(() => loadProviderConfig());
  const [showKey, setShowKey] = useState(false);
  const [configOpen, setConfigOpen] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [verifyFeedback, setVerifyFeedback] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  const [home, setHome] = useState<HomeState>(INITIAL_HOME);
  const homeRef = useRef<HomeState>(INITIAL_HOME);
  const [log, setLog] = useState<LogEntry[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [toolsOn, setToolsOn] = useState(true);
  const history = useRef<ChatMsg[]>([]);
  const session = useRef(newSession());
  const logEnd = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioUnlocked = useRef(false);

  // Probe server `/api/agent` availability once on live mount.
  useEffect(() => {
    if (isStatic) return;
    let alive = true;
    void probeServerAgent().then((res) => {
      if (!alive) return;
      setServerReady(res.configured);
      setServerModel(res.model);
      if (res.configured) {
        setEngine((cur) => (cur === "probing" || cur === "setup" ? "server" : cur));
      } else {
        const saved = loadProviderConfig();
        setEngine((cur) => (cur === "probing" ? (saved.verified ? "custom" : "setup") : cur));
      }
    });
    return () => {
      alive = false;
    };
  }, [isStatic]);

  /**
   * The music element is built on first use, never on mount.
   *
   * It is a 4.3 MB track: creating it eagerly made every visitor who so much as scrolled past
   * this slide pay for it, and the old "unlock on the first click anywhere on the page" meant a
   * single stray tap started the download too. `preload="none"` plus a lazily assigned `src`
   * means the bytes are fetched only by someone who actually asks the demo to play music.
   * Only refs are touched, so the callback is stable and the effect below never re-runs.
   */
  const musicElement = useCallback(() => {
    let audio = audioRef.current;
    if (!audio) {
      audio = new Audio(MUSIC);
      audio.loop = true;
      audio.preload = "none";
      audio.volume = 0.55;
      audioRef.current = audio;
    }
    return audio;
  }, []);

  /**
   * Unlock playback inside a real gesture.
   *
   * Safari only lets an element play unmuted if it was started while the user was interacting,
   * and `runTool` plays the track several async round-trips after the send. So the element is
   * warmed with a muted, immediately paused play on submit — the same element, hence the same
   * permission, for the real playback later. Browsers that block it anyway get the visible
   * "再点一次" message from `play_music`, so nothing is silently broken.
   */
  const unlockAudio = useCallback(() => {
    if (audioUnlocked.current) return;
    const audio = musicElement();
    audioUnlocked.current = true;
    audio.muted = true;
    void audio
      .play()
      .then(() => {
        audio.pause();
        audio.currentTime = 0;
        audio.muted = false;
      })
      .catch(() => {
        audio.muted = false;
        audioUnlocked.current = false;
      });
  }, [musicElement]);

  useEffect(() => {
    if (isStatic) return;
    return () => {
      const audio = audioRef.current;
      if (!audio) return;
      audio.pause();
      audioRef.current = null;
      audioUnlocked.current = false;
    };
  }, [isStatic]);

  // `log` and `busy` are the trigger, not an input: the intent is "when the trace grows or the
  // demo starts working, follow it". The body deliberately reads neither.
  // biome-ignore lint/correctness/useExhaustiveDependencies: log/busy trigger the scroll
  useEffect(() => {
    if (!isStatic) {
      logEnd.current?.scrollIntoView({ block: "end", behavior: "smooth" });
    }
  }, [log, busy, isStatic]);

  const push = (e: LogEntry) => setLog((l) => [...l, e]);

  function setHomeNow(fn: (h: HomeState) => HomeState) {
    const next = fn(homeRef.current);
    homeRef.current = next;
    setHome(next);
  }

  function pickPreset(id: ProviderPresetId) {
    const preset = PROVIDER_PRESETS.find((p) => p.id === id);
    if (!preset) return;
    setVerifyFeedback(null);
    setDraft((prev) => ({
      ...prev,
      presetId: id,
      baseUrl: id === "custom" ? prev.baseUrl : preset.baseUrl,
      model: id === "custom" ? prev.model : preset.model,
      verified: false,
    }));
  }

  async function handleVerifyAndActivate() {
    setVerifying(true);
    setVerifyFeedback(null);
    const candidate: CustomProviderConfig = {
      ...draft,
      baseUrl: draft.baseUrl.trim(),
      apiKey: draft.apiKey.trim(),
      model: draft.model.trim(),
      verified: false,
    };

    const res = await verifyProviderConfig(candidate);
    setVerifying(false);

    if (!res.ok) {
      setVerifyFeedback({ kind: "err", text: res.message });
      return;
    }

    const verifiedCfg: CustomProviderConfig = { ...candidate, verified: true };
    saveProviderConfig(verifiedCfg);
    setProvider(verifiedCfg);
    setDraft(verifiedCfg);
    setVerifyFeedback({ kind: "ok", text: `验证通过（${res.latencyMs}ms），已启用 ${verifiedCfg.model}` });
    setEngine("custom");
    setConfigOpen(false);
    history.current = [];
    session.current = newSession();
  }

  function handleClearKey() {
    clearProviderConfig();
    const fresh = defaultProviderConfig();
    setProvider(fresh);
    setDraft(fresh);
    setVerifyFeedback(null);
    if (serverReady) {
      setEngine("server");
      setConfigOpen(false);
    } else {
      setEngine("setup");
    }
  }

  async function runTool(name: string, args: Record<string, unknown>): Promise<string> {
    const audio = audioRef.current;
    switch (name) {
      case "set_light": {
        const on = Boolean(args.on);
        setHomeNow((h) => ({ ...h, lightOn: on }));
        return on ? "客厅的灯已打开，房间暖起来了。" : "客厅的灯已关闭。";
      }
      case "set_curtain": {
        const open = Boolean(args.open);
        setHomeNow((h) => ({ ...h, curtainOpen: open }));
        return open ? "窗帘已拉开，窗外的光透进来了。" : "窗帘已拉上。";
      }
      case "set_speaker": {
        const on = Boolean(args.on);
        if (!on) {
          const wasOn = homeRef.current.speakerOn;
          const wasPlaying = homeRef.current.playing;
          audio?.pause();
          setHomeNow((h) => ({ ...h, speakerOn: false, playing: false }));
          if (!wasOn) return "音箱本来就已经关着了。";
          return wasPlaying ? "音箱已关闭，音乐也停了。" : "音箱已关闭。";
        }
        setHomeNow((h) => ({ ...h, speakerOn: true }));
        return "音箱已打开。";
      }
      case "play_music": {
        setHomeNow((h) => ({ ...h, speakerOn: true }));
        // No element on the print/overview surfaces: those render a still frame, and an Audio
        // per thumbnail would be a leak. The state still flips so the scene matches the trace.
        if (isStatic) {
          setHomeNow((h) => ({ ...h, playing: true }));
          return "音箱已打开，正在播放《Nobody Knows》。";
        }
        try {
          await musicElement().play();
          setHomeNow((h) => ({ ...h, speakerOn: true, playing: true }));
          return "音箱已打开，正在播放《Nobody Knows》— Ludovico Einaudi。";
        } catch {
          setHomeNow((h) => ({ ...h, speakerOn: true, playing: false }));
          return "音箱已打开，但浏览器拦截了自动播放。再点一次发送或播放示例即可。";
        }
      }
      case "pause_music": {
        const { playing: wasPlaying, speakerOn } = homeRef.current;
        audio?.pause();
        setHomeNow((h) => ({ ...h, playing: false }));
        if (wasPlaying) return "音乐已暂停，音箱还开着。";
        return speakerOn ? "现在本来就没有在播放，音箱还开着。" : "现在没有在播放，音箱也关着。";
      }
      default:
        return `没有这个工具：${name}`;
    }
  }

  async function runReplay(q: string) {
    await sleep(360);
    const plan = planReplay(q, homeRef.current, toolsOn);
    push({ kind: "round", n: 1 });
    push({ kind: "reason", text: plan.reason });
    await sleep(360);
    const results: string[] = [];
    for (const call of plan.calls) {
      const def = TOOLS.find((t) => t.name === call.name);
      push({
        kind: "act",
        icon: def?.icon ?? "tool",
        title: def?.title ?? call.name,
        detail: argSummary(call.name, call.args),
        ok: !!def,
      });
      const result = await runTool(call.name, call.args);
      results.push(result);
      push({ kind: "observe", text: result });
      await sleep(480);
    }
    push({ kind: "reply", text: plan.reply(results, homeRef.current) });
  }

  async function requestModel(messages: ChatMsg[]) {
    const tools = toolsOn ? TOOL_SCHEMAS : undefined;
    if (engine === "custom") {
      return callCustomProvider(provider, { messages, tools });
    }
    const r = await fetch(assetUrl("/api/agent"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ session: session.current, messages, tools }),
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(data?.error?.message ?? `HTTP ${r.status}`);
    return data;
  }

  async function run(text: string) {
    const q = text.trim();
    if (!q || busy || isStatic) return;
    if (engine === "setup" || engine === "probing") {
      setConfigOpen(true);
      return;
    }

    unlockAudio();
    setInput("");
    setBusy(true);
    push({ kind: "user", text: q });

    if (engine === "replay") {
      try {
        await runReplay(q);
      } finally {
        setBusy(false);
        inputRef.current?.focus();
      }
      return;
    }

    const before = history.current.length;
    history.current.push({ role: "user", content: q });

    let answered = false;
    try {
      for (let round = 0; round < MAX_ROUNDS; round++) {
        const data = await requestModel([
          { role: "system", content: `${SYSTEM_PROMPT}\n\n${homeBrief(homeRef.current)}` },
          ...history.current,
        ]);
        const msg: ChatMsg = data.choices?.[0]?.message;
        if (!msg) throw new Error("模型没有返回内容");
        history.current.push(msg);

        if (msg.tool_calls?.length) {
          push({ kind: "round", n: round + 1 });
          const thought = msg.reasoning_content?.replace(/\s+/g, " ").trim();
          push({ kind: "reason", text: thought || "先想清楚：这一步该调用哪个工具？" });

          for (const call of msg.tool_calls) {
            let args: Record<string, unknown> = {};
            try {
              args = JSON.parse(call.function.arguments || "{}");
            } catch {
              /* keep empty */
            }
            const def = TOOLS.find((t) => t.name === call.function.name);
            push({
              kind: "act",
              icon: def?.icon ?? "tool",
              title: def?.title ?? call.function.name,
              detail: argSummary(call.function.name, args),
              ok: !!def,
            });
            const result = def ? await runTool(call.function.name, args) : `没有这个工具：${call.function.name}`;
            push({ kind: "observe", text: result });
            history.current.push({ role: "tool", tool_call_id: call.id, content: result });
            await sleep(500);
          }
          continue;
        }

        push({ kind: "reply", text: msg.content?.trim() || "（完成）" });
        answered = true;
        break;
      }
      if (!answered) push({ kind: "error", text: `已经跑了 ${MAX_ROUNDS} 轮还没结束，点「重来」再试一次。` });
    } catch (err) {
      history.current = history.current.slice(0, before);
      push({ kind: "error", text: (err as Error).message });
    } finally {
      setBusy(false);
      inputRef.current?.focus();
    }
  }

  function reset() {
    audioRef.current?.pause();
    if (audioRef.current) audioRef.current.currentTime = 0;
    homeRef.current = INITIAL_HOME;
    setHome(INITIAL_HOME);
    setLog([]);
    history.current = [];
    session.current = newSession();
  }

  const stop = (e: PointerEvent) => {
    e.stopPropagation();
    unlockAudio();
  };

  const showSetupForm = !isStatic && (engine === "setup" || configOpen);
  const currentPreset = PROVIDER_PRESETS.find((p) => p.id === draft.presetId) ?? PROVIDER_PRESETS[0];

  const statusBadge = (() => {
    if (engine === "server") return { cls: "is-live", label: serverModel ? `服务端 · ${serverModel}` : "服务端模型" };
    if (engine === "custom") return { cls: "is-live", label: provider.model || "自定义模型" };
    if (engine === "replay") return { cls: "is-replay", label: "离线演示" };
    if (engine === "probing") return { cls: "", label: "检测环境中…" };
    return { cls: "is-warn", label: "请配置 Key" };
  })();

  return (
    <div className="layout layout-agent">
      <div className="agent-head">
        <div>
          <p className="kicker accent">现场演示 · 你说，它自己调用工具</p>
          <h2>一个会照顾家的 Agent</h2>
        </div>
        <p className="agent-head-note">
          灯 · 窗帘 · 音箱，都只是三个普通的开关。
          <br />
          看看模型怎么自己决定：先调哪个、再调哪个。
        </p>
      </div>

      <div className="agent-body">
        <div className="agent-scene-col">
          <HomeScene home={home} animate={!isStatic} />
        </div>

        <div className="agent-panel" onPointerDown={stop} onPointerUp={stop}>
          <div className="agent-toolbar">
            <div className="agent-toolbar-left">
              <button
                type="button"
                className={`agent-switch ${toolsOn ? "is-on" : ""}`}
                onClick={() => setToolsOn((v) => !v)}
                disabled={isStatic}
                title="关掉工具，看看只有提示词会怎样"
              >
                <i />
                工具 {toolsOn ? "已接上" : "已拔掉"}
              </button>
              <span className="agent-toolcount">{TOOLS.length} 个工具</span>
            </div>
            <div className="agent-toolbar-right">
              <button
                type="button"
                className={`agent-engine-btn ${statusBadge.cls}`}
                onClick={() => {
                  setVerifyFeedback(null);
                  setConfigOpen((v) => !v);
                }}
                disabled={isStatic || busy}
                title="配置模型 Provider URL、API Key 与 Model，或切换离线演示"
              >
                <i className="agent-status-dot" />
                {statusBadge.label}
              </button>
              <button type="button" className="agent-reset" onClick={reset} disabled={isStatic || busy}>
                重来
              </button>
            </div>
          </div>

          {showSetupForm ? (
            <div className="agent-setup">
              <div className="agent-setup-head">
                <div>
                  <h3>接入真实大模型</h3>
                  <p>
                    {serverReady
                      ? "当前环境已配置服务端模型，你也可以改用自己的 API Key。"
                      : "当前环境未配置服务端 Key。输入你的 Key 并通过检测后即可现场体验真实 Agent。"}
                  </p>
                </div>
                {engine !== "setup" && (
                  <button type="button" className="agent-setup-close" onClick={() => setConfigOpen(false)}>
                    返回对话
                  </button>
                )}
              </div>

              <div className="agent-preset-row" role="tablist" aria-label="模型预设">
                {PROVIDER_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    role="tab"
                    aria-selected={draft.presetId === p.id}
                    className={draft.presetId === p.id ? "is-active" : ""}
                    onClick={() => pickPreset(p.id)}
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              <form
                className="agent-setup-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleVerifyAndActivate();
                }}
              >
                <label className="agent-field">
                  <span>API Key</span>
                  <div className="agent-key-wrap">
                    <input
                      type={showKey ? "text" : "password"}
                      value={draft.apiKey}
                      onChange={(e) => {
                        setDraft((d) => ({ ...d, apiKey: e.target.value, verified: false }));
                        setVerifyFeedback(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Escape") e.currentTarget.blur();
                      }}
                      placeholder={currentPreset.keyPlaceholder}
                      autoComplete="off"
                      spellCheck={false}
                    />
                    <button type="button" className="agent-key-toggle" onClick={() => setShowKey((s) => !s)}>
                      {showKey ? "隐藏" : "显示"}
                    </button>
                  </div>
                </label>

                <div className="agent-field-grid">
                  <label className="agent-field">
                    <span>Provider URL（OpenAI 兼容）</span>
                    <input
                      type="url"
                      value={draft.baseUrl}
                      onChange={(e) => {
                        setDraft((d) => ({ ...d, baseUrl: e.target.value, verified: false }));
                        setVerifyFeedback(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Escape") e.currentTarget.blur();
                      }}
                      placeholder="https://api.deepseek.com/v1"
                      spellCheck={false}
                    />
                  </label>

                  <label className="agent-field">
                    <span>Model</span>
                    <input
                      type="text"
                      value={draft.model}
                      onChange={(e) => {
                        setDraft((d) => ({ ...d, model: e.target.value, verified: false }));
                        setVerifyFeedback(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Escape") e.currentTarget.blur();
                      }}
                      placeholder="deepseek-chat"
                      spellCheck={false}
                    />
                  </label>
                </div>

                <p className="agent-setup-hint">
                  {currentPreset.docHint} · Key 仅保存在当前浏览器本地，不会上传到第三方服务器。
                </p>

                {verifyFeedback && (
                  <p className={`agent-verify-msg ${verifyFeedback.kind === "ok" ? "is-ok" : "is-err"}`}>
                    {verifyFeedback.text}
                  </p>
                )}

                <div className="agent-setup-actions">
                  <button type="submit" className="agent-verify-btn" disabled={verifying}>
                    {verifying ? "正在检测 Key 可用性…" : "检测并启用"}
                  </button>

                  <button
                    type="button"
                    className="agent-secondary-btn"
                    onClick={() => {
                      setEngine("replay");
                      setConfigOpen(false);
                    }}
                    disabled={verifying}
                  >
                    先用离线演示体验
                  </button>

                  {serverReady && engine !== "server" && (
                    <button
                      type="button"
                      className="agent-link-btn"
                      onClick={() => {
                        setEngine("server");
                        setConfigOpen(false);
                      }}
                    >
                      切回服务端模型
                    </button>
                  )}

                  {provider.apiKey && (
                    <button type="button" className="agent-link-btn is-danger" onClick={handleClearKey}>
                      清除本地 Key
                    </button>
                  )}
                </div>
              </form>
            </div>
          ) : (
            <>
              <div className="agent-log">
                {log.length === 0 && (
                  <div className="agent-empty">
                    <b>对家说一句话</b>
                    <span>比如：「把窗帘拉开，放一首 Nobody Knows」</span>
                    <div className="agent-empty-loop">
                      <span>REASON 想</span>
                      <i>→</i>
                      <span>ACT 做</span>
                      <i>→</i>
                      <span>OBSERVE 看</span>
                      <i>↺</i>
                    </div>
                  </div>
                )}
                {log.map((e, i) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: append-only trace: position is the identity
                  <LogLine key={i} e={e} animate={!isStatic} />
                ))}
                {busy && (
                  <p className="agent-busy">
                    <span />
                    模型正在想下一步
                  </p>
                )}
                <div ref={logEnd} />
              </div>

              <div className="agent-examples">
                {EXAMPLES.map((ex) => (
                  <button
                    type="button"
                    key={ex}
                    onClick={() => run(ex)}
                    disabled={isStatic || busy || engine === "probing"}
                  >
                    {ex}
                  </button>
                ))}
              </div>
              <form
                className="agent-input"
                onSubmit={(e) => {
                  e.preventDefault();
                  void run(input);
                }}
              >
                <input
                  ref={inputRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") e.currentTarget.blur();
                    if (e.key === "Enter" && e.nativeEvent.isComposing) e.preventDefault();
                  }}
                  placeholder={engine === "replay" ? "输入指令体验离线演示…" : "对家说一句话…"}
                  disabled={isStatic || engine === "probing"}
                  tabIndex={isStatic ? -1 : 0}
                />
                <button type="submit" disabled={isStatic || busy || !input.trim() || engine === "probing"}>
                  发送
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
