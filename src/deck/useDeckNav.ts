import { useCallback, useEffect, useRef, useState } from "react";
import { postSync, subscribeSync } from "./sync";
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

/**
 * Resolve URL hash into a slide position: `#/<slide-id>` or `#/<slide-id>/<step>`.
 * The id is the only addressing scheme — page numbers differ per scenario, so a number is
 * simply an unknown id and lands on the first slide.
 */
function fromHash(slides: SlideDef[]): Position {
  const m = location.hash.match(/^#\/([^/]+)(?:\/(\d+))?/);
  if (!m) return { index: 0, step: 0 };
  const token = decodeURIComponent(m[1]);
  const rawStep = Number(m[2] ?? 0);

  const index = Math.max(
    0,
    slides.findIndex((s) => s.id === token),
  );

  return { index, step: clamp(rawStep, 0, slides[index]?.steps ?? 0) };
}

function resolveRemotePos(slides: SlideDef[], pos: Position, slideId?: string): Position {
  const byId = slideId ? slides.findIndex((s) => s.id === slideId) : -1;
  const index = byId !== -1 ? byId : clamp(pos.index, 0, slides.length - 1);
  return { index, step: clamp(pos.step, 0, slides[index]?.steps ?? 0) };
}

export function useDeckNav(slides: SlideDef[]) {
  const [pos, setPos] = useState<Position>(() => fromHash(slides));
  const lastRemote = useRef<Position | null>(null);

  const next = useCallback(() => setPos((p) => move(slides, p, 1)), [slides]);
  const prev = useCallback(() => setPos((p) => move(slides, p, -1)), [slides]);
  const goTo = useCallback(
    (index: number, step = 0) => setPos({ index: clamp(index, 0, slides.length - 1), step }),
    [slides],
  );

  // Reflect stable slide ID in URL hash and broadcast to peer windows.
  useEffect(() => {
    const slideId = slides[pos.index]?.id;
    const hash = slideId
      ? `#/${slideId}${pos.step ? `/${pos.step}` : ""}`
      : `#/${pos.index + 1}${pos.step ? `/${pos.step}` : ""}`;
    if (location.hash !== hash) history.replaceState(null, "", hash);
    const echo = same(lastRemote.current, pos);
    lastRemote.current = null;
    if (!echo) postSync({ type: "nav", pos, slideId });
  }, [pos, slides]);

  // Listen to browser hashchange (direct link jump or back/forward).
  useEffect(() => {
    const onHash = () => setPos(fromHash(slides));
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, [slides]);

  // Listen to peer window navigation updates (preferring stable slideId).
  useEffect(() => {
    return subscribeSync((msg) => {
      if (msg.type === "nav" || msg.type === "sync-state") {
        const resolved = resolveRemotePos(slides, msg.pos, msg.slideId);
        lastRemote.current = resolved;
        setPos(resolved);
      }
    });
  }, [slides]);

  // Arrow keys, space, and the PageUp/PageDown that most presentation clickers send.
  useKeys((e) => {
    switch (e.key) {
      case "ArrowRight":
      case "ArrowDown":
      case " ":
      case "PageDown":
      case "Enter":
        next();
        return true;
      case "ArrowLeft":
      case "ArrowUp":
      case "PageUp":
      case "Backspace":
        prev();
        return true;
      case "Home":
        goTo(0);
        return true;
      case "End":
        goTo(slides.length - 1);
        return true;
    }
    return false;
  });

  return { ...pos, next, prev, goTo };
}
