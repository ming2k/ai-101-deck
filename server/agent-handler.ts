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

export type Admission = { ok: true } | { ok: false; scope: "client" | "global" };

export type RateLimiter = {
  admit(ip: string, limits: { perClient: number; global: number }, now?: number): Admission;
};

/**
 * A sliding one-minute window with two ceilings: per client (fairness) and global (the bill).
 *
 * State lives in the closure, so a process holds one instance and a test can hold its own —
 * the deterministic alternative to a module-level singleton that leaks between test cases.
 * `0` disables a ceiling.
 */
export function createRateLimiter(options: { windowMs?: number; maxBuckets?: number } = {}): RateLimiter {
  const windowMs = options.windowMs ?? RATE_WINDOW_MS;
  const maxBuckets = options.maxBuckets ?? MAX_RATE_BUCKETS;

  const clients = new Map<string, Window>();
  let globalWindow: Window = [];

  return {
    admit(ip, limits, now = Date.now()) {
      const cutoff = now - windowMs;
      const perClient = (clients.get(ip) ?? []).filter((t) => t > cutoff);
      const global = globalWindow.filter((t) => t > cutoff);

      // Charge the pruned windows even when rejecting, so stale entries do not linger.
      const store = () => {
        clients.set(ip, perClient);
        globalWindow = global;
      };

      if (limits.perClient > 0 && perClient.length >= limits.perClient) {
        store();
        return { ok: false, scope: "client" };
      }
      if (limits.global > 0 && global.length >= limits.global) {
        store();
        return { ok: false, scope: "global" };
      }

      // Only an admitted request is charged, so being turned away by the demo-wide ceiling
      // never costs a client its own budget.
      perClient.push(now);
      global.push(now);
      store();

      if (clients.size > maxBuckets) {
        for (const [key, hits] of clients) {
          const live = hits.filter((t) => t > cutoff);
          if (live.length === 0) clients.delete(key);
          else clients.set(key, live);
        }
      }
      return { ok: true };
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
 * Client identity for rate limiting.
 *
 * Falls back to a single shared `"unknown"` bucket when the platform reports no address:
 * that fails closed (tighter, not looser) and keeps the demo usable behind a proxy that
 * sends nothing. The order assumes the platform overwrites client-supplied values, which
 * Vercel, Cloudflare and mainstream proxies do.
 */
function clientIp(request: Request): string {
  const direct = request.headers.get("cf-connecting-ip") ?? request.headers.get("x-real-ip");
  if (direct) return direct.trim();
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  return "unknown";
}

type BodyResult = { ok: true; text: string } | { ok: false; response: Response };

/** `0` disables a ceiling; an unparseable value falls back to the documented default. */
function readLimit(raw: string | undefined, fallback: number): number {
  if (raw === undefined || raw === "") return fallback;
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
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
    return fail(503, "服务未配置 OPENCODE_API_KEY");
  }

  const perClient = readLimit(env.AGENT_RATE_LIMIT_PER_MIN, DEFAULT_RATE_LIMIT_PER_MIN);
  const global = readLimit(env.AGENT_GLOBAL_LIMIT_PER_MIN, DEFAULT_GLOBAL_LIMIT_PER_MIN);
  const admission = limiter.admit(clientIp(request), { perClient, global });
  if (!admission.ok) {
    // Same status, honest reason: one is "you are too fast", the other is "the demo is busy".
    const message =
      admission.scope === "client" ? "演示请求过于频繁，请稍后再试" : "演示整体请求量已达上限，请稍后再试";
    return fail(429, message, { "Retry-After": "60" });
  }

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
    typeof parsed.session === "string" && SESSION_PATTERN.test(parsed.session)
      ? parsed.session
      : "ai-101-deck-demo";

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
    return timedOut
      ? fail(504, "模型响应超时，请稍后再试")
      : fail(502, "模型服务暂时不可用，请稍后再试");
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
    return timedOut
      ? fail(504, "模型响应超时，请稍后再试")
      : fail(502, "模型服务暂时不可用，请稍后再试");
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
