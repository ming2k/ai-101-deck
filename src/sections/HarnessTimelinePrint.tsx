import { ERAS, HARNESS_EVENTS } from "./harnessData";

/**
 * Static, paper-native overview of the harness timeline.
 *
 * The interactive timeline (`HarnessTimelineSlide`) walks 30 milestones one keypress at a
 * time, which needs a speaker. This page carries the same information in full, so the
 * printed handout never depends on a live interaction. It lives in its own module so the
 * print bundle never pulls in the interactive component.
 */
export function HarnessTimelinePrintSlide() {
  const milestonesByEra = ERAS.map((e) => ({
    ...e,
    items: HARNESS_EVENTS.filter((item) => item.date.startsWith(e.year) && item.key),
  })).filter((e) => e.items.length > 0);

  return (
    <div className="layout layout-htl layout-htl-print">
      <header className="htl-head">
        <div>
          <p className="kicker accent">HARNESS 演进 · 2022 → 2026</p>
          <h2>四年 30 步：AI 从「会说」到「会干活」</h2>
        </div>
        <p className="htl-hint">
          <span className="htl-hint-dot is-key" /> 全景里程碑摘要（在线版可逐一点击 30 个节点）
        </p>
      </header>

      <div className="htl-print-grid">
        {milestonesByEra.map((group) => (
          <section key={group.year} className="htl-print-era">
            <div className="htl-print-era-head">
              <span className="htl-era-year tabular">{group.year}</span>
              <span className="htl-era-label">{group.label}</span>
            </div>
            <ul className="htl-print-list">
              {group.items.map((item) => (
                <li key={item.date + item.name}>
                  <div className="htl-print-item-top">
                    <span className="htl-print-date tabular">{item.date}</span>
                    <b>{item.name}</b>
                  </div>
                  <p>{item.headline}</p>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
