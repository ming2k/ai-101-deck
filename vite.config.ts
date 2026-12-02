import type { IncomingMessage, ServerResponse } from "node:http";
import { Readable } from "node:stream";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv, type Plugin } from "vite";
import { type AgentEnv, handleAgentRequest } from "./server/agent-handler.ts";
import { BASE_PATH, DECK_CANONICAL, DECK_OG_IMAGE } from "./site.config.mjs";

/** Headers that describe one connection, not the message: never forwarded through a proxy. */
const HOP_BY_HOP = new Set([
  "connection",
  "keep-alive",
  "proxy-authenticate",
  "proxy-authorization",
  "te",
  "trailer",
  "transfer-encoding",
  "upgrade",
]);

/**
 * Redirect `…/ai-101-deck` to `…/ai-101-deck/`.
 *
 * That bare form is what the QR codes on the closing slide encode. Vite's dev and preview
 * servers only serve the slash-terminated mount, so without this the single most important URL
 * in the deck is the only one that 404s locally — and a locally broken URL is a URL nobody
 * notices breaking in production.
 */
function baseTrailingSlash(base: string): Plugin {
  const bare = base.replace(/\/$/, "");
  if (!bare) return { name: "deck-base-trailing-slash" };

  const middleware = (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    const incoming = new URL(req.url ?? "/", "http://127.0.0.1");
    if (incoming.pathname !== bare) return next();
    res.statusCode = 308;
    res.setHeader("Location", `${bare}/${incoming.search}`);
    res.end();
  };

  return {
    name: "deck-base-trailing-slash",
    configureServer(server) {
      server.middlewares.use(middleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware);
    },
  };
}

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
    // The built app asks for `${base}api/agent`; the dev middleware sees the path verbatim,
    // so strip the deployment prefix before matching. Without this the request would fall
    // through to Vite's SPA fallback and answer with HTML instead of JSON.
    const path =
      base !== "/" && incoming.pathname.startsWith(base)
        ? `/${incoming.pathname.slice(base.length)}`
        : incoming.pathname;
    if (path !== "/api/agent") return next();

    const headers = new Headers();
    for (const [name, value] of Object.entries(req.headers)) {
      // A proxy must not forward hop-by-hop headers: the body is re-streamed, so the original
      // framing (`transfer-encoding`, `connection`, …) no longer describes the request.
      if (value === undefined || HOP_BY_HOP.has(name.toLowerCase())) continue;
      headers.set(name, Array.isArray(value) ? value.join(",") : String(value));
    }

    const request = new Request(`http://127.0.0.1${incoming.pathname}${incoming.search}`, {
      method: req.method,
      headers,
      body: req.method && bodyless.has(req.method) ? undefined : (Readable.toWeb(req) as ReadableStream),
      // Required by undici when streaming a request body.
      duplex: "half",
    } as RequestInit);

    const response = await handleAgentRequest(request, {
      ...env,
      // A rehearsal must never be throttled, and local load is one trusted person.
      AGENT_RATE_LIMIT_PER_MIN: "0",
      AGENT_GLOBAL_LIMIT_PER_MIN: "0",
    }).catch(
      // A bug in the handler must surface as clean JSON, never as a hung request.
      (err: unknown) => {
        console.error("[agent-proxy] handler threw:", err);
        return new Response(JSON.stringify({ error: { message: "代理内部错误" } }), {
          status: 500,
          headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
        });
      },
    );

    // The handler can answer before reading the whole body (413). Discard what is still in
    // flight so the socket is not left half-consumed, then answer.
    if (!req.readableEnded) req.resume();

    res.statusCode = response.status;
    response.headers.forEach((value, key) => {
      res.setHeader(key, value);
    });
    if (!response.body) return void res.end();
    Readable.fromWeb(response.body as never)
      .on("error", () => res.destroy())
      .pipe(res);
  };

  return {
    name: "agent-proxy",
    configureServer(server) {
      server.middlewares.use(middleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware);
    },
  };
}

/**
 * Deployment-dependent placeholders in the HTML entries, filled at build time from
 * `site.config.mjs`, so canonical/OG URLs cannot drift from the QR codes and the asset base.
 *
 * Exported so a test can prove every `%DECK_*%` token that appears in an entry is one of
 * these: a typo would otherwise ship as a literal `%DECK_…%` in a meta tag nobody looks at.
 */
export function deckMetaTokens(): Record<string, string> {
  return {
    "%DECK_CANONICAL%": DECK_CANONICAL,
    "%DECK_OG_IMAGE%": DECK_OG_IMAGE,
  };
}

function deckMetaPlugin(): Plugin {
  const tokens = deckMetaTokens();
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
    plugins: [react(), baseTrailingSlash(base), agentProxy(env, base), deckMetaPlugin()],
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
