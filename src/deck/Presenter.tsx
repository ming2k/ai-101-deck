import { useEffect, useState } from "react";
import { Stage } from "./Stage";
import { SlideView } from "./SlideView";
import { move, useDeckNav } from "./useDeckNav";
import { useKeys } from "./useKeys";
import type { Section, SlideDef } from "./types";

type Props = { slides: SlideDef[]; sections: Section[] };

/** Speaker window: current + next slide, notes, and a clock that knows your time budget. */
export function Presenter({ slides, sections }: Props) {
  const nav = useDeckNav(slides);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const now = useNow();

  useKeys((e) => {
    if (e.key === "t" || e.key === "T") {
      setStartedAt((s) => (s ? null : Date.now()));
      return true;
    }
    return false;
  });

  const slide = slides[nav.index];
  const nextPos = move(slides, nav, 1);
  const isLast = nextPos.index === nav.index && nextPos.step === nav.step;
  const sectionOf = (s: SlideDef) => sections.find((x) => x.id === s.section);

  // Planned window for the current section, in minutes from the start of the talk.
  const sIdx = sections.findIndex((s) => s.id === slide.section);
  const planStart = sections.slice(0, sIdx).reduce((a, s) => a + s.minutes, 0);
  const planEnd = planStart + (sections[sIdx]?.minutes ?? 0);
  const total = sections.reduce((a, s) => a + s.minutes, 0);
  const elapsedMin = startedAt ? (now - startedAt) / 60000 : 0;

  let pace = "按 T 开始计时";
  let paceClass = "";
  if (startedAt) {
    if (elapsedMin > planEnd) { pace = `比计划慢 ${fmt(elapsedMin - planEnd)}`; paceClass = "is-behind"; }
    else if (elapsedMin < planStart) pace = `比计划快 ${fmt(planStart - elapsedMin)}`;
    else pace = "进度正常";
  }

  return (
    <div className="presenter">
      <header className="presenter-bar">
        <div>
          <div className="presenter-big tabular">{fmt(elapsedMin)}</div>
          <div className="presenter-sub">计划 {total}:00</div>
        </div>
        <div>
          <div className="presenter-label">
            {sections[sIdx]?.title} · 计划 {planStart}:00–{planEnd}:00
          </div>
          <div className={`presenter-sub ${paceClass}`}>{pace}</div>
        </div>
        <div className="presenter-clock tabular">
          {new Date(now).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
        </div>
      </header>

      <main className="presenter-main">
        <section className="presenter-current">
          <div className="presenter-label">
            当前 · 第 {nav.index + 1} / {slides.length} 页
            {slide.steps ? ` · 第 ${nav.step} / ${slide.steps} 步` : ""}
          </div>
          <Stage className="framed">
            <SlideView slide={slide} step={nav.step} index={nav.index} total={slides.length} section={sectionOf(slide)} />
          </Stage>
        </section>

        <aside className="presenter-side">
          <div className="presenter-label">下一页</div>
          {isLast ? (
            <div className="framed presenter-end">已到最后一页</div>
          ) : (
            <Stage className="framed">
              <SlideView
                slide={slides[nextPos.index]}
                step={nextPos.step}
                index={nextPos.index}
                total={slides.length}
                section={sectionOf(slides[nextPos.index])}
              />
            </Stage>
          )}
          <div className="presenter-label">备注</div>
          <div className="presenter-notes">{slide.notes || "—"}</div>
        </aside>
      </main>
    </div>
  );
}

function useNow(ms = 1000) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(t);
  }, [ms]);
  return now;
}

function fmt(min: number) {
  const s = Math.max(0, Math.floor(min * 60));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
