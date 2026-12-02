import type { ReactNode } from "react";
import { Reveal } from "../deck/Reveal";

/*
 * A small set of layouts. Each slide should say one thing.
 * When a layout reveals items one at a time, set `steps` on the slide to the item count.
 */

export function Title({ kicker, title, subtitle }: { kicker?: string; title: ReactNode; subtitle?: ReactNode }) {
  return (
    <div className="layout layout-title">
      {kicker && <p className="kicker">{kicker}</p>}
      <h1>{title}</h1>
      {subtitle && <p className="lede">{subtitle}</p>}
    </div>
  );
}

export function SectionTitle({
  number,
  title,
  intro,
  eyebrow,
}: {
  number: number;
  title: ReactNode;
  intro?: ReactNode;
  /** Small English label above the title, e.g. "WHAT IS AI". */
  eyebrow?: string;
}) {
  return (
    <div className="layout layout-section">
      <div className="section-meta">
        <span className="section-number tabular">{String(number).padStart(2, "0")}</span>
        {eyebrow && <span className="section-eyebrow">{eyebrow}</span>}
      </div>
      <h1>{title}</h1>
      {intro && <p className="lede">{intro}</p>}
    </div>
  );
}

/** One big sentence. The most useful slide type for a beginner audience. */
export function Statement({ children, note }: { children: ReactNode; note?: ReactNode }) {
  return (
    <div className="layout layout-statement">
      <p className="statement">{children}</p>
      {note && <p className="statement-note">{note}</p>}
    </div>
  );
}

/** A short list. Reveals one item per step unless `reveal={false}`. Keep it to 3–4 items. */
export function Points({
  kicker,
  title,
  items,
  reveal = true,
}: {
  kicker?: string;
  title: ReactNode;
  items: ReactNode[];
  reveal?: boolean;
}) {
  return (
    <div className="layout layout-points">
      {kicker && <p className="kicker">{kicker}</p>}
      <h2>{title}</h2>
      <ol className="points">
        {items.map((item, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: static prop array: fixed for the life of the slide
          <li key={i}>
            <Reveal at={reveal ? i + 1 : 0} className="point">
              <span className="point-num tabular">{i + 1}</span>
              <span>{item}</span>
            </Reveal>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** Side-by-side comparison. The right side appears on step 1 unless `reveal={false}`. */
export function Compare({
  title,
  left,
  right,
  reveal = true,
}: {
  title?: ReactNode;
  left: { label: string; body: ReactNode };
  right: { label: string; body: ReactNode };
  reveal?: boolean;
}) {
  return (
    <div className="layout layout-compare">
      {title && <h2>{title}</h2>}
      <div className="compare">
        <div className="compare-col">
          <p className="kicker">{left.label}</p>
          <p className="compare-body">{left.body}</p>
        </div>
        <Reveal at={reveal ? 1 : 0} className="compare-col compare-right">
          <p className="kicker accent">{right.label}</p>
          <p className="compare-body">{right.body}</p>
        </Reveal>
      </div>
    </div>
  );
}

/** A simple left-to-right process. Each box after the first appears on its own step. */
export function Flow({ title, steps, reveal = true }: { title?: ReactNode; steps: ReactNode[]; reveal?: boolean }) {
  return (
    <div className="layout layout-flow">
      {title && <h2>{title}</h2>}
      <div className="flow" style={{ gridTemplateColumns: steps.map(() => "1fr").join(" auto ") }}>
        {steps.flatMap((s, i) => [
          i > 0 && (
            // biome-ignore lint/suspicious/noArrayIndexKey: fixed per-slide flow: same steps every render
            <Reveal key={`a${i}`} at={reveal ? i : 0} className="flow-arrow-wrap">
              <Arrow />
            </Reveal>
          ),
          // biome-ignore lint/suspicious/noArrayIndexKey: fixed per-slide flow: same steps every render
          <Reveal key={i} at={reveal ? i : 0} className="flow-box">
            {s}
          </Reveal>,
        ])}
      </div>
    </div>
  );
}

/** Stand-in for a photo, screenshot, or live demo. Swap the box for an <img> when ready. */
export function Placeholder({ title, label, hint }: { title?: ReactNode; label: string; hint?: string }) {
  return (
    <div className="layout layout-placeholder">
      {title && <h2>{title}</h2>}
      <div className="placeholder">
        <span>{label}</span>
        {hint && <small>{hint}</small>}
      </div>
    </div>
  );
}

function Arrow() {
  return (
    <svg className="flow-arrow" viewBox="0 0 64 16" aria-hidden>
      <path d="M0 8h60M52 2l8 6-8 6" fill="none" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}
