import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { MotionConfig } from "motion/react";
import "@fontsource-variable/inter";
import "@fontsource-variable/source-serif-4";
import "@fontsource-variable/noto-serif-sc";
import "@fontsource-variable/noto-sans-sc";
import "../styles.css";
import { composeSlides } from "../deck/compose";
import { DeckModeContext } from "../deck/mode";
import { printPresetFromSearch } from "../deck/entryUrls";
import { PrintDeck } from "../deck/PrintDeck";
import { sections } from "../slides/shared";
import { PRINT_CATALOG, PRINT_SEQUENCE } from "../slides/print";

/*
 * Scenario entry: the printable set that `scripts/export-pdf.mjs` drives.
 * No Deck, no Presenter, no agent demo — only the paper-native pages.
 */
const printPreset = printPresetFromSearch();
document.title = "打印与导出 · AI，其实很简单";

createRoot(document.getElementById("root")!).render(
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
