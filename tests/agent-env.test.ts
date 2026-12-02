import { describe, expect, it } from "vitest";
import { AGENT_ENV_KEYS, readAgentEnv } from "../server/agent-handler.ts";

/*
 * The adapters used to hand-list the handler's settings, so a new limit worked locally and was
 * silently absent in production. `AGENT_ENV_KEYS` is now the only list, guarded at compile time
 * by an exhaustiveness check; these tests cover the runtime half.
 */

describe("environment forwarding", () => {
  it("forwards every declared key", () => {
    const source = Object.fromEntries(AGENT_ENV_KEYS.map((key) => [key, `value-of-${key}`]));
    const env = readAgentEnv(source);
    for (const key of AGENT_ENV_KEYS) expect(env[key], key).toBe(`value-of-${key}`);
  });

  it("keeps absent keys absent, so the handler's defaults apply", () => {
    const env = readAgentEnv({});
    for (const key of AGENT_ENV_KEYS) expect(env[key], key).toBeUndefined();
  });

  it("ignores anything the handler does not read", () => {
    const env = readAgentEnv({ PATH: "/usr/bin", DATABASE_URL: "postgres://secret" });
    expect(Object.values(env).every((value) => value === undefined)).toBe(true);
  });

  it("declares the global ceiling, not just the per-client one", () => {
    // The regression this guards: a limit that exists in the handler but not in the adapters.
    expect(AGENT_ENV_KEYS).toContain("AGENT_GLOBAL_LIMIT_PER_MIN");
    expect(AGENT_ENV_KEYS).toContain("AGENT_RATE_LIMIT_PER_MIN");
    expect(new Set(AGENT_ENV_KEYS).size).toBe(AGENT_ENV_KEYS.length);
  });
});
