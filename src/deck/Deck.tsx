import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { slideAnnouncement } from "./a11y";
import { entryUrl } from "./entryUrls";
import { FullscreenIcon } from "./icons";
import { useDeckMode } from "./mode";
import { slideEnter, slideExit } from "./motion";
import { Overview } from "./Overview";
import { RotateGate } from "./RotateGate";
import { SlideView } from "./SlideView";
import { Stage } from "./Stage";
import { postSync, subscribeSync } from "./sync";
import { getTheme, toggleTheme, useTheme } from "./theme";
import type { Section, SlideDef } from "./types";
import { useDeckNav } from "./useDeckNav";
import { useFullscreen } from "./useFullscreen";
import { useKeys } from "./useKeys";
import { useMediaQuery } from "./useMediaQuery";
import { usePhonePortrait } from "./usePhonePortrait";
import { useTouchNav } from "./useTouchNav";
import { useWakeLock } from "./useWakeLock";
import { ShortcutHelpModal, WebHud } from "./WebHud";

type Props = { slides: SlideDef[]; sections: Section[] };

const COARSE_POINTER = "(hover: none) and (pointer: coarse)";

/** The audience-facing window (supports both online web mode and clean live presentation mode). */
export function Deck({ slides, sections }: Props) {
  const mode = useDeckMode();
  const isPresent = mode === "present";
  const nav = useDeckNav(slides);
  const theme = useTheme();
  const [blank, setBlank] = useState(false);
  const [overview, setOverview] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [hudEnabled, setHudEnabled] = useState(!isPresent);
  const portrait = usePhonePortrait();
  const isTouch = useMediaQuery(COARSE_POINTER);
  const fullscreen = useFullscreen();
  const [gateHidden, setGateHidden] = useState(false);
  const idle = useIdleCursor(isPresent ? 2000 : 2800);

  // Keep latest state in refs so sync-request responses are always fresh.
  const navRef = useRef({ index: nav.index, step: nav.step, slideId: slides[nav.index]?.id });
  navRef.current = { index: nav.index, step: nav.step, slideId: slides[nav.index]?.id };
  const blankRef = useRef(blank);
  blankRef.current = blank;

  useWakeLock(isPresent || fullscreen.active);

  const toggleBlank = () => {
    setBlank((prev) => {
      const next = !prev;
      postSync({ type: "blank", blank: next });
      return next;
    });
  };

  useEffect(() => {
    return subscribeSync((msg) => {
      if (msg.type === "blank") {
        setBlank(msg.blank);
      } else if (msg.type === "sync-request") {
        postSync({
          type: "sync-state",
          pos: { index: navRef.current.index, step: navRef.current.step },
          slideId: navRef.current.slideId,
          blank: blankRef.current,
          theme: getTheme(),
        });
      }
    });
  }, []);

  const openPresenter = () => {
    window.open(
      entryUrl("present", { search: "?presenter", hash: location.hash }),
      "ai-101-deck-presenter",
      "width=1400,height=860",
    );
  };

  const toggleFullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void document.documentElement.requestFullscreen();
  };

  const touch = useTouchNav({
    enabled: !overview && !showHelp,
    onSwipe: (dir) => {
      if (blank) {
        toggleBlank();
        return;
      }
      if (dir === 1) nav.next();
      else nav.prev();
    },
    onTap: (x) => {
      if (blank) {
        toggleBlank();
        return;
      }
      if (x < window.innerWidth * 0.25) nav.prev();
      else nav.next();
    },
  });

  useKeys((e) => {
    switch (e.key) {
      case "f":
      case "F":
        toggleFullscreen();
        return true;
      case "d":
      case "D":
        toggleTheme();
        return true;
      case "b":
      case "B":
      case ".":
        toggleBlank();
        return true;
      case "g":
      case "G":
        setShowHelp(false);
        setOverview((o) => !o);
        return true;
      case "h":
      case "H":
        setHudEnabled((v) => !v);
        return true;
      case "?":
        setOverview(false);
        setShowHelp((v) => !v);
        return true;
      case "Escape":
        if (showHelp) {
          setShowHelp(false);
          return true;
        }
        if (overview) {
          setOverview(false);
          return true;
        }
        if (blank) {
          toggleBlank();
          return true;
        }
        return false;
      case "p":
      case "P":
        // The speaker console is part of the talk entry; the reading entry never links to it.
        if (!isPresent) return false;
        openPresenter();
        return true;
    }
    return false;
  });

  const slide = slides[nav.index];
  const section = sections.find((s) => s.id === slide.section);
  const reduced = useReducedMotion();
  const deckClass = ["deck", mode === "web" ? "is-web" : "is-present", isPresent && idle ? "cursor-hidden" : ""]
    .filter(Boolean)
    .join(" ");

  return (
    <>
      {/* Screen readers get a running position; the canvas itself is decorative markup. */}
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {blank ? "黑屏" : slideAnnouncement(nav.index, slides.length, section?.title, nav.step, slide.steps)}
      </div>

      <div className={deckClass} {...touch}>
        <Stage>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={slide.id}
              className="slide"
              initial={{ opacity: 0, y: reduced ? 0 : 8 }}
              animate={{ opacity: 1, y: 0, transition: slideEnter }}
              exit={{ opacity: 0, transition: slideExit }}
            >
              <SlideView
                slide={slide}
                step={nav.step}
                index={nav.index}
                total={slides.length}
                section={section}
                surface="live"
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
              onPick={(i) => {
                nav.goTo(i);
                setOverview(false);
              }}
              onClose={() => setOverview(false)}
            />
          )}
        </AnimatePresence>

        {hudEnabled && !blank && !overview && !portrait && (
          <WebHud
            index={nav.index}
            total={slides.length}
            visible={!idle || isTouch}
            theme={theme}
            fullscreenActive={fullscreen.active}
            fullscreenSupported={fullscreen.supported}
            isTouch={isTouch}
            helpOpen={showHelp}
            onPrev={nav.prev}
            onNext={nav.next}
            onOverview={() => setOverview(true)}
            onToggleTheme={() => toggleTheme()}
            onToggleFullscreen={toggleFullscreen}
            printHref={entryUrl("print")}
            onToggleHelp={() => setShowHelp((v) => !v)}
          />
        )}

        {showHelp && <ShortcutHelpModal onClose={() => setShowHelp(false)} />}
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
        <button type="button" className="rotate-nudge" onClick={() => setGateHidden(false)}>
          横屏观看
        </button>
      )}
      {isTouch && fullscreen.supported && !fullscreen.active && !blank && !overview && (
        <button type="button" className="fullscreen-chip" onClick={() => fullscreen.enter()} aria-label="全屏观看">
          <FullscreenIcon />
          全屏
        </button>
      )}
    </>
  );
}

/** Hide the mouse pointer / HUD after a couple of seconds without movement. */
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
    window.addEventListener("pointerdown", wake);
    return () => {
      clearTimeout(t);
      window.removeEventListener("mousemove", wake);
      window.removeEventListener("pointerdown", wake);
    };
  }, [ms]);
  return idle;
}
