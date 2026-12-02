import { Readable } from "node:stream";
import type { IncomingMessage, ServerResponse } from "node:http";
import { defineConfig, loadEnv, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import { BASE_PATH, DECK_CANONICAL } from "./site.config.mjs";
import { handleAgentRequest, type AgentEnv } from "./server/agent-handler.ts";

/**
 * Dev/preview proxy for `/api/agent`.
 *
 * It is a thin adapter, not a second implementation: the same `handleAgentRequest` that runs
 * on Vercel and Cloudflare serves local dev, so limits, error codes and the upstream payload
 * cannot drift between the rehearsal laptop and the deployed site. Rate limiting is disabled
 * here on purpose — a rehearsal must never be throttled.
 */
function agentProxy(env: Record<string, string>, base: string): Plugin {
  const bodyless = new Set(["GET", "HEAD"]);

  const middleware = async (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    const incoming = new URL(req.url ?? "/", "http://127.0.0.1");
    // The built app asks for `${base}api/agent`; dev middleware sees the path verbatim,
    // so strip the deployment prefix before matching.
    const path = base !== "/" && incoming.pathname.startsWith(base)
      ? incoming.pathname.slice(base.length - 1)
      : incoming.pathname;
    if (path !== "/api/agent") return next();

    const headers = new Headers();
    for (const [name, value] of Object.entries(req.headers)) {
      if (value !== undefined) headers.set(name, Array.isArray(value) ? value.join(",") : String(value));
    }

    const request = new Request(`http://127.0.0.1${incoming.pathname}${incoming.search}`, {
      method: req.method,
      headers,
      body: req.method && bodyless.has(req.method) ? undefined : (Readable.toWeb(req) as ReadableStream),
      // Required by undici when streaming a request body.
      duplex: "half",
    } as RequestInit);

    const response = await handleAgentRequest(request, { ...env, AGENT_RATE_LIMIT_PER_MIN: "0" }).catch(
      // A bug in the handler must surface as a clean JSON 500, never as a hung request.
      (err: unknown) => {
        console.error("[agent-proxy] handler threw:", err);
        return new Response(JSON.stringify({ error: { message: "代理内部错误" } }), {
          status: 500,
          headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
        });
      },
    );

    res.statusCode = response.status;
    response.headers.forEach((value, key) => res.setHeader(key, value));
    if (!response.body) return void res.end();
    Readable.fromWeb(response.body as never)
      .on("error", () => res.destroy())
      .pipe(res);
  };

  return {
    name: "agent-proxy",
    configureServer(server) {
      server.middlewares.use(middleware as never);
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware as never);
    },
  };
}

/**
 * Fill the deployment-dependent `%DECK_*%` tokens in the HTML entries from `site.config.mjs`,
 * so canonical/OG URLs cannot drift from the QR codes and the asset base.
 */
function deckMetaPlugin(): Plugin {
  const tokens: Record<string, string> = { "%DECK_CANONICAL%": DECK_CANONICAL };
  return {
    name: "deck-meta",
    transformIndexHtml(html) {
      return Object.entries(tokens).reduce((acc, [token, value]) => acc.replaceAll(token, value), html);
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, ".", "") as AgentEnv & Record<string, string>;
  const base = env.VITE_BASE || BASE_PATH;

  return {
    base,
    plugins: [react(), agentProxy(env, base), deckMetaPlugin()],
    build: {
      // One HTML entry per scenario: each bundle carries only its own slide set.
      rollupOptions: {
        input: {
          web: "index.html",
          present: "present.html",
          print: "print.html",
        },
        output: {
          // Rolldown's default grouping is "shared by ≥2 entries", which happily puts the
          // live agent demo into the chunk that all three entries share — so `print.html`
          // would download it too. Pin the scenario-only modules to their own chunks; every
          // other module is genuinely common and can be grouped automatically.
          codeSplitting: {
            // Do not pull a group's whole dependency subtree along: the print group would
            // otherwise absorb the shared slide components.
            includeDependenciesRecursively: false,
            groups: [
              {
                name: "scenario-print",
                test: /src[\\/](slides[\\/]print\.tsx|agent[\\/]AgentDemoPrint\.tsx|sections[\\/]HarnessTimelinePrint\.tsx|deck[\\/]PrintDeck\.tsx)$/,
                priority: 40,
                minSize: 0,
              },
              {
                name: "scenario-present",
                test: /src[\\/](slides[\\/]present\.tsx|sections[\\/]ModelAudienceSlide\.tsx|deck[\\/]Presenter\.tsx)$/,
                priority: 40,
                minSize: 0,
              },
              {
                name: "scenario-live",
                test: /src[\\/](slides[\\/]live\.tsx|agent[\\/](AgentDemo|provider)\.tsx?|sections[\\/]EvolutionSlides\.tsx)$/,
                priority: 40,
                minSize: 0,
              },
              { name: "vendor", test: /node_modules/, priority: 10 },
            ],
          },
        },
      },
    },
  };
});
