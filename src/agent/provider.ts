import { assetUrl } from "../deck/mode";

export type ProviderPresetId = "deepseek" | "openai" | "qwen" | "moonshot" | "custom";

export type ProviderPreset = {
  id: ProviderPresetId;
  label: string;
  baseUrl: string;
  model: string;
  keyPlaceholder: string;
  docHint: string;
};

export const PROVIDER_PRESETS: ProviderPreset[] = [
  {
    id: "deepseek",
    label: "DeepSeek（默认）",
    baseUrl: "https://api.deepseek.com/v1",
    model: "deepseek-chat",
    keyPlaceholder: "sk-...",
    docHint: "支持 deepseek-chat / deepseek-reasoner，浏览器可直连",
  },
  {
    id: "openai",
    label: "OpenAI",
    baseUrl: "https://api.openai.com/v1",
    model: "gpt-4o-mini",
    keyPlaceholder: "sk-proj-...",
    docHint: "兼容官方 OpenAI API 或任意中转地址",
  },
  {
    id: "qwen",
    label: "通义千问",
    baseUrl: "https://dashscope.aliyuncs.com/compatible-mode/v1",
    model: "qwen-plus",
    keyPlaceholder: "sk-...",
    docHint: "阿里云百炼 OpenAI 兼容接口",
  },
  {
    id: "moonshot",
    label: "Kimi",
    baseUrl: "https://api.moonshot.cn/v1",
    model: "kimi-k2-0711-preview",
    keyPlaceholder: "sk-...",
    docHint: "Moonshot AI 开放平台",
  },
  {
    id: "custom",
    label: "自定义兼容接口",
    baseUrl: "",
    model: "",
    keyPlaceholder: "填入你的 API Key",
    docHint: "任意支持 OpenAI Chat Completions + Function Calling 的服务",
  },
];

export type CustomProviderConfig = {
  presetId: ProviderPresetId;
  baseUrl: string;
  apiKey: string;
  model: string;
  verified: boolean;
};

export type ServerProbeResult = {
  configured: boolean;
  model?: string;
};

const STORAGE_KEY = "ai-101-deck-agent-provider-v1";

export function defaultProviderConfig(): CustomProviderConfig {
  const ds = PROVIDER_PRESETS[0];
  return {
    presetId: ds.id,
    baseUrl: ds.baseUrl,
    apiKey: "",
    model: ds.model,
    verified: false,
  };
}

export function loadProviderConfig(): CustomProviderConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultProviderConfig();
    const parsed = JSON.parse(raw) as Partial<CustomProviderConfig>;
    return {
      presetId: parsed.presetId ?? "deepseek",
      baseUrl: typeof parsed.baseUrl === "string" ? parsed.baseUrl : PROVIDER_PRESETS[0].baseUrl,
      apiKey: typeof parsed.apiKey === "string" ? parsed.apiKey : "",
      model: typeof parsed.model === "string" ? parsed.model : PROVIDER_PRESETS[0].model,
      verified: Boolean(parsed.verified && parsed.apiKey && parsed.baseUrl && parsed.model),
    };
  } catch {
    return defaultProviderConfig();
  }
}

export function saveProviderConfig(cfg: CustomProviderConfig) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg));
  } catch {
    /* storage unavailable */
  }
}

export function clearProviderConfig() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* ignore */
  }
}

/**
 * Normalize user-provided base URL into a `/chat/completions` endpoint.
 *
 * HTTPS only, because that is what the deployed page can actually reach: its
 * `Content-Security-Policy` allows `connect-src 'self' https:`. Accepting `http://` here would
 * let the user type an address the browser then silently blocks — a validation rule and the
 * security policy have to agree.
 */
