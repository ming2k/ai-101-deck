import { useCallback, useEffect, useRef, useState } from "react";
import type { Position, SlideDef } from "./types";
import { useKeys } from "./useKeys";

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
const same = (a: Position | null, b: Position) => !!a && a.index === b.index && a.step === b.step;

/** Pure step function: where does "next" / "prev" land from a position? */
export function move(slides: SlideDef[], p: Position, dir: 1 | -1): Position {
  const steps = (i: number) => slides[i]?.steps ?? 0;
  if (dir === 1) {
    if (p.step < steps(p.index)) return { index: p.index, step: p.step + 1 };
    if (p.index < slides.length - 1) return { index: p.index + 1, step: 0 };
  } else {
    if (p.step > 0) return { index: p.index, step: p.step - 1 };
    if (p.index > 0) return { index: p.index - 1, step: steps(p.index - 1) };
  }
  return p;
}

function fromHash(slides: SlideDef[]): Position {
  const m = location.hash.match(/^#\/(\d+)(?:\/(\d+))?/);
  if (!m) return { index: 0, step: 0 };
  const index = clamp(Number(m[1]) - 1, 0, slides.length - 1);
  return { index, step: clamp(Number(m[2] ?? 0), 0, slides[index].steps ?? 0) };
}

// Keeps the audience window and the presenter window on the same slide.
const channel = typeof BroadcastChannel !== "undefined" ? new BroadcastChannel("ai-101-deck") : null;

export function useDeckNav(slides: SlideDef[]) {
  const [pos, setPos] = useState<Position>(() => fromHash(slides));
  const lastRemote = useRef<Position | null>(null);

  const next = useCallback(() => setPos((p) => move(slides, p, 1)), [slides]);
  const prev = useCallback(() => setPos((p) => move(slides, p, -1)), [slides]);
  const goTo = useCallback(
    (index: number, step = 0) => setPos({ index: clamp(index, 0, slides.length - 1), step }),
    [slides],
  );

  // Reflect position in the URL (so a reload keeps your place) and tell the other window.
  useEffect(() => {
    const hash = `#/${pos.index + 1}${pos.step ? `/${pos.step}` : ""}`;
    if (location.hash !== hash) history.replaceState(null, "", hash);
    const echo = same(lastRemote.current, pos);
    lastRemote.current = null;
    if (!echo) channel?.postMessage(pos);
  }, [pos]);

  useEffect(() => {
    if (!channel) return;
    const onMsg = (e: MessageEvent<Position>) => {
      lastRemote.current = e.data;
      setPos(e.data);
    };
    channel.addEventListener("message", onMsg);
    return () => channel.removeEventListener("message", onMsg);
  }, []);

  // Arrow keys, space, and the PageUp/PageDown that most presentation clickers send.
  useKeys((e) => {
    switch (e.key) {
      case "ArrowRight": case "ArrowDown": case " ": case "PageDown": case "Enter":
        next(); return true;
      case "ArrowLeft": case "ArrowUp": case "PageUp": case "Backspace":
        prev(); return true;
      case "Home": goTo(0); return true;
      case "End": goTo(slides.length - 1); return true;
    }
    return false;
  });

  return { ...pos, next, prev, goTo };
}
