import { motion } from "motion/react";
import { useEffect, useRef } from "react";
import { useDialogFocus } from "./a11y";
import { ease } from "./motion";
import { SlideView } from "./SlideView";
import { Stage } from "./Stage";
import type { Section, SlideDef } from "./types";

type Props = {
  slides: SlideDef[];
  sections: Section[];
  current: number;
  onPick: (index: number) => void;
  onClose: () => void;
};

/** Grid of every slide — handy for jumping back to something during Q&A. */
export function Overview({ slides, sections, current, onPick, onClose }: Props) {
  const dialog = useDialogFocus<HTMLDivElement>(onClose);
  const currentThumb = useRef<HTMLButtonElement>(null);

  // The grid always starts at page 1, which is the wrong corner of a 30-page talk: open on
  // the page the room is looking at. Focus follows, so `Tab` continues from there too.
  useEffect(() => {
    const thumb = currentThumb.current;
    if (!thumb) return;
    thumb.scrollIntoView({ block: "center" });
    thumb.focus({ preventScroll: true });
  }, []);

  return (
    <motion.div
      ref={dialog}
      className="overview"
      role="dialog"
      aria-modal="true"
      aria-label="全部幻灯片目录"
      tabIndex={-1}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25, ease }}
    >
      {slides.map((s, i) => {
        const section = sections.find((x) => x.id === s.section);
        return (
          <button
            type="button"
            key={s.id}
            ref={i === current ? currentThumb : undefined}
            className={`thumb ${i === current ? "is-current" : ""}`}
            onClick={() => onPick(i)}
            aria-label={`第 ${i + 1} 页 · ${section?.title ?? s.id}${i === current ? "（当前页）" : ""}`}
            aria-current={i === current ? "page" : undefined}
          >
            {/* The slide is a picture here: inert keeps its inner controls out
                of the tab order and out of the button's accessible name. */}
            <div className="thumb-body" inert aria-hidden>
              <Stage>
                <SlideView
                  slide={s}
                  step={Infinity}
                  index={i}
                  total={slides.length}
                  section={section}
                  surface="thumb"
                />
              </Stage>
            </div>
            <span className="thumb-label tabular">{i + 1}</span>
          </button>
        );
      })}
    </motion.div>
  );
}
