import { createContext, useContext } from "react";

export type DeckMode = "web" | "present" | "presenter" | "print";
export type PrintPreset = "slide" | "paper" | "handout";
export type RenderSurface = "live" | "thumb" | "print";

/** The shell a scenario entry mounts. Decided by the HTML entry, never at runtime. */
export const DeckModeContext = createContext<DeckMode>("web");

export function useDeckMode(): DeckMode {
  return useContext(DeckModeContext);
}

/**
 * Distinguishes interactive live slides, scaled previews, and static print pages.
 * Replaces the old `StepContext === Infinity` overloading.
 *
 * `thumb` covers the overview grid and the presenter's current/next previews: the slide is a
 * picture there — no footer chrome, no live probing. `live` and `print` are documents and keep
 * the running head and folio.
 */
export const RenderSurfaceContext = createContext<RenderSurface>("live");

export function useRenderSurface(): RenderSurface {
  return useContext(RenderSurfaceContext);
}

/**
 * Resolve a public asset path against Vite's `BASE_URL` so subpath deployments
 * (e.g. GitHub Pages `/ai-101-deck/`) work without broken images, logos, or audio.
 */
export function assetUrl(path: string): string {
  const base = import.meta.env.BASE_URL || "/";
  const cleanBase = base.endsWith("/") ? base : `${base}/`;
  const cleanPath = path.startsWith("/") ? path.slice(1) : path;
  return `${cleanBase}${cleanPath}`;
}
