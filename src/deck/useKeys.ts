import { useEffect, useRef } from "react";

/** Controls whose own activation keys must never be stolen by deck navigation. */
const CONTROL_SELECTOR = "button, a[href], [role='button'], [role='tab'], summary";

/** Global keydown listener. Return true from the handler to mark the key as handled. */
export function useKeys(handler: (e: KeyboardEvent) => boolean) {
  const ref = useRef(handler);
  ref.current = handler;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return; // leave browser shortcuts alone
      const t = e.target as HTMLElement | null;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      // Enter / Space belong to whatever control has focus, so activating a HUD
      // or agent-panel button never pages the deck instead.
      const activation = e.key === "Enter" || e.key === " " || e.key === "Spacebar";
      if (activation && t instanceof Element && t.closest(CONTROL_SELECTOR)) return;
      if (ref.current(e)) e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
}
