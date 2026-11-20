import type { ReactNode } from "react";

/** A block of the talk with a time budget, used by the presenter view to show pacing. */
export type Section = {
  id: string;
  title: string;
  minutes: number;
};

export type SlideDef = {
  id: string;
  section: string;
  /** Number of in-slide reveals (each <Reveal at={n}>). 0 or omitted = shows everything at once. */
  steps?: number;
  /** Speaker notes, visible only in the presenter window. */
  notes?: string;
  /** Hide the footer (section name, slide number, progress line). */
  bare?: boolean;
  content: ReactNode;
};

export type Position = { index: number; step: number };
