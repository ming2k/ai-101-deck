import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { type AgentEnv, createRateLimiter, handleAgentRequest, type RateLimiter } from "../server/agent-handler.ts";

/*
 * Contract tests for the public `/api/agent` proxy.
 *
 * This endpoint is the only thing standing between the internet and a paid API key, so the
 * tests pin down what callers may influence (messages, tools, a session label) and what they
 * may not (model, token budget, rate limit, headers, error text).
 *
 * A local HTTP server stands in for the model provider; no test ever leaves the machine.
 */

type Seen = { auth?: string; session?: string; model?: unknown; maxTokens?: unknown };
type Reply = { status?: number; body?: string; contentType?: string };

let seen: Seen = {};
let reply: Reply = {};
let upstreamUrl = "";
let closeUpstream: () => Promise<void>;

const upstream = createServer((req, res) => {
  const chunks: Buffer[] = [];
  req.on("data", (c: Buffer) => chunks.push(c));
  req.on("end", () => {
    seen = { auth: req.headers.authorization, session: req.headers["x-opencode-session"] as string | undefined };
    try {
      const body = JSON.parse(Buffer.concat(chunks).toString("utf8")) as Record<string, unknown>;
      seen.model = body.model;
      seen.maxTokens = body.max_tokens;
    } catch {
      seen.model = undefined;
    }
    res.writeHead(reply.status ?? 200, { "content-type": reply.contentType ?? "application/json" });
    res.end(reply.body ?? JSON.stringify({ choices: [{ message: { content: "ok" } }] }));
  });
});

beforeAll(async () => {
  await new Promise<void>((done) => upstream.listen(0, "127.0.0.1", () => done()));
  const { port } = upstream.address() as AddressInfo;
  upstreamUrl = `http://127.0.0.1:${port}`;
  configured.OPENCODE_BASE_URL = upstreamUrl;
  if (!configured.OPENCODE_BASE_URL.startsWith("http://127.0.0.1:")) {
    throw new Error("agent-handler tests must never reach the real provider");
  }
  closeUpstream = () => new Promise<void>((done) => upstream.close(() => done()));
});

afterAll(async () => {
  await closeUpstream();
});

/**
 * Each test gets its own limiter. Sharing the module singleton made the suites order-dependent:
 * requests from one case silently ate another case's minute.
 */
let limiter: RateLimiter = createRateLimiter();

beforeEach(() => {
  limiter = createRateLimiter();
  // A copied-before-`beforeAll` env object would silently fall back to the real provider.
  expect(configured.OPENCODE_BASE_URL).toBe(upstreamUrl);
});

const KEY = "sk-test-not-a-real-key";
const configured: AgentEnv = {
  OPENCODE_API_KEY: KEY,
  // Filled in `beforeAll`: the stub server only gets a port once it is listening. Leaving this
  // empty would let the handler fall back to the real provider — these tests must stay offline.
  OPENCODE_BASE_URL: "",
  OPENCODE_MODEL: "deck-model",
  AGENT_RATE_LIMIT_PER_MIN: "1000",
  AGENT_GLOBAL_LIMIT_PER_MIN: "100000",
};

/** Unique address per test: the limiter is module state and must never leak across cases. */
let ipCounter = 0;
const nextIp = () => `10.0.0.${++ipCounter}`;

const PROBE_URL = "https://deck.test/api/agent";

