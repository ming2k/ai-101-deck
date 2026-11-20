import { useRef, type PointerEvent as ReactPointerEvent } from "react";

type Options = {
  /** Off while the overview or another layer owns the screen. */
  enabled: boolean;
  /** 1 = forward, -1 = back. */
  onSwipe: (direction: 1 | -1) => void;
  /** A tap that did not turn into a swipe. `x` is in viewport pixels. */
  onTap: (x: number) => void;
};

const SWIPE_DISTANCE = 56;
const TAP_SLOP = 12;

/**
 * Touch gestures for the audience window: swipe sideways to change slides, tap
 * to move on. Mouse input is ignored so a presenter can still click around
 * without skipping anything.
 */
export function useTouchNav({ enabled, onSwipe, onTap }: Options) {
  const start = useRef<{ x: number; y: number; at: number } | null>(null);

  return {
    onPointerDown(e: ReactPointerEvent<HTMLDivElement>) {
      if (!enabled || e.pointerType === "mouse") return;
      start.current = { x: e.clientX, y: e.clientY, at: e.timeStamp };
    },

    onPointerUp(e: ReactPointerEvent<HTMLDivElement>) {
      const from = start.current;
      start.current = null;
      if (!from || !enabled || e.pointerType === "mouse") return;

      const dx = e.clientX - from.x;
      const dy = e.clientY - from.y;

      if (Math.abs(dx) > SWIPE_DISTANCE && Math.abs(dx) > Math.abs(dy) * 1.2) {
        onSwipe(dx < 0 ? 1 : -1);
        return;
      }

      if (Math.abs(dx) < TAP_SLOP && Math.abs(dy) < TAP_SLOP && e.timeStamp - from.at < 500) {
        onTap(e.clientX);
      }
    },

    onPointerCancel() {
      start.current = null;
    },
  };
}
