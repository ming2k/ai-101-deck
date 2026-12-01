# ADR-0002: Slide catalog, declarative channel composition, and stable slide-id deep links

- **Status**: Accepted
- **Date**: 2026-12-01

## Context

Different delivery channels naturally need different slide lists:

- On-site talks (`present`) need the live audience-participation pause slide (`model-audience`).
- Online reading (`web`) and paper printing (`print`) do not need that pause.
- The print channel needs to replace heavily interactive slides (the 30-milestone `harness-timeline` and the interactive living room `agent-live`) with dedicated pages that are information-complete and designed for static reading — and may later need to split one page into several.

Keeping a single global array with `if (isPrint)` branches inside components mixes responsibilities, makes slides impossible to add or split per channel, and breaks index-based deep links such as `#/17` as soon as any channel's page count changes.

## Decision

1. **Separate content channels from view roles**: define `DeckChannel = "web" | "present" | "print"`; `presenter` is forcibly mapped to `present`, guaranteeing that dual-screen page indices stay strictly 1:1.
2. **Split into two layers** (`src/deck/compose.ts` + `src/slides.tsx`):
   - **Layer 1 (`SLIDE_CATALOG`)**: a pool of atomic slide building blocks indexed by the strongly typed `SlideId`. Shared pages and channel-specific pages (such as `harness-timeline-print` and `agent-live-print`) each keep a single responsibility.
   - **Layer 2 (`BASE_SEQUENCE` + `CHANNEL_PATCHES`)**: start from the shared backbone and assemble each channel's slide list with five purely declarative primitives: `omit`, `replace` (1→N supported), `insertBefore`, `insertAfter`, and `override`.
3. **Stable slide-id deep links and sync**: the primary URL hash format is now `#/<slide-id>` (or `#/<slide-id>/<step>`), with backward compatibility for `#/<1-based page>`. `BroadcastChannel("ai-101-deck-v2")` sync messages align on `slideId` first.

## Consequences

- **Positive**: `AgentDemo` and `HarnessTimelineSlide` are completely free of `isPrint` branching; `SlideId` gives compile-time checking that rules out typos; cross-channel share links (for example `#/agent-live`) stay stable forever; section page numbers and PDF bookmarks follow the resolved sequence automatically.
- **Cost**: channel page counts are no longer forced to match (currently `present`/`presenter` have 29 pages, `web`/`print` have 28), so tests and documentation must expect per-channel counts.
