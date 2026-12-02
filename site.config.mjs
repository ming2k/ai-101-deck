/**
 * Where the deck is published — the single source of truth.
 *
 * Four things must agree on this address and they used to be edited in four places:
 * the Vite `base` (asset URLs), the canonical/OG tags in `index.html`, the baked QR codes,
 * and the deployment docs. Change it here, then run `npm run qr && npm run pdf:all`.
 *
 * The deck is mounted as a sub-path of the speaker's site, so the path segment is part of
 * the published contract: absolute asset URLs (`/ai-101-deck/assets/…`) keep working whether
 * a visitor arrives at `…/ai-101-deck` or `…/ai-101-deck/`. A relative base would break the
 * no-trailing-slash form the printed QR codes use.
 */
export const SITE_ORIGIN = "https://hihusky.com";

/** Public sub-path, always leading and trailing slash. Used as Vite `base`. */
export const BASE_PATH = "/ai-101-deck/";

/** Address printed on the sign-off page. No trailing slash: it is what the QR encodes. */
export const DECK_URL = `${SITE_ORIGIN}${BASE_PATH.replace(/\/$/, "")}`;

/** Canonical form for `<link rel="canonical">` / `og:url`. */
export const DECK_CANONICAL = `${DECK_URL}/`;

/**
 * Social preview card, baked from the deck's own title slide by `npm run og`.
 *
 * Absolute, because a scraper resolves `og:image` against its own document, not against the
 * page it came from; and derived from the mount path so a moved deck cannot keep advertising
 * the old one.
 */
export const DECK_OG_IMAGE = `${DECK_CANONICAL}images/og-card.png`;

/** The speaker's personal site, paired with the deck in the closing QR pair. */
export const PERSONAL_URL = `${SITE_ORIGIN}/`;