export function resolveCompletionsUrl(baseUrl: string): string {
  const trimmed = baseUrl.trim().replace(/\/+$/, "");
  if (!trimmed) throw new Error("请填写 Provider URL");
  if (!/^https:\/\//i.test(trimmed)) {
    throw new Error("Provider URL 必须用 https:// 开头（浏览器只允许直连 HTTPS 接口）");
  }
  if (/\/chat\/completions$/i.test(trimmed)) return trimmed;
  return `${trimmed}/chat/completions`;
}

/** Probe whether the host server (`/api/agent`) already has an API key configured. */
export async function probeServerAgent(): Promise<ServerProbeResult> {
  try {
    const res = await fetch(assetUrl("/api/agent"), {
      method: "GET",
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return { configured: false };
    const ct = res.headers.get("content-type") ?? "";
    if (!ct.includes("application/json")) return { configured: false };
    const data = (await res.json()) as { configured?: boolean; model?: string };
    return { configured: Boolean(data?.configured), model: data?.model };
  } catch {
    return { configured: false };
  }
}

function humanizeHttpError(status: number, rawMsg?: string): string {
  if (status === 401) return "API Key 无效或未授权（HTTP 401）";
  if (status === 402) return "账户余额不足，请检查充值状态（HTTP 402）";
  if (status === 403) return `没有访问该模型的权限（HTTP 403）${rawMsg ? `：${rawMsg}` : ""}`;
  if (status === 404) return `接口地址或模型名不存在（HTTP 404）${rawMsg ? `：${rawMsg}` : ""}`;
  if (status === 429) return "请求频率超限或额度用尽（HTTP 429）";
  return rawMsg ? `HTTP ${status}：${rawMsg}` : `服务返回错误（HTTP ${status}）`;
}

export type VerifyResult =
  | { ok: true; latencyMs: number }
  | { ok: false; message: string };

/**
 * Send a tiny chat completion probe directly to the configured provider to confirm
 * the URL, API key, model name, and browser CORS connectivity all work.
 */
export async function verifyProviderConfig(cfg: CustomProviderConfig): Promise<VerifyResult> {
  if (!cfg.apiKey.trim()) return { ok: false, message: "请输入 API Key" };
  if (!cfg.model.trim()) return { ok: false, message: "请填写模型名称（例如 deepseek-chat）" };

  let endpoint: string;
  try {
    endpoint = resolveCompletionsUrl(cfg.baseUrl);
  } catch (err) {
    return { ok: false, message: (err as Error).message };
  }

  const started = performance.now();
  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${cfg.apiKey.trim()}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: cfg.model.trim(),
        messages: [{ role: "user", content: "hi" }],
        max_tokens: 8,
      }),
      signal: AbortSignal.timeout(15_000),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const msg = data?.error?.message ?? data?.message;
      return { ok: false, message: humanizeHttpError(res.status, msg) };
    }
    if (!data?.choices?.length) {
      return { ok: false, message: "接口已连通，但未返回标准 OpenAI choices 格式" };
    }
    return { ok: true, latencyMs: Math.round(performance.now() - started) };
  } catch (err) {
    const e = err as Error;
    if (e.name === "TimeoutError" || e.name === "AbortError") {
      return { ok: false, message: "连接超时（15s），请检查网络或 Provider URL" };
    }
    return {
      ok: false,
      message: "无法连接到该接口（可能是网络不通或目标服务未开启浏览器 CORS）",
    };
  }
}

/** Direct browser-to-provider chat completion call for BYOK mode. */
export async function callCustomProvider(
  cfg: CustomProviderConfig,
  payload: { messages: unknown[]; tools?: unknown[] },
) {
  const endpoint = resolveCompletionsUrl(cfg.baseUrl);
  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${cfg.apiKey.trim()}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: cfg.model.trim(),
      messages: payload.messages,
      ...(payload.tools?.length ? { tools: payload.tools } : {}),
      max_tokens: 2048,
    }),
    signal: AbortSignal.timeout(60_000),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = data?.error?.message ?? data?.message;
    throw new Error(humanizeHttpError(res.status, msg));
  }
  return data;
}
