import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { MotionConfig } from "motion/react";
import "@fontsource-variable/inter";
import "@fontsource-variable/source-serif-4";
import "@fontsource-variable/noto-serif-sc";
import "@fontsource-variable/noto-sans-sc";
import "./styles.css";
import { Deck } from "./deck/Deck";
import { Presenter } from "./deck/Presenter";
import { initTheme } from "./deck/theme";
import { sections, slides } from "./slides";

initTheme();
const isPresenter = new URLSearchParams(location.search).has("presenter");
document.title = isPresenter ? "讲者视图 · AI，其实很简单" : "AI，其实很简单";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    {/* Honors the OS "reduce motion" setting automatically. */}
    <MotionConfig reducedMotion="user">
      {isPresenter ? <Presenter slides={slides} sections={sections} /> : <Deck slides={slides} sections={sections} />}
    </MotionConfig>
  </StrictMode>,
);
