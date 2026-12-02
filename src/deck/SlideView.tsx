import { RenderSurfaceContext, type RenderSurface } from "./mode";
import { StepContext } from "./Reveal";
import type { Section, SlideDef } from "./types";

type Props = {
  slide: SlideDef;
  step: number;
  index: number;
  total: number;
  section?: Section;
  surface?: RenderSurface;
};

/** One slide's content plus the quiet footer: section name (running head) and page number (folio). */
export function SlideView({ slide, step, index, total, section, surface = "live" }: Props) {
  // A thumbnail is a picture, not a document: it is shown next to a label that already
  // carries the page number (overview grid, presenter preview), so its footer would be a
  // third copy of the same number, rendered at about five pixels tall.
  const showFooter = !slide.bare && surface !== "thumb";

  return (
    <RenderSurfaceContext.Provider value={surface}>
      <StepContext.Provider value={step}>{slide.content}</StepContext.Provider>
      {showFooter && (
        <footer className="chrome">
          <span>{section?.title}</span>
          <span className="tabular">
            {index + 1} / {total}
          </span>
        </footer>
      )}
    </RenderSurfaceContext.Provider>
  );
}
