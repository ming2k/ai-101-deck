import { describe, expect, it } from "vitest";
import { createRateLimiter } from "../server/agent-handler.ts";

/*
 * The limiter on its own, with a fake clock. This is the part that decides the bill, and the
 * only part of the proxy whose behaviour is time-dependent — so time is injected, never slept.
 */

const T0 = 1_700_000_000_000;
const MINUTE = 60_000;

describe("per-client ceiling", () => {
  it("allows exactly the limit, then refuses", () => {
    const limiter = createRateLimiter();
    const limits = { perClient: 3, global: 0 };
    expect([1, 2, 3].map(() => limiter.admit("a", limits, T0).ok)).toEqual([true, true, true]);
    expect(limiter.admit("a", limits, T0)).toEqual({ ok: false, scope: "client" });
  });

  it("keeps clients independent", () => {
    const limiter = createRateLimiter();
    const limits = { perClient: 1, global: 0 };
    expect(limiter.admit("a", limits, T0).ok).toBe(true);
    expect(limiter.admit("a", limits, T0).ok).toBe(false);
    expect(limiter.admit("b", limits, T0).ok).toBe(true);
  });

  it("forgets a client once the window has passed", () => {
    const limiter = createRateLimiter();
    const limits = { perClient: 1, global: 0 };
    expect(limiter.admit("a", limits, T0).ok).toBe(true);
    expect(limiter.admit("a", limits, T0 + MINUTE - 1).ok).toBe(false);
    expect(limiter.admit("a", limits, T0 + MINUTE + 1).ok).toBe(true);
  });

  it("is a sliding window, not a fixed bucket", () => {
    const limiter = createRateLimiter();
    const limits = { perClient: 2, global: 0 };
    limiter.admit("a", limits, T0);
    limiter.admit("a", limits, T0 + 30_000);
    expect(limiter.admit("a", limits, T0 + 45_000).ok).toBe(false);
    // The first hit ages out here; the second is still inside its own minute.
    expect(limiter.admit("a", limits, T0 + 61_000).ok).toBe(true);
    expect(limiter.admit("a", limits, T0 + 62_000).ok).toBe(false);
  });
});

describe("global ceiling", () => {
  it("bounds the whole demo regardless of how many clients appear", () => {
    const limiter = createRateLimiter();
    const limits = { perClient: 100, global: 4 };
    const outcomes = ["a", "b", "c", "d", "e", "f"].map((ip) => limiter.admit(ip, limits, T0).ok);
    expect(outcomes).toEqual([true, true, true, true, false, false]);
  });

  it("reports which ceiling was hit", () => {
    const limiter = createRateLimiter();
    const limits = { perClient: 1, global: 1 };
    limiter.admit("a", limits, T0);

    const self = limiter.admit("a", limits, T0);
    expect(self.ok).toBe(false);
    if (!self.ok) expect(self.scope).toBe("client");

    const everyone = limiter.admit("b", limits, T0);
    expect(everyone.ok).toBe(false);
    if (!everyone.ok) expect(everyone.scope).toBe("global");
  });

  it("reopens after its window, per client budgets intact", () => {
    const limiter = createRateLimiter();
    const limits = { perClient: 5, global: 1 };
    expect(limiter.admit("a", limits, T0).ok).toBe(true);
    expect(limiter.admit("a", limits, T0 + 1).ok).toBe(false);
    // A global refusal must not have spent "a"'s budget: it still has four slots left.
    expect(limiter.admit("a", limits, T0 + MINUTE + 1).ok).toBe(true);
  });
});

describe("configuration", () => {
  it("treats 0 as off for either ceiling", () => {
    const limiter = createRateLimiter();
    for (let i = 0; i < 500; i += 1) {
      expect(limiter.admit(`ip-${i}`, { perClient: 0, global: 0 }, T0).ok).toBe(true);
    }
    expect(limiter.admit("same", { perClient: 0, global: 0 }, T0).ok).toBe(true);
  });

  it("honours a custom window length", () => {
    const limiter = createRateLimiter({ windowMs: 1_000 });
    expect(limiter.admit("a", { perClient: 1, global: 0 }, T0).ok).toBe(true);
    expect(limiter.admit("a", { perClient: 1, global: 0 }, T0 + 999).ok).toBe(false);
    expect(limiter.admit("a", { perClient: 1, global: 0 }, T0 + 1_001).ok).toBe(true);
  });
});

describe("memory safety", () => {
  it("does not grow without bound when every request comes from a new address", () => {
    // An attacker with a large address pool must not be able to grow process memory.
    const limiter = createRateLimiter({ maxBuckets: 50 });
    for (let i = 0; i < 5_000; i += 1) {
      expect(limiter.admit(`198.51.100.${i}`, { perClient: 1, global: 0 }, T0 + i).ok).toBe(true);
    }
    // Still enforcing, still answering, and the old buckets were dropped rather than kept.
    const later = T0 + 5_000 + MINUTE;
    expect(limiter.admit("198.51.100.0", { perClient: 1, global: 0 }, later).ok).toBe(true);
    expect(limiter.admit("198.51.100.0", { perClient: 1, global: 0 }, later).ok).toBe(false);
  });

  it("keeps live buckets through an eviction sweep", () => {
    const limiter = createRateLimiter({ maxBuckets: 2 });
    limiter.admit("hot", { perClient: 2, global: 0 }, T0);
    for (let i = 0; i < 10; i += 1) limiter.admit(`cold-${i}`, { perClient: 2, global: 0 }, T0 + i);
    // "hot" was admitted one ms before the sweep and is still inside the window.
    expect(limiter.admit("hot", { perClient: 2, global: 0 }, T0 + 10).ok).toBe(true);
    expect(limiter.admit("hot", { perClient: 2, global: 0 }, T0 + 10).ok).toBe(false);
  });
});
