import type { SlideBlueprint } from "../deck/compose";
import { AgentDemoPrintSlide } from "../agent/AgentDemoPrint";
import { HarnessTimelinePrintSlide } from "../sections/HarnessTimelinePrint";
import { SHARED_CATALOG } from "./shared";
import { AGENT_LIVE_NOTES, HARNESS_TIMELINE_NOTES } from "./notes";

/*
 * Scenario: the printable set that drives the PDF export.
 * It never imports the interactive components — the two live pages are replaced by
 * paper-native counterparts — so the print bundle carries no demo/engine code.
 */
export const PRINT_CATALOG = {
  ...SHARED_CATALOG,
  "harness-timeline-print": {
    section: "harness",
    notes: HARNESS_TIMELINE_NOTES,
    content: <HarnessTimelinePrintSlide />,
  },

  // ── Act 3 · Building an Agent ─────────────────────────────
  "agent-live-print": {
    section: "agent",
    notes: AGENT_LIVE_NOTES,
    content: <AgentDemoPrintSlide />,
  },
} satisfies Record<string, SlideBlueprint>;

export const PRINT_SEQUENCE: readonly (keyof typeof PRINT_CATALOG)[] = [
  "title",
  "questions",
  "what-is-ai",
  "ai-history",
  "what-is-model",
  "model-roster",
  "intern",
  "pretrain",
  "scaling-law",
  "posttrain",
  "context",
  "harness-concept",
  "harness-timeline-print",
  "agent-what",
  "agent-how",
  "agent-live-print",
  "harness-extension",
  "product-choice",
  "model-eval",
  "model-experience",
  "model-metrics",
  "prompt-rome",
  "prompt-jargon",
  "prompt-toolkit",
  "output-format",
  "cope-with-ai",
  "buy-cheaper",
  "sign-off",
];

