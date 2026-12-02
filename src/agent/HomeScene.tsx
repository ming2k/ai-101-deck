import { motion } from "motion/react";
import type { ReactNode } from "react";
import type { HomeState } from "./config";
import type { ReplayLogEntry } from "./replay";
import { ToolIcon } from "./ToolIcon";

/*
 * Presentational pieces of the live Agent demo: the ReAct trace lines and the cozy home
 * scene. They live in their own module so the static print slide can reuse them without
 * importing the interactive demo (and its provider / engine code) at all.
 */

type LogEntry = ReplayLogEntry;

export function LogLine({ e, animate }: { e: LogEntry; animate: boolean }) {
  let body: ReactNode;
  switch (e.kind) {
    case "user":
      body = <p className="log-user">{e.text}</p>;
      break;
    case "round":
      body = (
        <div className="trace-round">
          <span>ROUND {String(e.n).padStart(2, "0")}</span>
          <i />
        </div>
      );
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
            <span className="trace-tool-icon">
              <ToolIcon name={e.icon} size={18} />
            </span>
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
  if (!animate) return <div>{body}</div>;
  return (
    <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
      {body}
    </motion.div>
  );
}

/* ── The cozy home ─────────────────────────────────────────── */

export function HomeScene({ home }: { home: HomeState }) {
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
          <path
            d="M120 132 q14 -10 28 0 M152 126 q12 -8 24 0"
            fill="none"
            stroke="#5c5349"
            strokeWidth="3"
            strokeLinecap="round"
            opacity="0.5"
          />
          <rect x="242" y="80" width="12" height="310" fill="#6f5136" />
          <rect x="84" y="226" width="332" height="12" fill="#6f5136" />
          <rect x="68" y="388" width="364" height="16" rx="4" fill="#6a4b31" />
          <rect
            x="84"
            y="80"
            width="332"
            height="310"
            fill="none"
            stroke="#4e3723"
            strokeOpacity="0.35"
            strokeWidth="2"
          />
        </g>

        {/* curtains */}
        <line x1="54" y1="64" x2="446" y2="64" stroke="#5c402a" strokeWidth="7" strokeLinecap="round" />
        <circle cx="54" cy="64" r="8" fill="#5c402a" />
        <circle cx="446" cy="64" r="8" fill="#5c402a" />
        <g className="curtain curtain-left">
          <rect x="74" y="68" width="176" height="342" rx="4" fill="url(#curtainGrad)" />
          <line x1="112" y1="68" x2="112" y2="410" stroke="#9e6d42" strokeOpacity="0.35" strokeWidth="3" />
          <line x1="164" y1="68" x2="164" y2="410" stroke="#9e6d42" strokeOpacity="0.35" strokeWidth="3" />
          <line x1="216" y1="68" x2="216" y2="410" stroke="#9e6d42" strokeOpacity="0.35" strokeWidth="3" />
        </g>
        <g className="curtain curtain-right">
          <rect x="250" y="68" width="176" height="342" rx="4" fill="url(#curtainGrad)" />
          <line x1="284" y1="68" x2="284" y2="410" stroke="#9e6d42" strokeOpacity="0.35" strokeWidth="3" />
          <line x1="336" y1="68" x2="336" y2="410" stroke="#9e6d42" strokeOpacity="0.35" strokeWidth="3" />
          <line x1="388" y1="68" x2="388" y2="410" stroke="#9e6d42" strokeOpacity="0.35" strokeWidth="3" />
        </g>

        {/* framed print on right wall */}
        <g transform="translate(534, 114)">
          <rect width="128" height="162" rx="3" fill="#6f5136" />
          <rect x="9" y="9" width="110" height="144" fill="#f2ebe0" />
          <circle cx="64" cy="66" r="24" fill="#d9a066" opacity="0.7" />
          <path d="M22 132 Q64 90 106 132 Z" fill="#4a6653" opacity="0.6" />
        </g>

        {/* floor rug */}
        <ellipse cx="450" cy="598" rx="310" ry="52" fill="#d6c2a5" opacity="0.72" />
        <ellipse
          cx="450"
          cy="598"
          rx="276"
          ry="38"
          fill="none"
          stroke="#9d744d"
          strokeOpacity="0.35"
          strokeWidth="3"
          strokeDasharray="8 6"
        />

        {/* sofa */}
        <g transform="translate(154, 412)">
          <rect x="14" y="8" width="290" height="92" rx="18" fill="#5f7463" />
          <rect x="0" y="54" width="38" height="72" rx="14" fill="#4c5f50" />
          <rect x="280" y="54" width="38" height="72" rx="14" fill="#4c5f50" />
          <rect x="24" y="64" width="132" height="58" rx="10" fill="#6e8572" />
          <rect x="162" y="64" width="132" height="58" rx="10" fill="#6e8572" />
          <rect x="18" y="118" width="282" height="22" rx="6" fill="#4a5b4e" />
          <rect x="34" y="140" width="12" height="20" rx="3" fill="#5c402a" />
          <rect x="272" y="140" width="12" height="20" rx="3" fill="#5c402a" />
          <rect x="44" y="34" width="54" height="44" rx="10" fill="#dfb382" transform="rotate(-7 71 56)" />
          <rect x="218" y="36" width="52" height="42" rx="10" fill="#c9855a" transform="rotate(6 244 57)" />
        </g>

        {/* floor lamp */}
        <g className="lamp">
          <ellipse cx="754" cy="542" rx="44" ry="12" fill="#4d3d2f" />
          <rect x="750" y="218" width="8" height="324" fill="#5e4c3b" />
          <polygon points="698,228 810,228 790,148 718,148" fill="#f2dfc1" stroke="#b08b60" strokeWidth="3" />
          <circle className="lamp-bulb" cx="754" cy="212" r="56" fill="url(#bulbGlow)" />
        </g>

        {/* side table + speaker */}
        <g transform="translate(526, 444)">
          <rect x="0" y="34" width="154" height="14" rx="4" fill="#7c5636" />
          <rect x="16" y="48" width="12" height="76" rx="3" fill="#68462a" />
          <rect x="126" y="48" width="12" height="76" rx="3" fill="#68462a" />
          <g className="speaker" transform="translate(46, -26)">
            <rect width="62" height="62" rx="14" fill="#3a3733" />
            <circle cx="31" cy="34" r="18" fill="#252320" stroke="#58544e" strokeWidth="2.5" />
            <circle cx="31" cy="34" r="6" fill="#4a4742" />
            <circle className="speaker-led" cx="31" cy="10" r="3.5" />
            <g className="notes" fill="#93b29c">
              <text className="note n1" x="6" y="-12" fontSize="22">
                ♪
              </text>
              <text className="note n2" x="30" y="-26" fontSize="26">
                ♫
              </text>
              <text className="note n3" x="50" y="-10" fontSize="20">
                ♪
              </text>
            </g>
          </g>
        </g>

        {/* warm room glow + dark overlay */}
        <rect className="room-glow" width="900" height="680" fill="url(#warmGlow)" pointerEvents="none" />
        <rect className="room-dim" width="900" height="680" fill="#18161a" pointerEvents="none" />
      </svg>

      <div className="home-status">
        <span className={home.lightOn ? "is-on" : ""}>灯 · {home.lightOn ? "开" : "关"}</span>
        <span className={home.curtainOpen ? "is-on" : ""}>窗帘 · {home.curtainOpen ? "拉开" : "拉上"}</span>
        <span className={home.speakerOn ? "is-on" : ""}>
          音箱 · {home.playing ? "播放中" : home.speakerOn ? "待机" : "关"}
        </span>
      </div>
    </div>
  );
}
