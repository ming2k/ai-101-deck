/**
 * URL helpers for the three scenario entries (`index.html`, `present.html`, `print.html`).
 *
 * There is no compatibility layer: each scenario has exactly one URL, and anything that
 * is not part of that contract is simply not read.
 */
export type DeckEntry = "web" | "present" | "print";

const ENTRY_FILES: Record<DeckEntry, string> = {
  web: "",
  present: "present.html",
  print: "print.html",
};

/** Absolute URL for an entry, honouring `VITE_BASE` sub-path deployments. */
export function entryUrl(entry: DeckEntry, opts: { search?: string; hash?: string } = {}): string {
  return `${import.meta.env.BASE_URL}${ENTRY_FILES[entry]}${opts.search ?? ""}${opts.hash ?? ""}`;
}

/** `?preset=paper` on the print entry; anything else means the 16:9 slide preset. */
export function printPresetFromSearch(search = location.search): "slide" | "paper" | "handout" {
  const preset = new URLSearchParams(search).get("preset");
  return preset === "paper" || preset === "handout" ? preset : "slide";
}

/** `?presenter` is the talk entry's only flag: it renders the speaker console. */
export function isPresenterSearch(search = location.search): boolean {
  return new URLSearchParams(search).has("presenter");
}
