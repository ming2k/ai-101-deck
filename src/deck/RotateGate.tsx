import { motion } from "motion/react";
import { useDialogFocus } from "./a11y";
import { FullscreenIcon } from "./icons";
import { ease } from "./motion";

type Props = {
  onDismiss: () => void;
  /** Omitted when the browser cannot fullscreen (iPhone Safari). */
  onFullscreen?: () => void;
};

/**
 * Shown when a phone is held upright. The deck is a fixed 16:9 canvas, so the
 * only good phone experience is landscape — and fullscreen, so browser chrome
 * stops eating the height. We never trap anyone: the skip button keeps the deck
 * reachable (and a nudge brings this back).
 */
export function RotateGate({ onDismiss, onFullscreen }: Props) {
  const gate = useDialogFocus<HTMLDivElement>(onDismiss);

  return (
    <motion.div
      ref={gate}
      className="rotate-gate"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rotate-gate-title"
      tabIndex={-1}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3, ease }}
    >
      <span className="rotate-glyph" aria-hidden />
      <p className="rotate-title" id="rotate-gate-title">
        请横屏观看
      </p>
      <p className="rotate-copy">
        {onFullscreen
          ? "这套幻灯片是 16:9 的。横屏并全屏，工具栏就不占地方了。"
          : "这套幻灯片是 16:9 的，横过来，字号才够大。"}
      </p>
      <div className="rotate-actions">
        {onFullscreen && (
          <button type="button" className="rotate-go" onClick={onFullscreen}>
            <FullscreenIcon />
            横屏全屏观看
          </button>
        )}
        <button type="button" className="rotate-skip" onClick={onDismiss}>
          仍然竖屏查看
        </button>
      </div>
    </motion.div>
  );
}
