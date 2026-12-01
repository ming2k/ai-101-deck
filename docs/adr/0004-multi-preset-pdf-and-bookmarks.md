# ADR-0004: Multi-preset PDF export, ink-saving palette, and UTF-16BE Chinese bookmarks

- **Status**: Accepted
- **Date**: 2026-12-01

## Context

A single `1920×1080` warm-paper PDF is fine for reading on a screen, but printing it on a laser printer wastes toner and comes out grey; the export also ignored the full `slide.notes` speaker notes already present in the talk. On top of that, a 28+ page PDF without section bookmarks is awkward to navigate electronically.

## Decision

1. Offer three export presets in `PrintDeck.tsx` and `scripts/export-pdf.mjs`:
   - `slide` (`npm run pdf`): `1920×1080` 16:9 full-bleed warm-paper digital edition
   - `paper` (`npm run pdf:paper`): A4 landscape, pure white background, high contrast, ink-saving
   - `handout` (`npm run pdf:handout`): A4 portrait handout (slide on the top half, `slide.notes` and ruled writing lines on the bottom half)
2. Expose the dynamically computed section-to-page mapping through `window.__DECK_PRINT_META__` in `PrintDeck.tsx`. After the headless Chrome export, `pdf-lib` writes document metadata and injects a Chinese bookmark outline (`Outlines`) using `PDFHexString.fromText` (UTF-16BE).

## Consequences

- **Positive**: one content source produces three finished artifacts — digital distribution, laser printing, and paper handout — and the Chinese bookmarks render without mojibake in macOS Preview, Chrome, and Acrobat.
- **Cost**: adds a lightweight development-time dependency, `pdf-lib` (used only by `scripts/export-pdf.mjs`; it never enters the frontend bundle).
