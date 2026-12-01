import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { Stage } from "./Stage";
import { SlideView } from "./SlideView";
import { Overview } from "./Overview";
import { RotateGate } from "./RotateGate";
import { FullscreenIcon } from "./icons";
import { useDeckNav } from "./useDeckNav";
import { useFullscreen } from "./useFullscreen";
import { useKeys } from "./useKeys";
import { useMediaQuery } from "./useMediaQuery";
import { usePhonePortrait } from "./usePhonePortrait";
import { useTouchNav } from "./useTouchNav";
import { toggleTheme } from "./theme";
import { slideEnter, slideExit } from "./motion";
import type { Section, SlideDef } from "./types";

type Props = { slides: SlideDef[]; sections: Section[] };

const COARSE_POINTER = "(hover: none) and (pointer: coarse)";

/** The audience-facing window. */
export function Deck({ slides, sections }: Props) {
  const nav = useDeckNav(slides);
  const [blank, setBlank] = useState(false);
  const [overview, setOverview] = useState(false);
  const portrait = usePhonePortrait();
  const isTouch = useMediaQuery(COARSE_POINTER);
  const fullscreen = useFullscreen();
  const [gateHidden, setGateHidden] = useState(false);
  const idle = useIdleCursor();
  const touch = useTouchNav({
    enabled: !overview,
    onSwipe: (dir) => {
      if (blank) { setBlank(false); return; }
      if (dir === 1) nav.next(); else nav.prev();
    },
    onTap: (x) => {
      if (blank) { setBlank(false); return; }
      // Left edge steps back; anywhere else moves on.
      if (x < window.innerWidth * 0.25) nav.prev(); else nav.next();
    },
  });

  useKeys((e) => {
    switch (e.key) {
      case "f": case "F":
        if (document.fullscreenElement) document.exitFullscreen();
        else document.documentElement.requestFullscreen();
        return true;
      case "d": case "D": toggleTheme(); return true;
      case "b": case "B": case ".": setBlank((b) => !b); return true; // clicker "black screen" key
      case "g": case "G": setOverview((o) => !o); return true;
      case "Escape": setOverview(false); return false;
      case "p": case "P":
        window.open(`${location.pathname}?presenter${location.hash}`, "ai-101-deck-presenter", "width=1400,height=860");
        return true;
    }
    return false;
  });

  const slide = slides[nav.index];
  const section = sections.find((s) => s.id === slide.section);

  return (
    <>
      <div className={`deck ${idle ? "cursor-hidden" : ""}`} {...touch}>
        <Stage>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={slide.id}
              className="slide"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0, transition: slideEnter }}
              exit={{ opacity: 0, transition: slideExit }}
            >
              <SlideView
                slide={slide}
                step={nav.step}
                index={nav.index}
                total={slides.length}
                section={section}
              />
            </motion.div>
          </AnimatePresence>
        </Stage>

        <AnimatePresence>
          {blank && (
            <motion.div
              className="blank"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.4 }}
            />
          )}
          {overview && (
            <Overview
              key="overview"
              slides={slides}
              sections={sections}
              current={nav.index}
              onPick={(i) => { nav.goTo(i); setOverview(false); }}
            />
          )}
        </AnimatePresence>
      </div>

      {/* Upright phones get a designed way out of the letterbox, not a broken slide. */}
      <AnimatePresence>
        {portrait && !gateHidden && (
          <RotateGate
            onDismiss={() => setGateHidden(true)}
            onFullscreen={fullscreen.supported ? () => fullscreen.enter(true) : undefined}
          />
        )}
      </AnimatePresence>
      {portrait && gateHidden && (
        <button className="rotate-nudge" onClick={() => setGateHidden(false)}>
          横屏观看
        </button>
      )}
      {/* Kept in the empty top-right corner: phones lose a lot of height to browser chrome. */}
      {isTouch && fullscreen.supported && !fullscreen.active && !blank && !overview && (
        <button className="fullscreen-chip" onClick={() => fullscreen.enter()} aria-label="全屏观看">
          <FullscreenIcon />
          全屏
        </button>
      )}
    </>
  );
}

/** Hide the mouse pointer after a couple of seconds without movement. */
function useIdleCursor(ms = 2000) {
  const [idle, setIdle] = useState(false);
  useEffect(() => {
    let t: number;
    const wake = () => {
      setIdle(false);
      clearTimeout(t);
      t = window.setTimeout(() => setIdle(true), ms);
    };
    wake();
    window.addEventListener("mousemove", wake);
    return () => { clearTimeout(t); window.removeEventListener("mousemove", wake); };
  }, [ms]);
  return idle;
}
