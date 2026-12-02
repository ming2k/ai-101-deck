import { useEffect, useRef } from "react";

const FOCUSABLE = [
  "a[href]",
  "button:not(:disabled)",
  "input:not(:disabled)",
  "select:not(:disabled)",
  "textarea:not(:disabled)",
  '[tabindex]:not([tabindex="-1"])',
].join(",");

/**
 * Keyboard contract for the deck's overlays (shortcut help, slide overview,
 * rotate gate): move focus inside on open, keep `Tab` in the dialog, close on
 * `Escape`, and hand focus back to whatever opened it when it closes.
 *
 * Returning to the previous element matters for the HUD: it fades out when the
 * pointer is idle, so focus is what keeps it reachable by keyboard.
 */
export function useDialogFocus<T extends HTMLElement>(onClose: () => void) {
  const ref = useRef<T>(null);
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    const node = ref.current;
    const opener = document.activeElement as HTMLElement | null;
    if (!node) return;

    const items = () =>
      Array.from(node.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
        (el) => el.getClientRects().length > 0,
      );

    (items()[0] ?? node).focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        // Handled here so the dialog closes before the global key handler
        // falls through to blackout or the browser.
        e.stopPropagation();
        close.current();
        return;
      }
      if (e.key !== "Tab") return;
      const list = items();
      if (list.length === 0) {
        e.preventDefault();
        node.focus();
        return;
      }
      const first = list[0];
      const last = list[list.length - 1];
      const active = document.activeElement as HTMLElement | null;
      if (!active || !node.contains(active)) {
        e.preventDefault();
        first.focus();
      } else if (e.shiftKey && active === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("keydown", onKey, true);
      opener?.focus?.({ preventScroll: true });
    };
  }, []);

  return ref;
}

/** What the deck announces to a screen reader after every navigation. */
export function slideAnnouncement(
  index: number,
  total: number,
  section: string | undefined,
  step: number,
  steps: number | undefined,
): string {
  const page = `第 ${index + 1} / ${total} 页`;
  const parts = section ? [page, section] : [page];
  // Step 0 is the plain page announcement; only in-slide reveals add a step.
  if (steps && step > 0) parts.push(`第 ${Math.min(step + 1, steps)} 步 / 共 ${steps} 步`);
  return parts.join(" · ");
}
