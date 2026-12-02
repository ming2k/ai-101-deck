import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { DECK_CANONICAL, DECK_OG_IMAGE } from "../site.config.mjs";
import { deckMetaTokens } from "../vite.config.ts";

/*
 * The social card is the deck's only appearance outside its own URL: it is what a shared link
 * looks like in Slack, X, WeChat and iMessage. Two things break it silently — a card whose
 * dimensions a scraper rejects, and an `og:image` that points somewhere nothing is served — and
 * neither shows up in a terminal. These assertions make both failures local.
 */

const ENTRIES = ["index.html", "present.html", "print.html"];

/** IHDR is the first chunk after the 8-byte signature: width and height are big-endian u32. */
function pngSize(path: string) {
  const png = readFileSync(path);
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  expect(png.subarray(0, 8).equals(signature), `${path} must be a PNG`).toBe(true);
  return { width: png.readUInt32BE(16), height: png.readUInt32BE(20) };
}

describe("social preview card", () => {
  it("is served from the deployment's own mount path", () => {
    expect(DECK_OG_IMAGE).toBe(`${DECK_CANONICAL}images/og-card.png`);
    expect(DECK_OG_IMAGE.startsWith("https://")).toBe(true);
  });

  it("exists in public/, because public/ is what the build copies", () => {
    expect(pngSize("public/images/og-card.png")).toEqual({ width: 1200, height: 630 });
  });

  it("advertises itself with the size and alt text scrapers want", () => {
    const html = readFileSync("index.html", "utf8");
    expect(html).toContain('property="og:image" content="%DECK_OG_IMAGE%"');
    expect(html).toContain('property="og:image:width" content="1200"');
    expect(html).toContain('property="og:image:height" content="630"');
    expect(html).toContain('property="og:image:alt"');
    // `summary` would render a 120px thumbnail: the card would be unreadable.
    expect(html).toContain('name="twitter:card" content="summary_large_image"');
    expect(html).toContain('name="twitter:image" content="%DECK_OG_IMAGE%"');
  });
});

describe("HTML placeholders", () => {
  const tokens = deckMetaTokens();

  it("fills every %DECK_*% placeholder an entry contains", () => {
    for (const entry of ENTRIES) {
      const html = readFileSync(entry, "utf8");
      const used = new Set(html.match(/%DECK_[A-Z_]+%/g) ?? []);
      for (const token of used) {
        // An unmapped token ships as a literal `%DECK_…%` in a meta tag nobody reads.
        expect(Object.keys(tokens), `${entry} uses ${token}`).toContain(token);
      }
    }
  });

  it("only maps absolute URLs, since scrapers do not resolve relative ones", () => {
    for (const [token, value] of Object.entries(tokens)) {
      expect(value, token).toMatch(/^https:\/\//);
    }
  });
});
