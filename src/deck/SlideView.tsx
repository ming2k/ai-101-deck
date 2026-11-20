import { motion } from "motion/react";
import { StepContext } from "./Reveal";
import type { Section, SlideDef } from "./types";
import { ease } from "./motion";

type Props = {
  slide: SlideDef;
  step: number;
  index: number;
  total: number;
  section?: Section;
};

/** One slide's content plus the quiet footer: section name, page number, progress line. */
export function SlideView({ slide, step, index, total, section }: Props) {
  return (
    <>
      <StepContext.Provider value={step}>{slide.content}</StepContext.Provider>
      {!slide.bare && (
        <footer className="chrome">
          <span>{section?.title}</span>
          <span className="tabular">
            {index + 1} / {total}
          </span>
          <i className="progress-track">
            <motion.i
              className="progress"
              initial={false}
              animate={{ scaleX: (index + 1) / total }}
              transition={{ duration: 0.6, ease }}
            />
          </i>
        </footer>
      )}
    </>
  );
}
