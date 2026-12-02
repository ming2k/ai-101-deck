import { LIVE_CATALOG } from "./live";

/*
 * Scenario: online reading / visitor walkthrough. Same catalog as the talk, different run:
 * no show-of-hands pause, no open-floor page — nothing that needs a room.
 */
export const WEB_CATALOG = LIVE_CATALOG;

export const WEB_SEQUENCE: readonly (keyof typeof LIVE_CATALOG)[] = [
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
  "harness-timeline",
  "agent-what",
  "agent-how",
  "agent-live",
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

