import { AgentDemo } from "../agent/AgentDemo";
import type { SlideBlueprint } from "../deck/compose";
import { HarnessTimelineSlide } from "../sections/EvolutionSlides";
import { HARNESS_EVENTS } from "../sections/harnessData";
import { AGENT_LIVE_NOTES, HARNESS_TIMELINE_NOTES } from "./notes";
import { SHARED_CATALOG } from "./shared";

/*
 * Slides that need a live browser: the 30-step harness timeline and the agent demo.
 * Both the online walkthrough and the in-room talk show them, so they sit between the
 * shared layer and the two live scenarios. The print bundle never imports this module.
 */
export const LIVE_CATALOG = {
  ...SHARED_CATALOG,
  "harness-timeline": {
    section: "harness",
    steps: HARNESS_EVENTS.length - 1,
    notes: HARNESS_TIMELINE_NOTES,
    content: <HarnessTimelineSlide />,
  },
  "agent-live": {
    section: "agent",
    notes: AGENT_LIVE_NOTES,
    content: <AgentDemo />,
  },
} satisfies Record<string, SlideBlueprint>;
