/**
 * The mount point, or a clear failure.
 *
 * `document.getElementById("root")!` turns a wrong HTML template into `Cannot read properties
 * of null` somewhere inside React, which is a miserable thing to debug after a build. This says
 * what is actually missing, at the moment it is missing.
 */
export function rootElement(id = "root"): HTMLElement {
  const el = document.getElementById(id);
  if (!el) {
    throw new Error(`Missing #${id} in the entry HTML — every scenario entry needs <div id="${id}"></div>.`);
  }
  return el;
}
