import { useEffect, useState } from "react";
import { entryUrl } from "./entryUrls";
import type { PrintPreset } from "./mode";
import { SlideView } from "./SlideView";
import type { Section, SlideDef } from "./types";

type Props = {
  slides: SlideDef[];
  sections: Section[];
  initialPreset: PrintPreset;
};

type PresetMeta = {
  id: PrintPreset;
  label: string;
  hint: string;
  pageRule: string;
};

const PRESETS: PresetMeta[] = [
  {
    id: "slide",
    label: "电子传阅 (16:9)",
    hint: "1920×1080 无边距 · 保留暖纸底色",
    pageRule: "@page { size: 1920px 1080px; margin: 0; }",
  },
  {
    id: "paper",
    label: "纸质省墨 (A4 横)",
    hint: "A4 横向 · 纯白底色高对比度 · 适合激光打印",
    pageRule: "@page { size: 297mm 210mm; margin: 0; }",
  },
  {
    id: "handout",
    label: "演讲讲义 (A4 纵)",
    hint: "A4 纵向 · 上半页幻灯片 + 下半页讲稿备注与笔记线",
    pageRule: "@page { size: 210mm 297mm; margin: 0; }",
  },
];

declare global {
  interface Window {
    __DECK_PRINT_META__?: {
      title: string;
      preset: PrintPreset;
      totalPages: number;
      outline: { title: string; pageIndex: number }[];
    };
  }
}

export function PrintDeck({ slides, sections, initialPreset }: Props) {
  const [preset, setPreset] = useState<PrintPreset>(initialPreset);
  const [ready, setReady] = useState(false);

  const meta = PRESETS.find((p) => p.id === preset) ?? PRESETS[0];

  // Sync HTML attributes and dynamic @page rule for the active preset.
  useEffect(() => {
    document.documentElement.dataset.print = preset;
    document.documentElement.dataset.theme = "light";

    let styleEl = document.getElementById("print-page-rule") as HTMLStyleElement | null;
    if (!styleEl) {
      styleEl = document.createElement("style");
      styleEl.id = "print-page-rule";
      document.head.appendChild(styleEl);
    }
    styleEl.textContent = meta.pageRule;

    // Update URL query without reloading.
    const url = new URL(location.href);
    url.searchParams.set("print", "");
    url.searchParams.set("preset", preset);
    history.replaceState(null, "", `${url.pathname}?preset=${preset}`);

    // Publish section outline metadata for `scripts/export-pdf.mjs` bookmark injection.
    const outline: { title: string; pageIndex: number }[] = [];
    const seen = new Set<string>();
    slides.forEach((slide, i) => {
      if (!seen.has(slide.section)) {
        seen.add(slide.section);
        const sec = sections.find((s) => s.id === slide.section);
        if (sec) outline.push({ title: sec.title, pageIndex: i });
      }
    });
    window.__DECK_PRINT_META__ = {
      title: "AI，其实很简单",
      preset,
      totalPages: slides.length,
      outline,
    };

    return () => {
      delete document.documentElement.dataset.print;
      styleEl?.remove();
    };
  }, [preset, meta.pageRule, slides, sections]);

  // Wait for fonts and images to settle before enabling print.
  useEffect(() => {
    let alive = true;
    const sleep = new Promise((resolve) => setTimeout(resolve, 700));
    const images = Array.from(document.images).map((img) =>
      img.complete
        ? Promise.resolve()
        : new Promise((resolve) => {
            img.addEventListener("load", resolve, { once: true });
            img.addEventListener("error", resolve, { once: true });
          }),
    );
    void Promise.all([document.fonts.ready, sleep, ...images]).then(() => {
      if (alive) setReady(true);
    });
    return () => {
      alive = false;
    };
  }, []);

  return (
    <div className={`print-deck is-preset-${preset}`}>
      <header className="print-bar">
        <div className="print-bar-left">
          <b>{slides.length} 页</b>
          <div className="print-preset-tabs" role="tablist" aria-label="打印预设">
            {PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                role="tab"
                aria-selected={preset === p.id}
                className={preset === p.id ? "is-active" : ""}
                onClick={() => setPreset(p.id)}
              >
                {p.label}
              </button>
            ))}
          </div>
          <span className="print-bar-hint">{meta.hint}</span>
        </div>

        <div className="print-bar-right">
          <a className="print-back-link" href={entryUrl("web")}>
            返回幻灯片
          </a>
          <button type="button" className="print-go-btn" onClick={() => window.print()} disabled={!ready}>
            {ready ? "打印 / 存为 PDF" : "资源加载中…"}
          </button>
        </div>
      </header>

      <main className="print-sheet">
        {slides.map((slide, i) => {
          const section = sections.find((s) => s.id === slide.section);

          if (preset === "handout") {
            return (
              <section className="print-page is-handout" key={slide.id}>
                <div className="handout-header">
                  <span className="handout-section">{section?.title ?? "AI，其实很简单"}</span>
                  <span className="handout-title">AI，其实很简单 · 讲义</span>
                  <span className="handout-num tabular">
                    {String(i + 1).padStart(2, "0")} / {slides.length}
                  </span>
                </div>

                <div className="handout-slide-frame">
                  <div className="handout-slide-scaler">
                    <div className="print-stage">
                      <SlideView
                        slide={slide}
                        step={Infinity}
                        index={i}
                        total={slides.length}
                        section={section}
                        surface="print"
                      />
                    </div>
                  </div>
                </div>

                <div className="handout-notes-area">
                  <div className="handout-notes-label">讲稿要点与备注</div>
                  {slide.notes ? (
                    <p className="handout-notes-body">{slide.notes}</p>
                  ) : (
                    <p className="handout-notes-empty">本页无预设备注，可在下方记录现场要点。</p>
                  )}
                  <div className="handout-lines" aria-hidden>
                    <i />
                    <i />
                    <i />
                    <i />
                    <i />
                  </div>
                </div>
              </section>
            );
          }

          if (preset === "paper") {
            return (
              <section className="print-page is-paper" key={slide.id}>
                <div className="paper-slide-frame">
                  <div className="paper-slide-scaler">
                    <div className="print-stage">
                      <SlideView
                        slide={slide}
                        step={Infinity}
                        index={i}
                        total={slides.length}
                        section={section}
                        surface="print"
                      />
                    </div>
                  </div>
                </div>
              </section>
            );
          }

          return (
            <section className="print-page is-slide" key={slide.id}>
              <div className="print-stage">
                <SlideView
                  slide={slide}
                  step={Infinity}
                  index={i}
                  total={slides.length}
                  section={section}
                  surface="print"
                />
              </div>
            </section>
          );
        })}
      </main>
    </div>
  );
}
