import type { DeckMode } from "./mode";
import type { SlideDef } from "./types";

/**
 * Delivery scenarios. Every scenario is a full, independent slide set and order:
 * - `present`: the in-room talk (presenter is a view role of it, see `channelOf`)
 * - `web`: the online reading / visitor walkthrough
 * - `print`: the printable set that the PDF export drives
 */
export type DeckChannel = "web" | "present" | "print";

export function channelOf(mode: DeckMode): DeckChannel {
  return mode === "presenter" ? "present" : mode;
}

/** A catalog entry: everything a slide needs except the id that keys it. */
export type SlideBlueprint = Omit<SlideDef, "id">;

/**
 * Materialize the concrete slide list for one scenario.
 * The catalog is the single source of content; the sequence decides which pages that
 * scenario shows and in what order. Anything the sequence omits simply never renders,
 * and anything only one scenario needs is just another catalog entry.
 */
export function composeSlides<Id extends string>(
  catalog: Record<Id, SlideBlueprint>,
  sequence: readonly Id[],
): SlideDef[] {
  if (import.meta.env.DEV) {
    // A hand-maintained list can repeat an id by accident; the page would then render twice.
    const dup = sequence.find((id, i) => sequence.indexOf(id) !== i);
    if (dup) throw new Error(`composeSlides: duplicate slide id "${dup}" in sequence`);
  }
  return sequence.map((id) => ({ id, ...catalog[id] }));
}
