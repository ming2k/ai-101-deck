import { MotionConfig } from "motion/react";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/inter";
import "@fontsource-variable/source-serif-4";
import "@fontsource-variable/noto-serif-sc";
import "@fontsource-variable/noto-sans-sc";
import "../styles.css";
import { composeSlides } from "../deck/compose";
import { Deck } from "../deck/Deck";
import { DeckModeContext } from "../deck/mode";
import { initTheme } from "../deck/theme";
import { sections } from "../slides/shared";
import { WEB_CATALOG, WEB_SEQUENCE } from "../slides/web";
import { rootElement } from "./root";

/*
 * Scenario entry: online reading / visitor walkthrough.
 * Loads only the shared + live slide code — no presenter console, no print presets.
 */
initTheme();
document.title = "AI，其实很简单";

createRoot(rootElement()).render(
  <StrictMode>
    <DeckModeContext.Provider value="web">
      <MotionConfig reducedMotion="user">
        <Deck slides={composeSlides(WEB_CATALOG, WEB_SEQUENCE)} sections={sections} />
      </MotionConfig>
    </DeckModeContext.Provider>
  </StrictMode>,
);
