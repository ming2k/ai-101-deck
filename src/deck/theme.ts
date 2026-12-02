import { useEffect, useState } from "react";
import { postSync, subscribeSync, type Theme } from "./sync";

export type { Theme };

const KEY = "ai-101-deck-theme";
const listeners = new Set<(theme: Theme) => void>();

export function getTheme(): Theme {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

export function initTheme() {
  try {
    const t = localStorage.getItem(KEY);
    if (t === "dark" || t === "light") {
      document.documentElement.dataset.theme = t;
    }
  } catch {
    /* storage unavailable: stay on light */
  }
}

function applyTheme(next: Theme, broadcast: boolean) {
  document.documentElement.dataset.theme = next;
  try {
    localStorage.setItem(KEY, next);
  } catch {
    /* ignore */
  }
  listeners.forEach((fn) => {
    fn(next);
  });
  if (broadcast) postSync({ type: "theme", theme: next });
}

/** Light is the default; dark helps in a dim room with a bright projector. */
export function toggleTheme(): Theme {
  const next: Theme = getTheme() === "dark" ? "light" : "dark";
  applyTheme(next, true);
  return next;
}

export function setTheme(next: Theme, broadcast = true) {
  applyTheme(next, broadcast);
}

/** React hook that stays in sync with local toggles and other browser windows. */
export function useTheme(): Theme {
  const [theme, setLocal] = useState<Theme>(() => getTheme());

  useEffect(() => {
    listeners.add(setLocal);
    const unsub = subscribeSync((msg) => {
      if (msg.type === "theme") {
        applyTheme(msg.theme, false);
      } else if (msg.type === "sync-state") {
        applyTheme(msg.theme, false);
      }
    });
    return () => {
      listeners.delete(setLocal);
      unsub();
    };
  }, []);

  return theme;
}
