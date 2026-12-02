import { describe, expect, it } from "vitest";
import vercelHandler, { config as vercelConfig } from "../api/agent";
import { onRequest } from "../functions/api/agent";

/*
 * The two serverless adapters are the last mile: they are never imported by the app, so nothing
 * else in the suite notices if an import specifier breaks, if the runtime moves off the edge, or
 * if an adapter stops forwarding the environment. All three are invisible until a deploy, which
 * is the worst place to find them. Each adapter is called the way its platform calls it, against
 * the same handler the dev server uses.
 */

const PROBE_URL = "https://deck.test/api/agent";

/** `api/agent.ts` reads `process.env` per call, so the bag has to be in place for the whole call. */
async function withEnv<T>(bag: Record<string, string | undefined>, run: () => T | Promise<T>): Promise<T> {
  const saved: Record<string, string | undefined> = {};
  for (const [key, value] of Object.entries(bag)) {
    saved[key] = process.env[key];
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  try {
    return await run();
  } finally {
    for (const [key, value] of Object.entries(saved)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
}

describe("Vercel entry", () => {
  it("stays on the edge runtime", () => {
    expect(vercelConfig.runtime).toBe("edge");
  });

  it("answers the capability probe from the platform environment", async () => {
    const missing = await withEnv({ OPENCODE_API_KEY: undefined }, () => vercelHandler(new Request(PROBE_URL)));
    expect(await missing.json()).toEqual({ configured: false });

    const configured = await withEnv({ OPENCODE_API_KEY: "sk-test", OPENCODE_MODEL: "deck-model" }, () =>
      vercelHandler(new Request(PROBE_URL)),
    );
    expect(await configured.json()).toEqual({ configured: true, model: "deck-model" });
  });

  it("never echoes the key it was handed", async () => {
    const res = await withEnv({ OPENCODE_API_KEY: "sk-very-secret-value" }, () =>
      vercelHandler(new Request(PROBE_URL)),
    );
    expect(await res.text()).not.toContain("sk-very-secret-value");
  });
});

describe("Cloudflare Pages entry", () => {
  it("answers the capability probe from its own environment bag", async () => {
    const res = await onRequest({ request: new Request(PROBE_URL), env: { OPENCODE_API_KEY: "cf-key" } });
    expect(res.status).toBe(200);
    // The default model is pinned here too: a silent change would move the live demo's answers.
    expect(await res.json()).toEqual({ configured: true, model: "deepseek-v4.1-flash" });
  });

  it("reports an unconfigured deployment without a key", async () => {
    const res = await onRequest({ request: new Request(PROBE_URL), env: {} });
    expect(await res.json()).toEqual({ configured: false });
  });

  it("refuses a write without a key instead of calling upstream", async () => {
    const res = await onRequest({
      request: new Request(PROBE_URL, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ messages: [{ role: "user", content: "开灯" }] }),
      }),
      env: {},
    });
    expect(res.status).toBe(503);
  });
});
