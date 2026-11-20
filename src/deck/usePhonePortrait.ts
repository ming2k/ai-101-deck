import { useMediaQuery } from "./useMediaQuery";

/**
 * A hand-held screen held upright. The 16:9 stage still "fits" there, but it
 * shrinks to about a fifth of its size, which is not a slide anyone can read.
 * Narrow desktop windows report hover/pointer fine, and portrait tablets are
 * wide enough to show the slide, so both are left alone.
 */
const QUERY = "(orientation: portrait) and (hover: none) and (pointer: coarse) and (max-width: 600px)";

export const usePhonePortrait = () => useMediaQuery(QUERY);
