import { AnimatePresence, motion } from "motion/react";
import { type ReactNode, useId } from "react";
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

export function HomeScene({ home, animate = true }: { home: HomeState; animate?: boolean }) {
  const uid = useId();
  const ids = {
    wall: `${uid}-wall`,
    floor: `${uid}-floor`,
    sky: `${uid}-sky`,
    curtain: `${uid}-curtain`,
    warmGlow: `${uid}-warmGlow`,
    bulbGlow: `${uid}-bulbGlow`,
    softGlow: `${uid}-softGlow`,
  };

  const cls = [
    "home",
    animate ? "" : "is-static",
    home.lightOn ? "is-lit" : "is-dark",
    home.curtainOpen ? "curtains-open" : "curtains-closed",
    home.speakerOn ? "speaker-on" : "",
    home.playing ? "is-playing" : "",
  ]
    .filter(Boolean)
    .join(" ");

  const nowPlayingContent = (
    <>
      <span className="home-eq">
        <i />
        <i />
        <i />
        <i />
      </span>
      <span>
        <b>Nobody Knows</b>
        <small>Ludovico Einaudi</small>
      </span>
    </>
  );

  return (
    <div className={cls}>
      <svg className="home-svg" viewBox="0 0 900 680" role="img" aria-label="一个有灯、窗帘和音箱的温馨客厅">
        <defs>
          <linearGradient id={ids.wall} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#eadbc7" />
            <stop offset="100%" stopColor="#d8c3a8" />
          </linearGradient>
          <linearGradient id={ids.floor} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#b98a60" />
            <stop offset="100%" stopColor="#946843" />
          </linearGradient>
          <linearGradient id={ids.sky} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#7a9ec9" />
            <stop offset="48%" stopColor="#f2b47e" />
            <stop offset="100%" stopColor="#f8d9a6" />
          </linearGradient>
          <linearGradient id={ids.curtain} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#c99a6b" />
            <stop offset="28%" stopColor="#e0b98d" />
            <stop offset="52%" stopColor="#c89363" />
            <stop offset="76%" stopColor="#e4c19a" />
            <stop offset="100%" stopColor="#c69060" />
          </linearGradient>
          <radialGradient id={ids.warmGlow} cx="50%" cy="38%" r="62%">
            <stop offset="0%" stopColor="#ffc56d" stopOpacity="0.45" />
            <stop offset="55%" stopColor="#ffc56d" stopOpacity="0.12" />
            <stop offset="100%" stopColor="#ffc56d" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={ids.bulbGlow}>
            <stop offset="0%" stopColor="#ffe4a8" stopOpacity="0.9" />
            <stop offset="45%" stopColor="#ffcb70" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#ffcb70" stopOpacity="0" />
          </radialGradient>
          <filter id={ids.softGlow} x="-200%" y="-200%" width="500%" height="500%">
            <feGaussianBlur stdDeviation="12" />
          </filter>
        </defs>

        {/* wall + floor */}
        <rect width="900" height="510" fill={`url(#${ids.wall})`} />
        <rect y="510" width="900" height="170" fill={`url(#${ids.floor})`} />
        {[538, 574, 610, 646].map((y) => (
          <line key={y} x1="0" y1={y} x2="900" y2={y} stroke="#7d5536" strokeOpacity="0.28" strokeWidth="2" />
        ))}

        {/* window */}
        <g className="window">
          <rect x="76" y="72" width="348" height="326" rx="5" fill="#6f5136" />
          <rect x="84" y="80" width="332" height="310" fill={`url(#${ids.sky})`} />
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
          <rect x="84" y="72" width="166" height="322" fill={`url(#${ids.curtain})`} />
          {[110, 146, 182, 220].map((x) => (
            <path key={x} d={`M${x} 74 V392`} stroke="#a9764c" strokeOpacity="0.38" strokeWidth="5" />
          ))}
          <rect
            x="84"
            y="72"
            width="166"
            height="322"
            fill="none"
            stroke="#a9764c"
            strokeOpacity="0.4"
            strokeWidth="2"
          />
        </g>
        <g className="curtain curtain-right">
          <rect x="250" y="72" width="166" height="322" fill={`url(#${ids.curtain})`} />
          {[276, 312, 348, 384].map((x) => (
            <path key={x} d={`M${x} 74 V392`} stroke="#a9764c" strokeOpacity="0.38" strokeWidth="5" />
          ))}
          <rect
            x="250"
            y="72"
            width="166"
            height="322"
            fill="none"
            stroke="#a9764c"
            strokeOpacity="0.4"
            strokeWidth="2"
          />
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
          <circle
            className="lamp-glow-circle"
            cx="600"
            cy="276"
            r="90"
            fill={`url(#${ids.bulbGlow})`}
            filter={`url(#${ids.softGlow})`}
          />
          <circle
            className="lamp-bulb"
            cx="600"
            cy="272"
            r="17"
            fill="#8a7a65"
            filter={home.lightOn ? `url(#${ids.softGlow})` : undefined}
          />
        </g>

        {/* ambient washes */}
        <rect className="light-wash" width="900" height="680" fill={`url(#${ids.warmGlow})`} pointerEvents="none" />
        <rect className="dark-wash" width="900" height="680" fill="#0b1630" pointerEvents="none" />
      </svg>

      <div className="home-status">
        <span className={home.lightOn ? "is-on" : ""}>
          <i />灯 {home.lightOn ? "亮着" : "关着"}
        </span>
        <span className={home.curtainOpen ? "is-on" : ""}>
          <i />
          窗帘 {home.curtainOpen ? "拉开" : "拉上"}
        </span>
        <span className={home.speakerOn ? "is-on" : ""}>
          <i />
          音箱 {home.playing ? "播放中" : home.speakerOn ? "已开" : "关着"}
        </span>
      </div>

      {animate ? (
        <AnimatePresence>
          {home.playing && (
            <motion.div
              className="home-now-playing"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
            >
              {nowPlayingContent}
            </motion.div>
          )}
        </AnimatePresence>
      ) : (
        home.playing && <div className="home-now-playing">{nowPlayingContent}</div>
      )}

      <div className="home-notes" aria-hidden>
        <span>♪</span>
        <span>♫</span>
        <span>♪</span>
      </div>
    </div>
  );
}
