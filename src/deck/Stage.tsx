import { type ReactNode, useLayoutEffect, useRef, useState } from "react";

export const STAGE_W = 1920;
export const STAGE_H = 1080;

/**
 * Lays slides out on a fixed 1920×1080 canvas and scales it to fit its container.
 * Whatever projector you end up on, the slide looks exactly as it did at home.
 */
export function Stage({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setScale(Math.min(width / STAGE_W, height / STAGE_H));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div ref={ref} className={`stage-viewport ${className}`}>
      <div
        className="stage"
        style={{ width: STAGE_W, height: STAGE_H, transform: `translate(-50%, -50%) scale(${scale})` }}
      >
        {children}
      </div>
    </div>
  );
}
