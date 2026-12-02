/**
 * Platform-agnostic Web Fetch handler for `/api/agent`.
 *
 * Works unchanged in Vercel Edge/Node Functions, Cloudflare Pages Functions, Deno/Bun, and
 * the Vite dev/preview server (see `vite.config.ts`). One implementation means the local
 * rehearsal and the deployed site enforce exactly the same caps, codes and payload shape.
 *
 * The API key stays on the server: it is read from the environment, never echoed, and never
 * returned in an error message. Everything a caller can influence is bounded — body size,
 * message count, session header shape, and request rate per client.
 */

export type AgentEnv = {
  OPENCODE_API_KEY?: string;
  OPENCODE_BASE_URL?: string;
  OPENCODE_MODEL?: string;
  AGENT_RATE_LIMIT_PER_MIN?: string;
  AGENT_GLOBAL_LIMIT_PER_MIN?: string;
};

/**
 * Every environment key the handler reads, in one place.
 *
 * The platform adapters used to list these by hand, which meant a new limit was silently
 * dropped in production while working locally. `readAgentEnv` plus the exhaustiveness check
 * below makes forgetting one a compile error.
 */
export const AGENT_ENV_KEYS = [
  "OPENCODE_API_KEY",
  "OPENCODE_BASE_URL",
  "OPENCODE_MODEL",
  "AGENT_RATE_LIMIT_PER_MIN",
  "AGENT_GLOBAL_LIMIT_PER_MIN",
] as const satisfies readonly (keyof AgentEnv)[];

// Compile-time guarantee: a key added to AgentEnv but not to AGENT_ENV_KEYS fails the build.
type UnforwardedKey = Exclude<keyof AgentEnv, (typeof AGENT_ENV_KEYS)[number]>;
const _allKeysForwarded: UnforwardedKey extends never ? true : never = true;
void _allKeysForwarded;

/** Pick the handler's settings out of an arbitrary environment bag. */
export function readAgentEnv(source: Record<string, string | undefined>): AgentEnv {
  const env: AgentEnv = {};
  for (const key of AGENT_ENV_KEYS) env[key] = source[key];
  return env;
}

const DEFAULT_BASE_URL = "https://opencode.ai/inference/go/openai/v1";
const DEFAULT_MODEL = "deepseek-v4.1-flash";
/** Per client. Stops one audience member from monopolising the demo. */
const DEFAULT_RATE_LIMIT_PER_MIN = 20;
/**
 * Across every client. This is the one that bounds the bill: per-client limits are bypassed
 * by anyone with a second IP, so without a global ceiling the worst case is unbounded.
 */
const DEFAULT_GLOBAL_LIMIT_PER_MIN = 60;

const MAX_BODY_BYTES = 120_000;
const MAX_UPSTREAM_BYTES = 1_000_000;
const MAX_MESSAGES = 24;
const MAX_TOKENS = 2048;
const UPSTREAM_TIMEOUT_MS = 45_000;
const RATE_WINDOW_MS = 60_000;
/** Hard cap on tracked clients, so a spray of unique IPs cannot grow memory unbounded. */
const MAX_RATE_BUCKETS = 10_000;
/** Session ids are forwarded as a header: only inert characters, bounded length. */
const SESSION_PATTERN = /^[A-Za-z0-9._:-]{1,64}$/;

/** Timestamps of admitted requests inside the current minute, ascending. */
type Window = number[];

/** What a caller is allowed to know about its own quota. */
type RateStats = {
  /** The ceiling that actually binds this caller; `0` when both ceilings are off. */
  limit: number;
  remaining: number;
  /** Seconds until headroom can grow again. */
  resetSeconds: number;
};

export type RateDecision =
  | ({ ok: true } & RateStats)
  | ({ ok: false; scope: "client" | "global"; retryAfterSeconds: number } & RateStats);

export type RateLimiter = {
  admit(ip: string, limits: { perClient: number; global: number }, now?: number): RateDecision;
};

/** Drop expired hits in place-ish: O(expired), and no copy when nothing has expired. */
function prune(hits: Window, cutoff: number): Window {
  let i = 0;
  while (i < hits.length && hits[i] <= cutoff) i += 1;
  return i === 0 ? hits : hits.slice(i);
}

/**
 * A sliding one-minute window with two ceilings: per client (fairness) and global (the bill).
 *
 * State lives in the closure, so a process holds one instance and a test can hold its own —
 * the deterministic alternative to a module-level singleton that leaks between test cases.
 * `0` disables a ceiling; with both off, nothing is recorded at all.
 */
