import { MotionConfig } from "motion/react";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/inter";
import "@fontsource-variable/source-serif-4";
import "@fontsource-variable/noto-serif-sc";
import "@fontsource-variable/noto-sans-sc";
import "../styles.css";
import { composeSlides } from "../deck/compose";
import { printPresetFromSearch } from "../deck/entryUrls";
import { DeckModeContext } from "../deck/mode";
import { PrintDeck } from "../deck/PrintDeck";
import { PRINT_CATALOG, PRINT_SEQUENCE } from "../slides/print";
import { sections } from "../slides/shared";
import { rootElement } from "./root";

/*
 * Scenario entry: the printable set that `scripts/export-pdf.mjs` drives.
 * No Deck, no Presenter, no agent demo — only the paper-native pages.
 */
const printPreset = printPresetFromSearch();
document.title = "打印与导出 · AI，其实很简单";

createRoot(rootElement()).render(
  <StrictMode>
    <DeckModeContext.Provider value="print">
      <MotionConfig reducedMotion="always">
        <PrintDeck
          slides={composeSlides(PRINT_CATALOG, PRINT_SEQUENCE)}
          sections={sections}
          initialPreset={printPreset}
        />
      </MotionConfig>
    </DeckModeContext.Provider>
  </StrictMode>,
);
