import { AnimatePresence, motion } from "motion/react";
import { type PointerEvent, useContext, useState } from "react";
import { useRenderSurface } from "../deck/mode";
import { ease } from "../deck/motion";
import { StepContext } from "../deck/Reveal";
import { ERAS, eraAt, HARNESS_EVENTS, N, xOf } from "./harnessData";

export function HarnessTimelineSlide() {
  const step = useContext(StepContext);
  const surface = useRenderSurface();
  const isThumb = surface === "thumb";
  const stepIdx = isThumb ? 0 : Math.min(step, N - 1);
  // A click overrides the clicker until the next step change.
  const [picked, setPicked] = useState<{ idx: number; atStep: number } | null>(null);
  const active = picked && picked.atStep === step ? picked.idx : stepIdx;
  const ev = HARNESS_EVENTS[active];
  const era = eraAt(active);
  const pick = (i: number) => setPicked({ idx: Math.max(0, Math.min(N - 1, i)), atStep: step });
  const stop = (e: PointerEvent) => e.stopPropagation();

  return (
    <div className="layout layout-htl">
      <header className="htl-head">
        <div>
          <p className="kicker accent">HARNESS 演进 · 2022 → 2026</p>
          <h2>四年 30 步：AI 从「会说」到「会干活」</h2>
        </div>
        <p className="htl-hint">
          <span className="htl-hint-dot is-key" /> 里程碑
          <span className="htl-hint-sep" />
          翻页键逐个前进，也可直接点圆点
        </p>
      </header>

      <div className="htl-track" onPointerDown={stop} onPointerUp={stop}>
        {ERAS.map((e) => (
          <div
            key={e.year}
            className={`htl-era ${e.year === era.year ? "is-current" : ""}`}
            style={{ left: `${(e.first / N) * 100}%`, width: `${(e.count / N) * 100}%` }}
          >
            <span className="htl-era-year tabular">{e.year}</span>
            <span className="htl-era-label">{e.label}</span>
          </div>
        ))}

        <div className="htl-line" />
        <motion.div
          className="htl-line-fill"
          initial={false}
          animate={{ width: `${xOf(active)}%` }}
          transition={{ duration: 0.45, ease }}
        />

        {HARNESS_EVENTS.map((e, i) => {
          const state = i === active ? "is-active" : i < active ? "is-past" : "is-future";
          return (
            <button
              // biome-ignore lint/suspicious/noArrayIndexKey: fixed timeline: never reordered or filtered at runtime
              key={i}
              type="button"
              className={`htl-node ${state} ${e.key ? "is-key" : ""} ${i % 2 ? "is-below" : "is-above"}`}
              style={{ left: `${xOf(i)}%` }}
              onClick={() => pick(i)}
              aria-label={`${e.date} ${e.name}`}
            >
              <span className="htl-node-label">{e.short}</span>
              <span className="htl-dot" />
            </button>
          );
        })}
      </div>

      <div className="htl-panel" onPointerDown={stop} onPointerUp={stop}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={active}
            className="htl-panel-inner"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22, ease }}
          >
            <div className="htl-intro">
              <div className="htl-meta">
                <span className="htl-date tabular">{ev.date}</span>
                <span className="htl-kind">{ev.kind}</span>
                {ev.key && <span className="htl-kind is-key">里程碑</span>}
                <span className="htl-era-chip">
                  {era.year} · {era.label}
                </span>
              </div>
              <h3 className="htl-name">{ev.name}</h3>
              <p className="htl-headline">{ev.headline}</p>
              <div className="htl-nav">
                <button type="button" disabled={active === 0} onClick={() => pick(active - 1)}>
                  ← 上一个
                </button>
                <span className="tabular">
                  {String(active + 1).padStart(2, "0")} / {N}
                </span>
                <button type="button" disabled={active === N - 1} onClick={() => pick(active + 1)}>
                  下一个 →
                </button>
              </div>
            </div>

            <dl className="htl-facts">
              <div className="htl-fact">
                <dt>它做了什么</dt>
                <dd>{ev.what}</dd>
              </div>
              <div className="htl-fact">
                <dt>为什么重要</dt>
                <dd>{ev.why}</dd>
              </div>
              <div className="htl-fact is-next">
                <dt>还差什么</dt>
                <dd>{ev.next}</dd>
              </div>
            </dl>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
