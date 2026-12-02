import { describe, expect, it } from "vitest";
import { ERAS, eraAt, HARNESS_EVENTS, N, xOf } from "../src/sections/harnessData.ts";

/*
 * `eraAt` replaced `ERAS.find(...)!`, which asserted that some era always matched the event's
 * date string. The derivation is still implicit — ERAS is built *from* HARNESS_EVENTS — so these
 * tests hold the two together: edit the timeline and the phase grouping breaks loudly here
 * instead of crashing a slide mid-talk.
 */
describe("harness timeline", () => {
  it("gives every event an era, in the same order as the timeline", () => {
    expect(N).toBeGreaterThan(0);
    for (let i = 0; i < N; i += 1) {
      const era = eraAt(i);
      expect(era, `event ${i} (${HARNESS_EVENTS[i].date})`).toBeDefined();
      // The era's own year must be the year the event is dated with.
      expect(HARNESS_EVENTS[i].date.startsWith(era.year), `${HARNESS_EVENTS[i].date} vs ${era.year}`).toBe(true);
    }
  });

  it("never moves backwards: later events belong to the same or a later era", () => {
    let previous = eraAt(0);
    for (let i = 1; i < N; i += 1) {
      const era = eraAt(i);
      expect(era.first).toBeGreaterThanOrEqual(previous.first);
      previous = era;
    }
  });

  it("covers every era that has events", () => {
    // An era with `first === -1` has no events, so nothing can ever resolve to it.
    const reachable = new Set(Array.from({ length: N }, (_, i) => eraAt(i).year));
    for (const era of ERAS.filter((e) => e.count > 0)) {
      expect(reachable.has(era.year), era.year).toBe(true);
    }
  });

  it("counts match the events each era owns", () => {
    for (const era of ERAS) {
      const actual = HARNESS_EVENTS.filter((e) => e.date.startsWith(era.year)).length;
      expect(era.count, era.year).toBe(actual);
    }
  });

  it("is total for out-of-range indices instead of throwing", () => {
    // The slide clamps, but a clamp bug must degrade to "first era", not a blank slide.
    expect(eraAt(-1).year).toBe(ERAS[0].year);
    expect(eraAt(N + 10).year).toBe(ERAS[ERAS.length - 1].year);
  });

  it("spaces the dots evenly across the track", () => {
    expect(xOf(0)).toBeCloseTo(50 / N, 5);
    expect(xOf(N - 1)).toBeCloseTo(((N - 0.5) / N) * 100, 5);
    for (let i = 1; i < N; i += 1) expect(xOf(i)).toBeGreaterThan(xOf(i - 1));
  });
});
