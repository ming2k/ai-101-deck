import { describe, expect, it } from "vitest";
import { BASE_PATH, DECK_CANONICAL, DECK_URL, PERSONAL_URL, SITE_ORIGIN } from "../site.config.mjs";
import { QR_CODES } from "../src/assets/qr-codes.ts";

/*
 * The published address is a contract with the physical world: the closing slide prints two
 * QR codes, and the PDFs of that page are already in people's hands. These assertions make a
 * silent drift between the build base, the canonical tags and the baked codes impossible.
 */
describe("deployment config", () => {
  it("uses a sub-path with both slashes", () => {
    expect(BASE_PATH).toMatch(/^\/[a-z0-9-]+\/$/i);
  });

  it("derives the deck URL from the origin and the base", () => {
    expect(DECK_URL).toBe(`${SITE_ORIGIN}${BASE_PATH.replace(/\/$/, "")}`);
    expect(DECK_CANONICAL).toBe(`${DECK_URL}/`);
    expect(PERSONAL_URL).toBe(`${SITE_ORIGIN}/`);
  });

  it("bakes the deck QR code for exactly this URL", () => {
    expect(QR_CODES.deck.url).toBe(DECK_URL);
  });

  it("bakes the personal-site QR code for exactly this URL", () => {
    expect(QR_CODES.site.url).toBe(PERSONAL_URL);
  });
});
