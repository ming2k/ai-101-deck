import { defineConfig, loadEnv, type Plugin } from "vite";
import react from "@vitejs/plugin-react";

/*
 * A tiny server-side proxy for the live agent demo.
 * The API key lives in .env.local (git-ignored) and never reaches the browser:
 * the page posts to /api/agent, this middleware adds the key and forwards it.
 * Works for both `npm run dev` and `npm run preview`.
 */
type Req = AsyncIterable<Uint8Array | string> & { url?: string; method?: string };
type Res = { statusCode: number; setHeader(k: string, v: string): void; end(body?: string): void };

function agentProxy(env: Record<string, string>): Plugin {
  const base = env.OPENCODE_BASE_URL || "https://opencode.ai/inference/go/openai/v1";
  const model = env.OPENCODE_MODEL || "deepseek-v4.1-flash";

  const send = (res: Res, status: number, body: unknown) => {
    res.statusCode = status;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.end(typeof body === "string" ? body : JSON.stringify(body));
  };

  const handler = async (req: Req, res: Res, next: () => void) => {
    if (!req.url?.startsWith("/api/agent")) return next();
    if (req.method !== "POST") return send(res, 405, { error: { message: "POST only" } });
    const key = env.OPENCODE_API_KEY;
    if (!key) return send(res, 500, { error: { message: "缺少 OPENCODE_API_KEY：请在 .env.local 里配置" } });

    try {
      let raw = "";
      for await (const chunk of req) {
        raw += typeof chunk === "string" ? chunk : new TextDecoder().decode(chunk);
        if (raw.length > 400_000) return send(res, 413, { error: { message: "请求太大" } });
      }
      const { messages, tools, session } = JSON.parse(raw);
      const upstream = await fetch(`${base}/chat/completions`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${key}`,
          "Content-Type": "application/json",
          "User-Agent": "ai-101-deck-demo/1.0",
          "x-opencode-session": String(session || "ai-101-deck-demo"),
        },
        body: JSON.stringify({ model, messages, ...(tools?.length ? { tools } : {}), max_tokens: 4096 }),
        signal: AbortSignal.timeout(90_000),
      });
      send(res, upstream.status, await upstream.text());
    } catch (err) {
      send(res, 502, { error: { message: `连不上模型：${(err as Error).message}` } });
    }
  };

  return {
    name: "agent-proxy",
    configureServer(server) { server.middlewares.use(handler as never); },
    configurePreviewServer(server) { server.middlewares.use(handler as never); },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, ".", "OPENCODE_");
  return { plugins: [react(), agentProxy(env)] };
});