export function createRateLimiter(options: { windowMs?: number; maxBuckets?: number } = {}): RateLimiter {
  const windowMs = options.windowMs ?? RATE_WINDOW_MS;
  const maxBuckets = options.maxBuckets ?? MAX_RATE_BUCKETS;

  // Insertion-ordered, and every admitted request re-inserts its key, so the front of the map
  // is the least-recently-seen client.
  const clients = new Map<string, Window>();
  let globalWindow: Window = [];

  const secondsUntil = (at: number, now: number) => Math.max(1, Math.ceil((at - now) / 1000));
  /**
   * When the next slot frees: the oldest hit leaves the window first. This is what `Retry-After`
   * must say — a fixed value over-waits the next client and under-promises accuracy.
   */
  const resetOf = (hits: Window, now: number) => secondsUntil((hits[0] ?? now) + windowMs, now);

  return {
    admit(ip, limits, now = Date.now()) {
      if (limits.perClient <= 0 && limits.global <= 0) {
        return { ok: true, limit: 0, remaining: 0, resetSeconds: 0 };
      }

      const cutoff = now - windowMs;
      const perClientOn = limits.perClient > 0;
      const globalOn = limits.global > 0;

      // Only track what is actually enforced: a disabled ceiling must not allocate.
      const mine = perClientOn ? prune(clients.get(ip) ?? [], cutoff) : [];
      const global = globalOn ? prune(globalWindow, cutoff) : [];

      const remember = () => {
        if (perClientOn) {
          // Re-insert to move this client to the back (LRU order for eviction below).
          clients.delete(ip);
          clients.set(ip, mine);
        }
        globalWindow = global;
      };

      const stats = (hits: Window, limit: number, used: number): RateStats => {
        const remaining = Math.max(0, limit - used);
        return { limit, remaining, resetSeconds: resetOf(hits, now) };
      };

      if (perClientOn && mine.length >= limits.perClient) {
        remember();
        return {
          ok: false,
          scope: "client",
          retryAfterSeconds: resetOf(mine, now),
          ...stats(mine, limits.perClient, mine.length),
        };
      }
      if (globalOn && global.length >= limits.global) {
        remember();
        return {
          ok: false,
          scope: "global",
          retryAfterSeconds: resetOf(global, now),
          ...stats(global, limits.global, global.length),
        };
      }

      // Only an admitted request is charged, so being turned away by the demo-wide ceiling
      // never costs a client its own budget.
      if (perClientOn) mine.push(now);
      if (globalOn) global.push(now);
      remember();

      // Bounded memory in O(excess), not O(capacity): drop least-recently-seen clients until the
      // map fits. A full-map sweep here made every request O(n) — and every request O(n²) across
      // a spray — which is a denial of service dressed up as a safety cap.
      if (clients.size > maxBuckets) {
        for (const key of clients.keys()) {
          if (clients.size <= maxBuckets) break;
          clients.delete(key);
        }
      }

      // Report the tighter ceiling, so the client sees the constraint that actually binds.
      const clientRoom = perClientOn ? { ...stats(mine, limits.perClient, mine.length) } : null;
      const globalRoom = globalOn ? { ...stats(global, limits.global, global.length) } : null;
      const tighter =
        clientRoom && globalRoom
          ? clientRoom.remaining <= globalRoom.remaining
            ? clientRoom
            : globalRoom
          : (clientRoom ?? globalRoom ?? { limit: 0, remaining: 0, resetSeconds: 0 });

      return { ok: true, ...tighter };
    },
  };
}

const defaultLimiter = createRateLimiter();

function json(status: number, body: unknown, extraHeaders?: Record<string, string>) {
  return new Response(typeof body === "string" ? body : JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...extraHeaders,
    },
  });
}

function fail(status: number, message: string, extraHeaders?: Record<string, string>) {
  return json(status, { error: { message } }, extraHeaders);
}

/**
 * Headers that may carry the client address, most authoritative first.
 *
 * Each of these is written by the edge from the accepted connection, overwriting whatever the
 * client sent — `cf-connecting-ip` (Cloudflare), `true-client-ip` (Enterprise), `x-real-ip`
 * (nginx and Vercel), `x-vercel-forwarded-for` (Vercel), and `x-forwarded-for` as the last
 * resort: its leftmost entry is the client only when every hop in front rewrote it, which is
 * why it must not outrank a single-value header. `node:net` does not exist on the edge runtimes
 * this handler targets, so a value is validated by shape rather than parsed.
 */
const CLIENT_IP_HEADERS = [
  "cf-connecting-ip",
  "true-client-ip",
  "x-real-ip",
  "x-vercel-forwarded-for",
  "x-forwarded-for",
] as const;

/** Longest textual address: a full IPv6 literal, `::ffff:255.255.255.255` included. */
const MAX_ADDRESS_LEN = 45;

