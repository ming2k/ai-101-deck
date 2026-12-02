import { beforeEach, describe, expect, it } from "vitest";
import {
  type CustomProviderConfig,
  clearProviderConfig,
  defaultProviderConfig,
  loadProviderConfig,
  PROVIDER_PRESETS,
  resolveCompletionsUrl,
  saveProviderConfig,
  verifyProviderConfig,
} from "../src/agent/provider.ts";

/*
 * BYOK is the fallback when the deployment has no server key, so its validation rules are part
 * of the product: a mis-typed base URL has to fail loudly in the panel, not silently in the
 * browser's CSP. These tests never touch the network.
 */

/** Minimal localStorage so the persistence path is exercised rather than skipped by a throw. */
function stubStorage() {
  const data = new Map<string, string>();
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: (key: string) => data.get(key) ?? null,
      setItem: (key: string, value: string) => void data.set(key, value),
      removeItem: (key: string) => void data.delete(key),
    },
  });
}

beforeEach(stubStorage);

describe("provider URL normalisation", () => {
  it("appends the completions path once", () => {
    expect(resolveCompletionsUrl("https://api.deepseek.com/v1")).toBe("https://api.deepseek.com/v1/chat/completions");
    expect(resolveCompletionsUrl("https://api.deepseek.com/v1/")).toBe("https://api.deepseek.com/v1/chat/completions");
    expect(resolveCompletionsUrl("  https://x.dev/v1  ")).toBe("https://x.dev/v1/chat/completions");
  });

  it("keeps a full endpoint untouched", () => {
    expect(resolveCompletionsUrl("https://x.dev/v1/chat/completions")).toBe("https://x.dev/v1/chat/completions");
  });

  it("refuses plain http, which the page CSP would block anyway", () => {
    expect(() => resolveCompletionsUrl("http://localhost:8000/v1")).toThrow(/https/);
  });

  it("refuses anything that is not an absolute https URL", () => {
    for (const bad of ["", "   ", "api.deepseek.com", "javascript:alert(1)", "ftp://x.dev"]) {
      expect(() => resolveCompletionsUrl(bad), bad).toThrow();
    }
  });
});

describe("verification preconditions", () => {
  const base = defaultProviderConfig();

  it("reports a missing key without a request", async () => {
    await expect(verifyProviderConfig({ ...base, apiKey: "  " })).resolves.toEqual({
      ok: false,
      message: expect.stringContaining("API Key"),
    });
  });

  it("reports a missing model without a request", async () => {
    await expect(verifyProviderConfig({ ...base, apiKey: "sk-x", model: " " })).resolves.toEqual({
      ok: false,
      message: expect.stringContaining("模型"),
    });
  });

  it("surfaces a bad URL through the same channel as a bad key", async () => {
    const result = await verifyProviderConfig({ ...base, apiKey: "sk-x", baseUrl: "http://x.dev/v1" });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.message).toContain("https");
  });
});

describe("persistence", () => {
  it("round-trips a verified config", () => {
    const cfg: CustomProviderConfig = {
      presetId: "openai",
      baseUrl: "https://api.openai.com/v1",
      apiKey: "sk-test",
      model: "gpt-4o-mini",
      verified: true,
    };
    saveProviderConfig(cfg);
    expect(loadProviderConfig()).toEqual(cfg);
  });

  it("drops a `verified` flag that has nothing left to verify", () => {
    saveProviderConfig({ ...defaultProviderConfig(), apiKey: "", verified: true });
    expect(loadProviderConfig().verified).toBe(false);
  });

  it("falls back to the DeepSeek default for unreadable state", () => {
    localStorage.setItem("ai-101-deck-agent-provider-v1", "{not json");
    expect(loadProviderConfig()).toEqual(defaultProviderConfig());
  });

  it("forgets everything on clear", () => {
    saveProviderConfig({ ...defaultProviderConfig(), apiKey: "sk-test", verified: true });
    clearProviderConfig();
    expect(loadProviderConfig().apiKey).toBe("");
  });
});

describe("presets", () => {
  it("every preset but `custom` is a working HTTPS endpoint", () => {
    for (const preset of PROVIDER_PRESETS.filter((p) => p.id !== "custom")) {
      expect(() => resolveCompletionsUrl(preset.baseUrl), preset.id).not.toThrow();
      expect(preset.model.length, preset.id).toBeGreaterThan(0);
    }
  });

  it("`custom` ships empty so the user must fill it in", () => {
    const custom = PROVIDER_PRESETS.find((p) => p.id === "custom")!;
    expect(custom.baseUrl).toBe("");
  });
});
