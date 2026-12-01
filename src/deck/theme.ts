const KEY = "ai-101-deck-theme";

export function initTheme() {
  try {
    const t = localStorage.getItem(KEY);
    if (t) document.documentElement.dataset.theme = t;
  } catch { /* storage unavailable: stay on light */ }
}

/** Light is the default; dark helps in a dim room with a bright projector. */
export function toggleTheme() {
  setTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark");
}

export function setTheme(next: "light" | "dark") {
  document.documentElement.dataset.theme = next;
  try { localStorage.setItem(KEY, next); } catch { /* ignore */ }
}