const IPV4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;
/** Hex digits, colons and dots only — dots for the IPv4-mapped `::ffff:…` form. */
const IPV6 = /^[0-9a-f:.]+$/;

function isAddress(value: string): boolean {
  const v4 = IPV4.exec(value);
  if (v4) return v4.slice(1).every((octet) => Number(octet) <= 255);
  return value.includes(":") && IPV6.test(value);
}

/**
 * Turn one header value into a stable bucket key.
 *
 * Proxies like to decorate what they forward: `203.0.113.7:51322`, `[2001:db8::1]:443`,
 * `fe80::1%eth0`. All three describe the same client as the bare address, so they are
 * unwrapped instead of becoming three separate buckets.
 */
function normaliseAddress(raw: string): string | undefined {
  let value = raw.trim().toLowerCase();
  if (!value) return undefined;

  if (value.startsWith("[")) {
    const close = value.indexOf("]");
    if (close < 0) return undefined;
    value = value.slice(1, close);
  } else if (value.split(":").length === 2) {
    // `host:port`, and only that: an IPv6 literal has at least two colons.
    value = value.slice(0, value.lastIndexOf(":"));
  }
  value = value.split("%")[0]?.trim() ?? "";

  if (!value || value.length > MAX_ADDRESS_LEN) return undefined;
  return isAddress(value) ? value : undefined;
}

/**
 * Client identity for rate limiting.
 *
 * An unusable value moves on to the next header rather than becoming a bucket of its own; when
 * nothing usable is left, every caller shares one `"unknown"` bucket. Both choices fail closed:
 * the group can only get tighter, never looser, and a spray of junk header values cannot grow
 * the limiter's map (buckets are bounded anyway, but this keeps the accounting honest).
 */
function clientIp(request: Request): string {
  for (const name of CLIENT_IP_HEADERS) {
    const raw = request.headers.get(name);
    if (!raw) continue;
    // Leftmost hop: the original client. The rest are the proxies it came through.
    const address = normaliseAddress(raw.split(",")[0] ?? "");
    if (address) return address;
  }
  return "unknown";
}

type BodyResult = { ok: true; text: string } | { ok: false; response: Response };

/** `0` disables a ceiling; an unparseable value falls back to the documented default. */
function readLimit(raw: string | undefined, fallback: number): number {
  if (raw === undefined || raw === "") return fallback;
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
}

/**
 * Advertise the caller's quota.
 *
 * Best practice for a public endpoint: a client that can see its remaining budget backs off
 * before it is refused, which is friendlier than a wall of 429s — and it makes the ceiling
 * observable, so an operator can confirm it is active without reading server logs.
 */
function quotaHeaders(decision: RateDecision): Record<string, string> {
  if (decision.limit <= 0) return {};
  return {
    "X-RateLimit-Limit": String(decision.limit),
    "X-RateLimit-Remaining": String(decision.remaining),
    "X-RateLimit-Reset": String(decision.resetSeconds),
  };
}

/** Merge headers into an existing response without consuming or re-wrapping its body. */
function withHeaders(response: Response, extra: Record<string, string>): Response {
  if (Object.keys(extra).length === 0) return response;
  const headers = new Headers(response.headers);
  for (const [key, value] of Object.entries(extra)) headers.set(key, value);
  return new Response(response.body, { status: response.status, headers });
}

/** Thrown by the capped reader; each caller maps it to its own message. */
class PayloadTooLarge extends Error {}

/** Decode a body stream to text, refusing to grow past `cap` bytes. */
async function readCapped(stream: ReadableStream<Uint8Array> | null, cap: number): Promise<string> {
  if (!stream) return "";

  const reader = stream.getReader();
  const decoder = new TextDecoder();
  let text = "";
  let bytes = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > cap) {
        await reader.cancel().catch(() => {});
        throw new PayloadTooLarge();
      }
      text += decoder.decode(value, { stream: true });
    }
  } finally {
    reader.releaseLock();
  }
  return text + decoder.decode();
}

/** The request side: a body over the cap is the caller's fault, so it is a 413. */
async function readCappedBody(request: Request, cap: number): Promise<BodyResult> {
  const declared = Number(request.headers.get("content-length") ?? "");
  if (Number.isFinite(declared) && declared > cap) {
    return { ok: false, response: fail(413, "请求体过大") };
  }
  try {
    return { ok: true, text: await readCapped(request.body, cap) };
  } catch (err) {
    if (err instanceof PayloadTooLarge) return { ok: false, response: fail(413, "请求体过大") };
    throw err;
  }
}

