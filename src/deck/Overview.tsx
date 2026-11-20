import { motion } from "motion/react";
import { Stage } from "./Stage";
import { SlideView } from "./SlideView";
import type { Section, SlideDef } from "./types";
import { ease } from "./motion";

type Props = {
  slides: SlideDef[];
  sections: Section[];
  current: number;
  onPick: (index: number) => void;
};

/** Grid of every slide — handy for jumping back to something during Q&A. */
export function Overview({ slides, sections, current, onPick }: Props) {
  return (
    <motion.div
      className="overview"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25, ease }}
    >
      {slides.map((s, i) => (
        <button
          key={s.id}
          className={`thumb ${i === current ? "is-current" : ""}`}
          onClick={() => onPick(i)}
        >
          <Stage>
            <SlideView
              slide={s}
              step={Infinity}
              index={i}
              total={slides.length}
              section={sections.find((x) => x.id === s.section)}
            />
          </Stage>
          <span className="thumb-label tabular">{i + 1}</span>
        </button>
      ))}
    </motion.div>
  );
}
