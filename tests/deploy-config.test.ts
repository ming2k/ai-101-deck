import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/*
 * `vercel.json` is the only part of the deploy surface that no other test can see: it is
 * JSON that Vercel reads at deploy time, so a typo or a tightened directive only shows up in
 * production. Both mistakes have already happened once — a CSP without `font-src data:`
 * silently dropped the bundled font subsets, and a missing `installCommand` let the platform
 * guess how to install.
 */

const vercel = JSON.parse(readFileSync("vercel.json", "utf8")) as {
  framework: string;
  installCommand: string;
  buildCommand: string;
  outputDirectory: string;
  headers: { source: string; headers: { key: string; value: string }[] }[];
};

function headerFor(source: string, key: string) {
  return vercel.headers.find((entry) => entry.source === source)?.headers.find((h) => h.key === key)?.value;
}

describe("vercel config", () => {
  it("builds the way the repo is set up to build", () => {
    expect(vercel.framework).toBe("vite");
    expect(vercel.installCommand).toBe("npm ci");
    expect(vercel.buildCommand).toBe("npm run build");
    expect(vercel.outputDirectory).toBe("dist");
  });

  it("sets the security baseline on every response", () => {
    const expected = {
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "strict-origin-when-cross-origin",
      "X-Frame-Options": "SAMEORIGIN",
      "Strict-Transport-Security": expect.stringContaining("max-age="),
      "Permissions-Policy": expect.stringContaining("camera=()"),
    };
    for (const [key, value] of Object.entries(expected)) {
      expect(headerFor("/(.*)", key), key).toEqual(value);
    }
  });

  it("keeps the CSP compatible with what the app actually loads", () => {
    const csp = headerFor("/(.*)", "Content-Security-Policy") ?? "";
    // Fonts ship as data-URI subsets from @fontsource: without `data:` they are dropped
    // silently and the deck falls back to system fonts.
    expect(csp).toContain("font-src 'self' data:");
    // BYOK talks straight to any HTTPS provider from the browser.
    expect(csp).toContain("connect-src 'self' https:");
    // The Vercel agent endpoint and bundled audio are same-origin.
    expect(csp).toContain("media-src 'self'");
    expect(csp).toContain("img-src 'self' data:");
    // Hardening that must not be dropped when the policy is edited.
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("base-uri 'self'");
    expect(csp).toContain("frame-ancestors 'self'");
    expect(csp).not.toContain("unsafe-eval");
  });

  it("caches immutable assets forever and nothing else by accident", () => {
    expect(headerFor("/assets/(.*)", "Cache-Control")).toContain("immutable");
    expect(headerFor("/(present|print).html", "Cache-Control")).toContain("must-revalidate");
  });
});

describe("toolchain pinning", () => {
  it("declares the Node version CI and Vercel should use, consistently", () => {
    const pkg = JSON.parse(readFileSync("package.json", "utf8")) as { engines?: { node?: string } };
    const nvmrc = readFileSync(".nvmrc", "utf8").trim();
    const minimum = pkg.engines?.node?.match(/(\d+)\.(\d+)/);

    if (!minimum) throw new Error("package.json must declare engines.node");
    const [major, minor] = [Number(minimum[1]), Number(minimum[2])];
    const [pinnedMajor, pinnedMinor] = nvmrc.split(".").map(Number);
    expect(pinnedMajor).toBeGreaterThanOrEqual(major);
    if (pinnedMajor === major) expect(pinnedMinor).toBeGreaterThanOrEqual(minor);
  });
});