export async function handleAgentRequest(
  request: Request,
  env: AgentEnv,
  limiter: RateLimiter = defaultLimiter,
): Promise<Response> {
  const key = env.OPENCODE_API_KEY;
  const model = env.OPENCODE_MODEL || DEFAULT_MODEL;

  // Capability probe for the client: says whether a server key exists, never what it is.
  if (request.method === "GET") {
    return json(200, { configured: Boolean(key), model: key ? model : undefined });
  }

  if (request.method !== "POST") {
    return fail(405, "只支持 GET 或 POST", { Allow: "GET, POST" });
  }

  if (!key) {
    // The variable name is an operator's business, not a visitor's: it stays in the log line
    // and the message tells the caller what to do instead.
    console.warn("[agent] OPENCODE_API_KEY is not set; serving 503");
    return fail(503, "演示未配置服务端模型，请使用离线演示或填入自己的 API Key");
  }

  const perClient = readLimit(env.AGENT_RATE_LIMIT_PER_MIN, DEFAULT_RATE_LIMIT_PER_MIN);
  const global = readLimit(env.AGENT_GLOBAL_LIMIT_PER_MIN, DEFAULT_GLOBAL_LIMIT_PER_MIN);
  const admission = limiter.admit(clientIp(request), { perClient, global });

  if (!admission.ok) {
    // Same status, honest reason: one is "you are too fast", the other is "the demo is busy".
    const message =
      admission.scope === "client" ? "演示请求过于频繁，请稍后再试" : "演示整体请求量已达上限，请稍后再试";
    return fail(429, message, {
      // When a slot actually frees, not a fixed guess at it.
      "Retry-After": String(admission.retryAfterSeconds),
      ...quotaHeaders(admission),
    });
  }

  // Every response after admission carries the quota, so a client can pace itself and an
  // operator can see the ceiling working.
  return withHeaders(await completeRequest(request, key, model, env), quotaHeaders(admission));
}

async function completeRequest(request: Request, key: string, model: string, env: AgentEnv): Promise<Response> {
  const body = await readCappedBody(request, MAX_BODY_BYTES);
  if (!body.ok) return body.response;

  let parsed: { messages?: unknown; tools?: unknown; session?: unknown };
  try {
    parsed = JSON.parse(body.text) as typeof parsed;
  } catch {
    return fail(400, "无效的 JSON 请求体");
  }

  const messages = parsed.messages;
  if (!Array.isArray(messages) || messages.length === 0) {
    return fail(400, "缺少 messages 参数");
  }
  if (messages.length > MAX_MESSAGES) {
    return fail(400, "单次会话消息数已达上限，请点击「重来」");
  }

  const session =
    typeof parsed.session === "string" && SESSION_PATTERN.test(parsed.session) ? parsed.session : "ai-101-deck-demo";

  const base = env.OPENCODE_BASE_URL || DEFAULT_BASE_URL;

  let upstream: Response;
  try {
    upstream = await fetch(`${base.replace(/\/+$/, "")}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
        "User-Agent": "ai-101-deck-demo/2.0",
        "x-opencode-session": session,
      },
      // The client can choose messages and tools, never the model or the token budget.
      body: JSON.stringify({
        model,
        messages,
        ...(Array.isArray(parsed.tools) && parsed.tools.length ? { tools: parsed.tools } : {}),
        max_tokens: MAX_TOKENS,
      }),
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    });
  } catch (err) {
    const timedOut = (err as Error).name === "TimeoutError";
    console.error("[agent] upstream request failed:", err);
    return timedOut ? fail(504, "模型响应超时，请稍后再试") : fail(502, "模型服务暂时不可用，请稍后再试");
  }

  // The body read can also time out or be cut off: a completion is not done until the bytes
  // are in hand, so both joins of the exchange share one error boundary.
  let text: string;
  try {
    text = await readCapped(upstream.body, MAX_UPSTREAM_BYTES);
  } catch (err) {
    if (err instanceof PayloadTooLarge) {
      console.error("[agent] upstream body exceeded", MAX_UPSTREAM_BYTES, "bytes");
      return fail(502, "模型返回的内容过大");
    }
    const timedOut = (err as Error).name === "TimeoutError";
    console.error("[agent] upstream body read failed:", err);
    return timedOut ? fail(504, "模型响应超时，请稍后再试") : fail(502, "模型服务暂时不可用，请稍后再试");
  }

  // Only well-formed JSON crosses the boundary; a gateway HTML page must not reach the client
  // dressed up as an API answer.
  try {
    JSON.parse(text);
  } catch {
    console.error("[agent] upstream returned non-JSON:", upstream.status, text.slice(0, 200));
    return fail(502, `模型服务返回了异常响应（HTTP ${upstream.status}）`);
  }

  return json(upstream.status, text);
}
