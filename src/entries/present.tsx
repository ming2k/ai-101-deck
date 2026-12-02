import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { MotionConfig } from "motion/react";
import "@fontsource-variable/inter";
import "@fontsource-variable/source-serif-4";
import "@fontsource-variable/noto-serif-sc";
import "@fontsource-variable/noto-sans-sc";
import "../styles.css";
import { composeSlides } from "../deck/compose";
import { Deck } from "../deck/Deck";
import { DeckModeContext } from "../deck/mode";
import { isPresenterSearch } from "../deck/entryUrls";
import { Presenter } from "../deck/Presenter";
import { initTheme } from "../deck/theme";
import { sections } from "../slides/shared";
import { PRESENT_CATALOG, PRESENT_SEQUENCE } from "../slides/present";

/*
 * Scenario entry: the in-room talk. One bundle serves both windows — the audience screen
 * (`present`) and the speaker console (`presenter`), which mirror each other 1:1.
 */
initTheme();

const presenter = isPresenterSearch();
const mode = presenter ? "presenter" : "present";
document.title = presenter ? "讲者视图 · AI，其实很简单" : "演讲 · AI，其实很简单";

const slides = composeSlides(PRESENT_CATALOG, PRESENT_SEQUENCE);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <DeckModeContext.Provider value={mode}>
      <MotionConfig reducedMotion="user">
        {presenter ? (
          <Presenter slides={slides} sections={sections} />
        ) : (
          <Deck slides={slides} sections={sections} />
        )}
      </MotionConfig>
    </DeckModeContext.Provider>
  </StrictMode>,
);
