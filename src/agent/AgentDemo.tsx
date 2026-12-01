import { AnimatePresence, motion } from "motion/react";
import { useContext, useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { StepContext } from "../deck/Reveal";
import { ToolIcon, type ToolIconName } from "./ToolIcon";
import {
  EXAMPLES,
  INITIAL_HOME,
  SYSTEM_PROMPT,
  TOOLS,
  TOOL_SCHEMAS,
  homeBrief,
  type HomeState,
} from "./config";

/* ── The agent loop ─────────────────────────────────────────
   1. send prompt + history + tools to the model
   2. if it asks for tools: run them here, send results back, repeat
   3. if it answers in words: done                                  */

type ChatMsg = {
  role: "system" | "user" | "assistant" | "tool";
  content: string | null;
  tool_calls?: { id: string; type: "function"; function: { name: string; arguments: string } }[];
  tool_call_id?: string;
  reasoning_content?: string;
};

type LogEntry =
  | { kind: "user"; text: string }
  | { kind: "round"; n: number }
  | { kind: "reason"; text: string }
  | { kind: "act"; icon: ToolIconName; title: string; detail: string; ok: boolean }
  | { kind: "observe"; text: string }
  | { kind: "reply"; text: string }
  | { kind: "error"; text: string };

const MAX_ROUNDS = 6;
const newSession = () => `ai-101-deck-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const MUSIC = "/music/nobody-knows.mp3";

function argSummary(name: string, args: Record<string, unknown>) {
  switch (name) {
    case "set_light": return args.on ? "on: true · 开灯" : "on: false · 关灯";
    case "set_curtain": return args.open ? "open: true · 拉开" : "open: false · 拉上";
    case "set_speaker": return args.on ? "on: true · 打开" : "on: false · 关闭";
    case "play_music": return "播放《Nobody Knows》";
    case "pause_music": return "暂停播放";
    default: return JSON.stringify(args);
  }
}

/* ── Slide 3: the live demo ────────────────────────────────── */

export function AgentDemo() {
  // Thumbnails (overview grid) get a static picture, not a second live agent.
  const isThumb = useContext(StepContext) === Infinity;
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

  useEffect(() => {
    if (isThumb) return;
    const audio = new Audio(MUSIC);
    audio.loop = true;
    audio.preload = "auto";
    audio.volume = 0.55;
    audioRef.current = audio;
    return () => {
      audio.pause();
      audioRef.current = null;
    };
  }, [isThumb]);

  useEffect(() => { logEnd.current?.scrollIntoView({ block: "end", behavior: "smooth" }); }, [log, busy]);

  const push = (e: LogEntry) => setLog((l) => [...l, e]);

  /** Update both the ref (for the next prompt) and React state (for the picture). */
  function setHomeNow(fn: (h: HomeState) => HomeState) {
    const next = fn(homeRef.current);
    homeRef.current = next;
    setHome(next);
  }

  /** Browsers only allow audio after a real tap/click. Unlock it on the first one. */
  function unlockAudio() {
    const a = audioRef.current;
    if (!a || audioUnlocked.current || !a.paused) return;
    audioUnlocked.current = true;
    a.muted = true;
    a.play()
      .then(() => { a.pause(); a.currentTime = 0; a.muted = false; })
      .catch(() => { a.muted = false; audioUnlocked.current = false; });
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
        if (!audio) {
          setHomeNow((h) => ({ ...h, playing: true }));
          return "音箱已打开，正在播放《Nobody Knows》。";
        }
        try {
          await audio.play();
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

  async function run(text: string) {
    const q = text.trim();
    if (!q || busy || isThumb) return;
    unlockAudio();
    setInput("");
    setBusy(true);
    push({ kind: "user", text: q });
    const before = history.current.length;
    history.current.push({ role: "user", content: q });

    let answered = false;
    try {
      for (let round = 0; round < MAX_ROUNDS; round++) {
        const r = await fetch("/api/agent", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            session: session.current,
            messages: [
              { role: "system", content: `${SYSTEM_PROMPT}\n\n${homeBrief(homeRef.current)}` },
              ...history.current,
            ],
            tools: toolsOn ? TOOL_SCHEMAS : undefined,
          }),
        });
        const data = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(data?.error?.message ?? `HTTP ${r.status}`);
        const msg: ChatMsg = data.choices?.[0]?.message;
        if (!msg) throw new Error("模型没有返回内容");
        history.current.push(msg);

        if (msg.tool_calls?.length) {
          push({ kind: "round", n: round + 1 });
          const thought = msg.reasoning_content?.replace(/\s+/g, " ").trim();
          push({ kind: "reason", text: thought || "先想清楚：这一步该调用哪个工具？" });

          for (const call of msg.tool_calls) {
            let args: Record<string, unknown> = {};
            try { args = JSON.parse(call.function.arguments || "{}"); } catch { /* keep empty */ }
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
            await sleep(500); // let the audience see each step land
          }
          continue;
        }

        push({ kind: "reply", text: msg.content?.trim() || "（完成）" });
        answered = true;
        break;
      }
      if (!answered) push({ kind: "error", text: `已经跑了 ${MAX_ROUNDS} 轮还没结束，点「重来」再试一次。` });
    } catch (err) {
      push({ kind: "error", text: (err as Error).message });
      // Drop the failed turn so the next try starts clean.
      history.current = history.current.slice(0, before);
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

  // Keep taps and swipes inside the panel from turning the slide.
  const stop = (e: PointerEvent) => {
    e.stopPropagation();
    unlockAudio();
  };

  return (
    <div className="layout layout-agent">
      <div className="agent-head">
        <div>
          <p className="kicker accent">现场演示 · 你说，它自己调用工具</p>
          <h2>一个会照顾家的 Agent</h2>
        </div>
        <p className="agent-head-note">
          灯 · 窗帘 · 音箱，都只是三个普通的开关。<br />
          看看模型怎么自己决定：先调哪个、再调哪个。
        </p>
      </div>

      <div className="agent-body">
        <div className="agent-scene-col">
          <HomeScene home={home} />
        </div>

        <div className="agent-panel" onPointerDown={stop} onPointerUp={stop}>
          <div className="agent-toolbar">
            <div className="agent-toolbar-left">
              <button
                className={`agent-switch ${toolsOn ? "is-on" : ""}`}
                onClick={() => setToolsOn((v) => !v)}
                disabled={isThumb}
                title="关掉工具，看看只有提示词会怎样"
              >
                <i />工具 {toolsOn ? "已接上" : "已拔掉"}
              </button>
              <span className="agent-toolcount">上下文里注入 {TOOLS.length} 个工具</span>
            </div>
            <button className="agent-reset" onClick={reset} disabled={isThumb || busy}>重来</button>
          </div>

          <div className="agent-log">
            {log.length === 0 && (
              <div className="agent-empty">
                <b>对家说一句话</b>
                <span>比如：「把窗帘拉开，放一首 Nobody Knows」</span>
                <div className="agent-empty-loop">
                  <span>REASON 想</span><i>→</i>
                  <span>ACT 做</span><i>→</i>
                  <span>OBSERVE 看</span><i>↺</i>
                </div>
              </div>
            )}
            {log.map((e, i) => <LogLine key={i} e={e} />)}
            {busy && <p className="agent-busy"><span />模型正在想下一步</p>}
            <div ref={logEnd} />
          </div>

          <div className="agent-examples">
            {EXAMPLES.map((ex) => (
              <button key={ex} onClick={() => run(ex)} disabled={isThumb || busy}>{ex}</button>
            ))}
          </div>
          <form
            className="agent-input"
            onSubmit={(e) => { e.preventDefault(); run(input); }}
          >
            <input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") e.currentTarget.blur(); // hand the keyboard back to the deck
                if (e.key === "Enter" && e.nativeEvent.isComposing) e.preventDefault(); // Chinese IME
              }}
              placeholder="对家说一句话…"
              disabled={isThumb}
              tabIndex={isThumb ? -1 : 0}
            />
            <button type="submit" disabled={isThumb || busy || !input.trim()}>发送</button>
          </form>
        </div>
      </div>
    </div>
  );
}

function LogLine({ e }: { e: LogEntry }) {
  let body: ReactNode;
  switch (e.kind) {
    case "user":
      body = <p className="log-user">{e.text}</p>;
      break;
    case "round":
      body = <div className="trace-round"><span>ROUND {String(e.n).padStart(2, "0")}</span><i /></div>;
      break;
    case "reason":
      body = (
        <div className="trace-block trace-reason">
          <span className="trace-label">REASON · 想</span>
          <p>{e.text}</p>
        </div>
      );
      break;
    case "act":
      body = (
        <div className={`trace-block trace-act ${e.ok ? "" : "is-bad"}`}>
          <span className="trace-label">ACT · 做</span>
          <div className="trace-tool">
            <span className="trace-tool-icon"><ToolIcon name={e.icon} size={18} /></span>
            <b>{e.title}</b>
            <code>{e.detail}</code>
          </div>
        </div>
      );
      break;
    case "observe":
      body = (
        <div className="trace-block trace-observe">
          <span className="trace-label">OBSERVE · 看</span>
          <p>{e.text}</p>
        </div>
      );
      break;
    case "reply":
      body = <p className="log-reply">{e.text}</p>;
      break;
    case "error":
      body = <p className="log-error">出错了：{e.text}</p>;
      break;
  }
  return (
    <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
      {body}
    </motion.div>
  );
}

/* ── The cozy home ─────────────────────────────────────────── */

function HomeScene({ home }: { home: HomeState }) {
  const cls = [
    "home",
    home.lightOn ? "is-lit" : "is-dark",
    home.curtainOpen ? "curtains-open" : "curtains-closed",
    home.speakerOn ? "speaker-on" : "",
    home.playing ? "is-playing" : "",
  ].join(" ");

  return (
    <div className={cls}>
      <svg className="home-svg" viewBox="0 0 900 680" role="img" aria-label="一个有灯、窗帘和音箱的温馨客厅">
        <defs>
          <linearGradient id="wallGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#eadbc7" />
            <stop offset="100%" stopColor="#d8c3a8" />
          </linearGradient>
          <linearGradient id="floorGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#b98a60" />
            <stop offset="100%" stopColor="#946843" />
          </linearGradient>
          <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#7a9ec9" />
            <stop offset="48%" stopColor="#f2b47e" />
            <stop offset="100%" stopColor="#f8d9a6" />
          </linearGradient>
          <linearGradient id="curtainGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#c99a6b" />
            <stop offset="28%" stopColor="#e0b98d" />
            <stop offset="52%" stopColor="#c89363" />
            <stop offset="76%" stopColor="#e4c19a" />
            <stop offset="100%" stopColor="#c69060" />
          </linearGradient>
          <radialGradient id="warmGlow" cx="50%" cy="38%" r="62%">
            <stop offset="0%" stopColor="#ffc56d" stopOpacity="0.45" />
            <stop offset="55%" stopColor="#ffc56d" stopOpacity="0.12" />
            <stop offset="100%" stopColor="#ffc56d" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="bulbGlow">
            <stop offset="0%" stopColor="#ffe4a8" stopOpacity="0.9" />
            <stop offset="45%" stopColor="#ffcb70" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#ffcb70" stopOpacity="0" />
          </radialGradient>
          <filter id="softGlow" x="-200%" y="-200%" width="500%" height="500%">
            <feGaussianBlur stdDeviation="12" />
          </filter>
        </defs>

        {/* wall + floor */}
        <rect width="900" height="510" fill="url(#wallGrad)" />
        <rect y="510" width="900" height="170" fill="url(#floorGrad)" />
        {[538, 574, 610, 646].map((y) => (
          <line key={y} x1="0" y1={y} x2="900" y2={y} stroke="#7d5536" strokeOpacity="0.28" strokeWidth="2" />
        ))}

        {/* window */}
        <g className="window">
          <rect x="76" y="72" width="348" height="326" rx="5" fill="#6f5136" />
          <rect x="84" y="80" width="332" height="310" fill="url(#skyGrad)" />
          <circle cx="348" cy="158" r="34" fill="#fff2c9" opacity="0.92" />
          <path d="M84 330 Q180 282 270 326 T416 312 V390 H84 Z" fill="#b98a6f" opacity="0.62" />
          <path d="M84 354 Q196 314 306 352 T416 340 V390 H84 Z" fill="#876a55" opacity="0.64" />
          <path d="M120 132 q14 -10 28 0 M152 126 q12 -8 24 0" fill="none" stroke="#5c5349" strokeWidth="3" strokeLinecap="round" opacity="0.5" />
          <rect x="242" y="80" width="12" height="310" fill="#6f5136" />
          <rect x="84" y="226" width="332" height="12" fill="#6f5136" />
          <rect x="68" y="388" width="364" height="16" rx="4" fill="#6a4b31" />
          <rect x="84" y="80" width="332" height="310" fill="none" stroke="#4e3723" strokeOpacity="0.35" strokeWidth="2" />
        </g>

        {/* curtains */}
        <line x1="54" y1="64" x2="446" y2="64" stroke="#5c402a" strokeWidth="7" strokeLinecap="round" />
        <circle cx="54" cy="64" r="8" fill="#5c402a" />
        <circle cx="446" cy="64" r="8" fill="#5c402a" />
        <g className="curtain curtain-left">
          <rect x="84" y="72" width="166" height="322" fill="url(#curtainGrad)" />
          {[110, 146, 182, 220].map((x) => (
            <path key={x} d={`M${x} 74 V392`} stroke="#a9764c" strokeOpacity="0.38" strokeWidth="5" />
          ))}
          <rect x="84" y="72" width="166" height="322" fill="none" stroke="#a9764c" strokeOpacity="0.4" strokeWidth="2" />
        </g>
        <g className="curtain curtain-right">
          <rect x="250" y="72" width="166" height="322" fill="url(#curtainGrad)" />
          {[276, 312, 348, 384].map((x) => (
            <path key={x} d={`M${x} 74 V392`} stroke="#a9764c" strokeOpacity="0.38" strokeWidth="5" />
          ))}
          <rect x="250" y="72" width="166" height="322" fill="none" stroke="#a9764c" strokeOpacity="0.4" strokeWidth="2" />
        </g>

        {/* framed picture */}
        <g>
          <rect x="692" y="166" width="98" height="126" rx="3" fill="#6b4b31" />
          <rect x="701" y="175" width="80" height="108" fill="#f0e3ca" />
          <circle cx="741" cy="208" r="17" fill="#c37b52" opacity="0.82" />
          <path d="M701 260 L726 228 L748 250 L766 232 L781 260 Z" fill="#7b8c74" opacity="0.86" />
          <rect x="701" y="260" width="80" height="23" fill="#d7b98e" />
        </g>

        {/* sofa */}
        <ellipse cx="558" cy="625" rx="342" ry="56" fill="#78553d" opacity="0.28" />
        <g className="sofa">
          <rect x="352" y="412" width="392" height="166" rx="30" fill="#66755f" />
          <rect x="374" y="392" width="342" height="122" rx="24" fill="#7d8c73" />
          <rect x="392" y="452" width="310" height="88" rx="20" fill="#8b9a80" />
          <rect x="330" y="448" width="54" height="132" rx="24" fill="#5d6b57" />
          <rect x="714" y="448" width="54" height="132" rx="24" fill="#5d6b57" />
          <rect x="372" y="566" width="18" height="22" rx="4" fill="#4a3a2b" />
          <rect x="706" y="566" width="18" height="22" rx="4" fill="#4a3a2b" />
          <g transform="rotate(-8 430 466)">
            <rect x="398" y="430" width="88" height="74" rx="16" fill="#d3a274" />
            <rect x="412" y="444" width="60" height="46" rx="10" fill="#e4bd95" opacity="0.55" />
          </g>
          <g transform="rotate(7 646 462)">
            <rect x="606" y="428" width="84" height="72" rx="16" fill="#a8664e" />
            <rect x="620" y="442" width="56" height="44" rx="10" fill="#c88a70" opacity="0.6" />
          </g>
        </g>

        {/* rug */}
        <ellipse cx="550" cy="620" rx="320" ry="46" fill="#8a654d" />
        <ellipse cx="550" cy="620" rx="276" ry="34" fill="#a37c5e" opacity="0.75" />
        <ellipse cx="550" cy="620" rx="190" ry="18" fill="#8a654d" opacity="0.45" />

        {/* side table + speaker */}
        <g>
          <rect x="792" y="470" width="82" height="10" rx="4" fill="#5d402a" />
          <rect x="818" y="478" width="10" height="96" fill="#5d402a" />
          <rect x="838" y="546" width="30" height="8" rx="3" fill="#5d402a" />
          <rect x="798" y="344" width="70" height="126" rx="12" fill="#3a3833" />
          <rect x="806" y="352" width="54" height="110" rx="8" fill="#4a4740" />
          <circle cx="833" cy="386" r="17" fill="#211f1c" />
          <circle cx="833" cy="386" r="7" fill="#57534a" />
          <circle cx="833" cy="434" r="21" fill="#211f1c" />
          <circle cx="833" cy="434" r="9" fill="#57534a" />
          <circle className="speaker-led" cx="857" cy="355" r="4" fill="#6b6458" />
          <g className="speaker-eq">
            <rect x="811" y="452" width="6" height="8" rx="2" fill="#d8b06f" />
            <rect x="821" y="448" width="6" height="12" rx="2" fill="#d8b06f" />
            <rect x="831" y="450" width="6" height="10" rx="2" fill="#d8b06f" />
          </g>
        </g>

        {/* pendant lamp */}
        <g>
          <line x1="600" y1="0" x2="600" y2="198" stroke="#4f3b2b" strokeWidth="4" />
          <path d="M548 198 H652 L674 262 H526 Z" fill="#d9bb90" stroke="#8a6744" strokeWidth="3" />
          <path d="M548 198 H652" stroke="#f1dfbf" strokeWidth="4" opacity="0.7" />
          <circle className="lamp-glow-circle" cx="600" cy="276" r="90" fill="url(#bulbGlow)" filter="url(#softGlow)" />
          <circle className="lamp-bulb" cx="600" cy="272" r="17" fill="#8a7a65" />
        </g>

        {/* ambient washes */}
        <rect className="light-wash" width="900" height="680" fill="url(#warmGlow)" />
        <rect className="dark-wash" width="900" height="680" fill="#0b1630" opacity="0.34" />
      </svg>

      <div className="home-status">
        <span className={home.lightOn ? "is-on" : ""}><i />灯 {home.lightOn ? "亮着" : "关着"}</span>
        <span className={home.curtainOpen ? "is-on" : ""}><i />窗帘 {home.curtainOpen ? "拉开" : "拉上"}</span>
        <span className={home.speakerOn ? "is-on" : ""}>
          <i />音箱 {home.playing ? "播放中" : home.speakerOn ? "已开" : "关着"}
        </span>
      </div>

      <AnimatePresence>
        {home.playing && (
          <motion.div
            className="home-now-playing"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
          >
            <span className="home-eq"><i /><i /><i /><i /></span>
            <span><b>Nobody Knows</b><small>Ludovico Einaudi</small></span>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="home-notes" aria-hidden>
        <span>♪</span><span>♫</span><span>♪</span>
      </div>
    </div>
  );
}
