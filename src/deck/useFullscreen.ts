import { useCallback, useEffect, useState } from "react";

/**
 * A thin wrapper around the Fullscreen API. iPhone Safari still refuses to
 * fullscreen anything but video, while iPadOS 16.4+ and Android browsers allow
 * it — so the UI asks `supported` before offering a button that cannot work.
 */
export function useFullscreen() {
  const [active, setActive] = useState(() => !!document.fullscreenElement);
  const [supported] = useState(
    () => !!document.fullscreenEnabled && typeof document.documentElement.requestFullscreen === "function",
  );

  useEffect(() => {
    const sync = () => setActive(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);

  /**
   * Must be called from a user gesture. With `landscape`, also ask the OS to
   * rotate — this only works on browsers that implement screen orientation
   * locking (Android), and quietly does nothing elsewhere.
   */
  const enter = useCallback(
    async (landscape = false) => {
      if (!supported || document.fullscreenElement) return;
      try {
        await document.documentElement.requestFullscreen();
        if (landscape) await screen.orientation.lock("landscape");
      } catch {
        /* refused or unsupported: stay in the window */
      }
    },
    [supported],
  );

  return { active, supported, enter };
}
