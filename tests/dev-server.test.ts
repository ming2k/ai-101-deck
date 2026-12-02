import { createServer, type ViteDevServer } from "vite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

/*
 * The dev/preview server is where the deployment prefix, the SPA fallback and the agent adapter
 * meet, and it is the one surface a unit test on the handler cannot see. Every regression this
 * guards against was real: `/ai-101-deck/api/agent` used to fall through to the HTML fallback,
 * and `/ai-101-deck` — the URL printed on the closing slide — used to 404.
 *
 * A real Vite server on a real socket, no mocks. The environment is pinned rather than inherited:
 * `loadEnv(…, "")` merges the developer's `.env.local` and lets `process.env` win, so without
 * pinning this suite asserted one thing on a laptop (a key exists, so body validation runs) and
 * another in CI (no key, so every POST answered 503 first). That divergence hid until the first
 * CI run. The pinned base URL is a closed local port, so a case that ever slipped past body
 * validation would fail instantly instead of reaching a provider.
 */

const PINNED_ENV = {
  OPENCODE_API_KEY: "sk-dev-server-test-not-a-real-key",
  OPENCODE_BASE_URL: "http://127.0.0.1:1/v1",
  OPENCODE_MODEL: "deck-test-model",
} as const;

let server: ViteDevServer;
let origin: string;
let base: string;

const at = (path: string) => `${origin}${path}`;

beforeAll(async () => {
  for (const [key, value] of Object.entries(PINNED_ENV)) process.env[key] = value;
  server = await createServer({
    configFile: "vite.config.ts",
    logLevel: "silent",
    server: { port: 0, strictPort: false, host: "127.0.0.1" },
  });
  await server.listen();
  const resolved = server.resolvedUrls?.local?.[0];
  if (!resolved) throw new Error("dev server did not report a URL");
  base = server.config.base;
  const url = new URL(resolved);
  origin = `${url.protocol}//${url.host}`;
}, 60_000);

afterAll(async () => {
  await server?.close();
  for (const key of Object.keys(PINNED_ENV)) delete process.env[key];
});

describe("deployment base", () => {
  it("serves the slash-terminated mount", async () => {
    const res = await fetch(at(base));
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("text/html");
    expect(await res.text()).toContain('id="root"');
  });

  it("redirects the bare mount, which is the address the QR codes encode", async () => {
    const res = await fetch(at(base.replace(/\/$/, "")), { redirect: "manual" });
    expect(res.status).toBe(308);
    expect(res.headers.get("location")).toBe(base);
  });

  it("keeps the query string through that redirect", async () => {
    const res = await fetch(at(`${base.replace(/\/$/, "")}?from=qr`), { redirect: "manual" });
    expect(res.headers.get("location")).toBe(`${base}?from=qr`);
  });

  it("mounts every entry under the base", async () => {
    for (const [entry, title] of [
      ["present.html", "演讲"],
      ["print.html", "打印"],
    ]) {
      const res = await fetch(at(`${base}${entry}`));
      expect(res.status).toBe(200);
      expect(await res.text()).toContain(title);
    }
  });
});

describe("agent endpoint behind the prefix", () => {
  it("answers JSON instead of falling through to the SPA", async () => {
    const res = await fetch(at(`${base}api/agent`));
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("application/json");
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(await res.json()).toHaveProperty("configured");
  });

  it("rejects a malformed body with a JSON 400", async () => {
    const res = await fetch(at(`${base}api/agent`), { method: "POST", body: "{not json" });
    expect(res.status).toBe(400);
    expect((await res.json()).error.message).toBeTruthy();
  });

  it("enforces the byte cap over the wire", async () => {
    const res = await fetch(at(`${base}api/agent`), {
      method: "POST",
      body: JSON.stringify({ messages: [{ role: "user", content: "中".repeat(50_000) }] }),
    });
    expect(res.status).toBe(413);
  });

  it("rejects methods other than GET and POST", async () => {
    const res = await fetch(at(`${base}api/agent`), { method: "DELETE" });
    expect(res.status).toBe(405);
  });
});

describe("deployment metadata", () => {
  it("resolves the canonical token in the built-in HTML", async () => {
    const html = await (await fetch(at(base))).text();
    expect(html).not.toContain("%DECK_CANONICAL%");
    expect(html).toMatch(/<link rel="canonical" href="https:\/\/[^"]+\/ai-101-deck\/" \/>/);
  });
});