function postBody(body: unknown, ip: string, header = "x-forwarded-for"): Request {
  return new Request(PROBE_URL, {
    method: "POST",
    headers: { "content-type": "application/json", [header]: ip },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

/** POST a payload through the handler as one distinct client. */
const send = (body: unknown, env: AgentEnv = configured, ip = nextIp()) =>
  handleAgentRequest(postBody(body, ip), env, limiter);

const oneMessage = { messages: [{ role: "user", content: "开灯" }] };

describe("capability probe", () => {
  it("reports an unconfigured server without naming a model", async () => {
    const res = await handleAgentRequest(new Request(PROBE_URL), {});
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ configured: false });
  });

  it("reports the model once a key exists", async () => {
    const res = await handleAgentRequest(new Request(PROBE_URL), configured);
    expect(await res.json()).toEqual({ configured: true, model: "deck-model" });
  });

  it("never leaks the key in the probe", async () => {
    const text = await (await handleAgentRequest(new Request(PROBE_URL), configured)).text();
    expect(text).not.toContain(KEY);
  });
});

describe("request validation", () => {
  it("rejects everything but GET and POST", async () => {
    const res = await handleAgentRequest(new Request(PROBE_URL, { method: "PUT" }), configured);
    expect(res.status).toBe(405);
    expect(res.headers.get("allow")).toBe("GET, POST");
  });

  it("returns 503 when the server has no key, before touching the upstream", async () => {
    seen = {};
    const res = await send(oneMessage, { OPENCODE_BASE_URL: upstreamUrl });
    expect(res.status).toBe(503);
    expect(seen.auth).toBeUndefined();
  });

  it("rejects malformed JSON", async () => {
    expect((await send("{not json")).status).toBe(400);
  });

  it("requires a non-empty messages array", async () => {
    expect((await send({})).status).toBe(400);
    expect((await send({ messages: [] })).status).toBe(400);
    expect((await send({ messages: "hi" })).status).toBe(400);
  });

  it("caps the conversation length", async () => {
    const messages = Array.from({ length: 25 }, () => ({ role: "user", content: "x" }));
    const res = await send({ messages });
    expect(res.status).toBe(400);
    expect((await res.json()).error.message).toContain("上限");
  });

  it("measures the body in bytes, not characters", async () => {
    // 50k CJK characters ≈ 150 kB on the wire: inside the character count, outside the cap.
    const res = await send({ messages: [{ role: "user", content: "中".repeat(50_000) }] });
    expect(res.status).toBe(413);
  });

  it("refuses an oversized body advertised by content-length", async () => {
    const request = new Request(PROBE_URL, {
      method: "POST",
      headers: { "content-length": String(500_000), "content-type": "application/json" },
      body: JSON.stringify(oneMessage),
    });
    expect((await handleAgentRequest(request, configured)).status).toBe(413);
  });
});

describe("rate limiting", () => {
  // Built per test, not at collection time: `configured` only learns the stub port in `beforeAll`.
  const limited = (): AgentEnv => ({ ...configured, AGENT_RATE_LIMIT_PER_MIN: "2" });

  it("throttles one client and tells it when to retry", async () => {
    const ip = nextIp();
    const statuses: number[] = [];
    for (let i = 0; i < 3; i += 1) statuses.push((await send(oneMessage, limited(), ip)).status);
    expect(statuses).toEqual([200, 200, 429]);

    const res = await send(oneMessage, limited(), ip);
    expect(res.status).toBe(429);
    expect(res.headers.get("retry-after")).toBe("60");
  });

  it("keeps buckets separate per client", async () => {
    const a = nextIp();
    const b = nextIp();
    await send(oneMessage, limited(), a);
    await send(oneMessage, limited(), a);
    expect((await send(oneMessage, limited(), b)).status).toBe(200);
  });

  it("can be switched off with 0", async () => {
    const off: AgentEnv = { ...configured, AGENT_RATE_LIMIT_PER_MIN: "0" };
    const ip = nextIp();
    for (let i = 0; i < 30; i += 1) {
      expect((await send(oneMessage, off, ip)).status).toBe(200);
    }
  });

  it("reads x-real-ip and cf-connecting-ip as well", async () => {
    const strict: AgentEnv = { ...configured, AGENT_RATE_LIMIT_PER_MIN: "1" };
    const real = "203.0.113.7";
    expect((await handleAgentRequest(postBody(oneMessage, real, "x-real-ip"), strict, limiter)).status).toBe(200);
    expect((await handleAgentRequest(postBody(oneMessage, real, "x-real-ip"), strict, limiter)).status).toBe(429);

    const cf = "198.51.100.9";
    expect((await handleAgentRequest(postBody(oneMessage, cf, "cf-connecting-ip"), strict, limiter)).status).toBe(200);
  });

  describe("client identity", () => {
    // Every case below spends one request and then expects a 429 from the *same* bucket: that is
    // the only thing the limiter can tell us about how it grouped two callers.
    const onePerMinute = (): AgentEnv => ({ ...configured, AGENT_RATE_LIMIT_PER_MIN: "1" });

    const spend = (headers: Record<string, string>) =>
      handleAgentRequest(
        new Request(PROBE_URL, {
          method: "POST",
          headers: { "content-type": "application/json", ...headers },
          body: JSON.stringify(oneMessage),
        }),
        onePerMinute(),
        limiter,
      );

    it("takes the leftmost hop of a forwarded chain, not the proxy next to us", async () => {
      expect((await spend({ "x-forwarded-for": "203.0.113.7, 198.51.100.1, 10.0.0.1" })).status).toBe(200);
      // A different client behind the same proxies still gets its own budget.
      expect((await spend({ "x-forwarded-for": "203.0.113.8, 198.51.100.1, 10.0.0.1" })).status).toBe(200);
      // And the first client is now spent, whichever order the chain arrives in.
      expect((await spend({ "x-forwarded-for": "203.0.113.7, 198.51.100.2" })).status).toBe(429);
    });

    it("prefers a single-value platform header over a forwarded chain", async () => {
      const cf = "198.51.100.20";
      expect((await spend({ "cf-connecting-ip": cf, "x-forwarded-for": "203.0.113.99" })).status).toBe(200);
      // If `x-forwarded-for` had won, this request would have had a fresh bucket and been admitted.
      expect((await spend({ "cf-connecting-ip": cf, "x-forwarded-for": "203.0.113.98" })).status).toBe(429);
    });

    it("unwraps the port and brackets a proxy may append", async () => {
      expect((await spend({ "x-real-ip": "203.0.113.7:51322" })).status).toBe(200);
      expect((await spend({ "x-real-ip": "203.0.113.7" })).status).toBe(429);

      expect((await spend({ "x-real-ip": "[2001:db8::1]:443" })).status).toBe(200);
      expect((await spend({ "x-real-ip": "2001:DB8::1" })).status).toBe(429);
    });

    it("puts every unaddressable caller in one shared bucket", async () => {
      // Not an address, so it must not become a bucket of its own — otherwise a caller could
      // mint a fresh budget per request by inventing a header value.
      expect((await spend({ "x-real-ip": "not-an-address" })).status).toBe(200);
      expect((await spend({ "x-real-ip": "also-not-an-address" })).status).toBe(429);
      expect((await spend({})).status).toBe(429);
    });

    it("ignores an address that is too long to be one", async () => {
      expect((await spend({ "x-real-ip": "1".repeat(200) })).status).toBe(200);
      expect((await spend({ "x-real-ip": "2".repeat(200) })).status).toBe(429);
    });
  });

  describe("global ceiling", () => {
    // The per-client limit is the fairness guard; this one is the bill. Anyone with a second
    // IP walks past the first, so the global ceiling is what actually bounds spend.
    const globalOnly = (limit: number): AgentEnv => ({
      ...configured,
      AGENT_RATE_LIMIT_PER_MIN: "1000",
      AGENT_GLOBAL_LIMIT_PER_MIN: String(limit),
    });

    it("refuses once the whole demo has spent its minute, across distinct clients", async () => {
      const env = globalOnly(3);
      const statuses: number[] = [];
      for (let i = 0; i < 4; i += 1) statuses.push((await send(oneMessage, env, nextIp())).status);
      expect(statuses).toEqual([200, 200, 200, 429]);
    });

    it("says the demo is busy, not that this client is too fast", async () => {
      const env = globalOnly(1);
      await send(oneMessage, env, nextIp());
      const res = await send(oneMessage, env, nextIp());
      expect(res.status).toBe(429);
      expect(res.headers.get("retry-after")).toBe("60");
      expect((await res.json()).error.message).toContain("整体");
    });

    it("does not charge a rejected request to the client's own budget", async () => {
      // Exhaust the global minute, then confirm the client is still welcome once it reopens.
      const env: AgentEnv = { ...configured, AGENT_RATE_LIMIT_PER_MIN: "2", AGENT_GLOBAL_LIMIT_PER_MIN: "1" };
      const ip = nextIp();
      expect((await send(oneMessage, env, ip)).status).toBe(200);
      expect((await send(oneMessage, env, ip)).status).toBe(429); // global
      // Its two per-client slots must still be intact: the refusal above was not its fault.
      expect((await send(oneMessage, { ...env, AGENT_GLOBAL_LIMIT_PER_MIN: "1000" }, ip)).status).toBe(200);
    });

    it("is disabled by 0 and by an unparseable value falling back to the default", async () => {
      const off: AgentEnv = { ...configured, AGENT_RATE_LIMIT_PER_MIN: "0", AGENT_GLOBAL_LIMIT_PER_MIN: "0" };
      for (let i = 0; i < 40; i += 1) {
        expect((await send(oneMessage, off, nextIp())).status).toBe(200);
      }
      const nonsense: AgentEnv = { ...configured, AGENT_RATE_LIMIT_PER_MIN: "0", AGENT_GLOBAL_LIMIT_PER_MIN: "abc" };
      expect((await send(oneMessage, nonsense, nextIp())).status).toBe(200);
    });
  });
});

describe("quota advertisement", () => {
  it("reports the budget on a successful call", async () => {
    reply = {};
    const env: AgentEnv = { ...configured, AGENT_RATE_LIMIT_PER_MIN: "5", AGENT_GLOBAL_LIMIT_PER_MIN: "100000" };
    const res = await send(oneMessage, env);
    expect(res.status).toBe(200);
    expect(res.headers.get("x-ratelimit-limit")).toBe("5");
    expect(res.headers.get("x-ratelimit-remaining")).toBe("4");
    expect(Number(res.headers.get("x-ratelimit-reset"))).toBeGreaterThan(0);
    // The body must survive having headers merged into the response.
    expect(await res.json()).toHaveProperty("choices");
  });

  it("counts down as the client spends its budget", async () => {
    reply = {};
    const env: AgentEnv = { ...configured, AGENT_RATE_LIMIT_PER_MIN: "3", AGENT_GLOBAL_LIMIT_PER_MIN: "100000" };
    const ip = nextIp();
    const remaining: string[] = [];
    for (let i = 0; i < 3; i += 1) {
      remaining.push((await send(oneMessage, env, ip)).headers.get("x-ratelimit-remaining") ?? "?");
    }
    expect(remaining).toEqual(["2", "1", "0"]);
  });

  it("states a retry delay derived from the window, not a fixed sixty", async () => {
    const env: AgentEnv = { ...configured, AGENT_RATE_LIMIT_PER_MIN: "1", AGENT_GLOBAL_LIMIT_PER_MIN: "100000" };
    const ip = nextIp();
    // A two-second window makes the derivation observable: a hardcoded value would read 60.
    const shortWindow = createRateLimiter({ windowMs: 2_000 });
    const first = await handleAgentRequest(postBody(oneMessage, ip), env, shortWindow);
    const second = await handleAgentRequest(postBody(oneMessage, ip), env, shortWindow);

    expect(first.status).toBe(200);
    expect(second.status).toBe(429);
    const retryAfter = Number(second.headers.get("retry-after"));
    expect(retryAfter).toBeGreaterThanOrEqual(1);
    expect(retryAfter).toBeLessThanOrEqual(2);
    expect(second.headers.get("x-ratelimit-remaining")).toBe("0");
  });

  it("keeps the quota on responses that fail after admission", async () => {
    // A refused payload should still tell the client what it has left.
    const env: AgentEnv = { ...configured, AGENT_RATE_LIMIT_PER_MIN: "4", AGENT_GLOBAL_LIMIT_PER_MIN: "100000" };
    const res = await send({ messages: [] }, env);
    expect(res.status).toBe(400);
    expect(res.headers.get("x-ratelimit-limit")).toBe("4");
  });

  it("advertises nothing when both ceilings are disabled", async () => {
    reply = {};
    const off: AgentEnv = { ...configured, AGENT_RATE_LIMIT_PER_MIN: "0", AGENT_GLOBAL_LIMIT_PER_MIN: "0" };
    const res = await send(oneMessage, off);
    expect(res.status).toBe(200);
    expect(res.headers.get("x-ratelimit-limit")).toBeNull();
  });
});

describe("upstream call", () => {
  it("forwards the key as a bearer token and passes the answer through", async () => {
    reply = { body: JSON.stringify({ choices: [{ message: { content: "好的" } }] }) };
    const res = await send(oneMessage);
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ choices: [{ message: { content: "好的" } }] });
    expect(seen.auth).toBe(`Bearer ${KEY}`);
  });

  it("ignores model and max_tokens chosen by the caller", async () => {
    reply = {};
    await send({ ...oneMessage, model: "gpt-expensive", max_tokens: 100_000 });
    expect(seen.model).toBe("deck-model");
    expect(seen.maxTokens).toBe(2048);
  });

  it("drops a session label that could forge a header", async () => {
    reply = {};
    await send({ ...oneMessage, session: "good\r\nx-injected: 1" });
    expect(seen.session).toBe("ai-101-deck-demo");
    await send({ ...oneMessage, session: "deck-7" });
    expect(seen.session).toBe("deck-7");
  });

  it("passes provider errors through so the UI can explain them", async () => {
    reply = { status: 401, body: JSON.stringify({ error: { message: "invalid api key" } }) };
    const res = await send(oneMessage);
    expect(res.status).toBe(401);
    expect((await res.json()).error.message).toBe("invalid api key");
  });

  it("never forwards a non-JSON gateway page", async () => {
    reply = { status: 200, body: "<html>gateway</html>", contentType: "text/html" };
    const res = await send(oneMessage);
    expect(res.status).toBe(502);
    const payload = await res.json();
    expect(payload.error.message).not.toContain("<html>");
    expect(JSON.stringify(payload)).not.toContain(upstreamUrl);
  });

  it("reports an unreachable provider without exposing its address", async () => {
    reply = {};
    const res = await send(oneMessage, { ...configured, OPENCODE_BASE_URL: "http://127.0.0.1:1" });
    expect(res.status).toBe(502);
    const text = await res.text();
    expect(text).not.toContain("127.0.0.1");
    expect(text).not.toContain(KEY);
  });

  it("normalises a base URL that ends with a slash", async () => {
    reply = {};
    const res = await send(oneMessage, { ...configured, OPENCODE_BASE_URL: `${upstreamUrl}/` });
    expect(res.status).toBe(200);
  });

  it("refuses an oversized upstream body instead of buffering it", async () => {
    reply = { body: JSON.stringify({ choices: [], padding: "x".repeat(1_200_000) }) };
    const res = await send(oneMessage);
    expect(res.status).toBe(502);
    expect((await res.json()).error.message).toContain("过大");
  });

  it("turns a truncated upstream response into a clean error, not an exception", async () => {
    // A provider that dies mid-body must not escape as an unhandled rejection.
    const broken = createServer((req, res) => {
      req.resume();
      res.writeHead(200, { "content-type": "application/json", "content-length": "5000" });
      res.write('{"choices":[');
      setTimeout(() => res.destroy(), 10);
    });
    await new Promise<void>((done) => broken.listen(0, "127.0.0.1", () => done()));
    const { port } = broken.address() as AddressInfo;
    try {
      const res = await send(oneMessage, { ...configured, OPENCODE_BASE_URL: `http://127.0.0.1:${port}` });
      expect(res.status).toBe(502);
      expect((await res.json()).error.message).toBeTruthy();
    } finally {
      await new Promise<void>((done) => broken.close(() => done()));
    }
  });
});
