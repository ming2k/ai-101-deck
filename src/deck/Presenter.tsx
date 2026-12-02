import { useEffect, useState } from "react";
import { SlideView } from "./SlideView";
import { Stage } from "./Stage";
import { postSync, subscribeSync } from "./sync";
import { toggleTheme, useTheme } from "./theme";
import type { Section, SlideDef } from "./types";
import { move, useDeckNav } from "./useDeckNav";
import { useKeys } from "./useKeys";
import { useWakeLock } from "./useWakeLock";

type Props = { slides: SlideDef[]; sections: Section[] };

const NOTE_SIZE_KEY = "ai-101-deck-note-size";

function readNoteSize(): number {
  try {
    const raw = Number(localStorage.getItem(NOTE_SIZE_KEY));
    if (Number.isFinite(raw) && raw >= 14 && raw <= 32) return raw;
  } catch {
    /* ignore */
  }
  return 18;
}

/** Speaker window: current + next slide, notes, remote controls, and pacing timer. */
export function Presenter({ slides, sections }: Props) {
  const nav = useDeckNav(slides);
  const theme = useTheme();
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [blank, setBlank] = useState(false);
  const [noteSize, setNoteSize] = useState<number>(readNoteSize);
  const now = useNow();

  useWakeLock(true);

  const toggleBlank = () => {
    setBlank((prev) => {
      const next = !prev;
      postSync({ type: "blank", blank: next });
      return next;
    });
  };

  const adjustNoteSize = (delta: number) => {
    setNoteSize((prev) => {
      const next = Math.max(14, Math.min(32, prev + delta));
      try {
        localStorage.setItem(NOTE_SIZE_KEY, String(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  };

  useEffect(() => {
    const unsub = subscribeSync((msg) => {
      if (msg.type === "blank") setBlank(msg.blank);
      else if (msg.type === "sync-state") setBlank(msg.blank);
    });
    // Ask the audience window for its current position, blank, and theme state.
    postSync({ type: "sync-request" });
    return unsub;
  }, []);

  useKeys((e) => {
    switch (e.key) {
      case "t":
      case "T":
        setStartedAt((s) => (s ? null : Date.now()));
        return true;
      case "b":
      case "B":
      case ".":
        toggleBlank();
        return true;
      case "d":
      case "D":
        toggleTheme();
        return true;
      case "+":
      case "=":
        adjustNoteSize(2);
        return true;
      case "-":
      case "_":
        adjustNoteSize(-2);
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
    if (elapsedMin > planEnd) {
      pace = `比计划慢 ${fmt(elapsedMin - planEnd)}`;
      paceClass = "is-behind";
    } else if (elapsedMin < planStart) pace = `比计划快 ${fmt(planStart - elapsedMin)}`;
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

        <div className="presenter-actions">
          <button
            type="button"
            className={`presenter-btn ${startedAt ? "is-active" : ""}`}
            onClick={() => setStartedAt((s) => (s ? null : Date.now()))}
            title="开始 / 重置计时 (T)"
          >
            {startedAt ? "重置计时" : "开始计时"}
          </button>
          <button
            type="button"
            className={`presenter-btn ${blank ? "is-warn" : ""}`}
            onClick={toggleBlank}
            title="切换观众屏黑屏 (B)"
          >
            {blank ? "恢复画面" : "黑屏"}
          </button>
          <button type="button" className="presenter-btn" onClick={() => toggleTheme()} title="同步切换深浅色 (D)">
            {theme === "dark" ? "切浅色" : "切深色"}
          </button>
          <div className="presenter-nav-group">
            <button type="button" className="presenter-btn" onClick={nav.prev} title="上一步 (←)">
              ←
            </button>
            <button type="button" className="presenter-btn" onClick={nav.next} title="下一步 (→)">
              →
            </button>
          </div>
        </div>

        <div className="presenter-clock tabular">
          {new Date(now).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
        </div>
      </header>

      {blank && <div className="presenter-blank-banner">观众屏当前处于黑屏状态 · 按 B 或点击「恢复画面」继续</div>}

      <main className="presenter-main">
        <section className="presenter-current">
          <div className="presenter-label">
            当前 · 第 {nav.index + 1} / {slides.length} 页{slide.steps ? ` · 第 ${nav.step} / ${slide.steps} 步` : ""}
          </div>
          <Stage className="framed">
            <SlideView
              slide={slide}
              step={nav.step}
              index={nav.index}
              total={slides.length}
              section={sectionOf(slide)}
              surface="thumb"
            />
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
                surface="thumb"
              />
            </Stage>
          )}
          <div className="presenter-notes-head">
            <span className="presenter-label">备注</span>
            <div className="presenter-font-controls">
              <button type="button" onClick={() => adjustNoteSize(-2)} title="缩小备注字号 (-)">
                A-
              </button>
              <button type="button" onClick={() => adjustNoteSize(2)} title="放大备注字号 (+)">
                A+
              </button>
            </div>
          </div>
          <div className="presenter-notes" style={{ fontSize: `${noteSize}px` }}>
            {slide.notes || "—"}
          </div>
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
