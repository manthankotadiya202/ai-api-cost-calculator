import type { Change, CrossCheck, Model, Overrides, Prices } from "./types";

/** LiteLLM provider key -> our provider slug. Only first-party APIs are listed. */
export const PROVIDER_MAP: Record<string, string> = {
  openai: "openai",
  anthropic: "anthropic",
  gemini: "google",
  xai: "xai",
  deepseek: "deepseek",
  mistral: "mistral",
  cohere_chat: "cohere",
  moonshot: "moonshot",
  zai: "zai",
  minimax: "minimax",
};

/** OpenRouter author prefix -> our provider slug, for cross-checking. */
export const OPENROUTER_MAP: Record<string, string> = {
  openai: "openai",
  anthropic: "anthropic",
  google: "google",
  "x-ai": "xai",
  deepseek: "deepseek",
  mistralai: "mistral",
  cohere: "cohere",
  moonshotai: "moonshot",
  "z-ai": "zai",
  minimax: "minimax",
};

const EXCLUDE =
  /(audio|realtime|tts|transcri|whisper|embed|image|moderation|guard|robotics|search-preview|deep-research|computer-use|voxtral|ocr|codex-mini-latest)/i;

/** Model families and the provider that makes them. */
const FOREIGN: [RegExp, string][] = [
  [/(^|-)glm/i, "zai"],
  [/(^|-)deepseek/i, "deepseek"],
  [/(^|-)kimi/i, "moonshot"],
  [/^gpt-oss/i, "openai"],
  [/(^|-)(qwen|llama|gemma)/i, "__none__"],
];

/** Dated snapshot suffixes such as -2025-04-14, -20251001, -03-2025, -0309. */
const DATE_SUFFIX = /-(\d{4}-\d{2}-\d{2}|\d{8}|\d{2}-\d{4}|\d{4})$/;

const PER_MILLION = 1_000_000;

/** USD per token -> USD per 1M tokens, rounded to avoid float noise. */
export function perMillion(v: unknown): number | undefined {
  if (v === null || v === undefined || v === "") return undefined;
  const n = typeof v === "string" ? Number(v) : (v as number);
  if (!Number.isFinite(n) || n < 0) return undefined;
  return Math.round(n * PER_MILLION * 1e6) / 1e6;
}

export function stripProviderPrefix(key: string): string {
  const i = key.indexOf("/");
  return i === -1 ? key : key.slice(i + 1);
}

const UPPER: Record<string, string> = {
  gpt: "GPT",
  glm: "GLM",
  oss: "OSS",
  ai: "AI",
  api: "API",
  it: "IT",
  deepseek: "DeepSeek",
  minimax: "MiniMax",
};

/**
 * "claude-sonnet-5-5" -> "Claude Sonnet 5.5"
 * "gpt-4.1-mini" (openai) -> "GPT-4.1 mini"   (OpenAI writes its suffixes in lower case)
 * "o3-pro" (openai) -> "o3 pro"
 */
export function displayName(model: string, provider = ""): string {
  const lowerSuffixes = provider === "openai";
  const parts = model.split("-");
  const out: string[] = [];
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i];
    const prev = out[out.length - 1];
    // Join version numbers split by dashes: "5-5" -> "5.5" (but not dates like 1206).
    if (/^\d{1,2}$/.test(p) && prev && /(^|[^\d.])\d{1,2}$/.test(prev)) {
      out[out.length - 1] = `${prev}.${p}`;
      continue;
    }
    const lower = p.toLowerCase();
    if (UPPER[lower]) out.push(UPPER[lower]);
    else if (/^\d/.test(p)) out.push(p.replace(/(\d)b$/i, "$1B")); // 32b -> 32B, 4o stays 4o
    else if (lowerSuffixes && i > 0) out.push(lower);
    else if (lowerSuffixes && /^o\d/.test(lower)) out.push(lower);
    else if (/^[a-z]\d/.test(lower)) out.push(p.toUpperCase()); // r1 -> R1, v3 -> V3, k2 -> K2
    else out.push(p.charAt(0).toUpperCase() + p.slice(1));
  }
  // OpenAI style keeps the dash: "GPT-4.1 mini".
  return out.join(" ").replace(/^GPT (\d)/, "GPT-$1");
}

type RawEntry = Record<string, unknown>;

function num(e: RawEntry, k: string): number | undefined {
  return perMillion(e[k]);
}

function bool(e: RawEntry, k: string): boolean {
  return e[k] === true;
}

/** Turn LiteLLM's price file into our list of first-party chat models. */
export function normalizeLiteLLM(raw: Record<string, unknown>, today: string): Model[] {
  const byId = new Map<string, Model>();

  for (const [key, value] of Object.entries(raw)) {
    if (!value || typeof value !== "object" || key === "sample_spec") continue;
    const e = value as RawEntry;
    const provider = PROVIDER_MAP[String(e.litellm_provider)];
    if (!provider) continue;
    if (e.mode !== "chat" && e.mode !== "responses") continue;
    if (key.startsWith("ft:")) continue;
    if (typeof e.deprecation_date === "string" && e.deprecation_date < today) continue;

    const model = stripProviderPrefix(key);
    if (EXCLUDE.test(model)) continue;

    const input = num(e, "input_cost_per_token");
    const output = num(e, "output_cost_per_token");
    if (input === undefined || output === undefined) continue;
    if (input === 0 && output === 0) continue;

    const price: Prices = { input, output };
    const cacheRead = num(e, "cache_read_input_token_cost");
    const cacheWrite = num(e, "cache_creation_input_token_cost");
    const batchInput = num(e, "input_cost_per_token_batches");
    const batchOutput = num(e, "output_cost_per_token_batches");
    if (cacheRead !== undefined) price.cacheRead = cacheRead;
    if (cacheWrite !== undefined) price.cacheWrite = cacheWrite;
    if (batchInput !== undefined) price.batchInput = batchInput;
    if (batchOutput !== undefined) price.batchOutput = batchOutput;

    // Long-context tier: any "above_<N>k_tokens" price. Use the lowest threshold if there are several.
    let longContext: Model["longContext"];
    const tiers = Object.keys(e)
      .map((k) => /^input_cost_per_token_above_(\d+)k_tokens$/.exec(k)?.[1])
      .filter((t): t is string => Boolean(t))
      .sort((a, b) => Number(a) - Number(b));
    for (const t of tiers) {
      const li = num(e, `input_cost_per_token_above_${t}k_tokens`);
      const lo = num(e, `output_cost_per_token_above_${t}k_tokens`);
      if (li !== undefined && lo !== undefined) {
        longContext = { threshold: Number(t) * 1000, input: li, output: lo };
        const lc = num(e, `cache_read_input_token_cost_above_${t}k_tokens`);
        if (lc !== undefined) longContext.cacheRead = lc;
        break;
      }
    }

    const m: Model = {
      id: `${provider}/${model}`,
      provider,
      model,
      name: displayName(model, provider),
      contextWindow: typeof e.max_input_tokens === "number" ? e.max_input_tokens : undefined,
      maxOutput: typeof e.max_output_tokens === "number" ? e.max_output_tokens : undefined,
      price,
      longContext,
      features: {
        vision: bool(e, "supports_vision"),
        functionCalling: bool(e, "supports_function_calling"),
        reasoning: bool(e, "supports_reasoning"),
        promptCaching: bool(e, "supports_prompt_caching") || cacheRead !== undefined,
        webSearch: bool(e, "supports_web_search"),
      },
      deprecationDate: typeof e.deprecation_date === "string" ? e.deprecation_date : undefined,
      sourceKey: key,
    };
    if (!m.longContext) delete m.longContext;
    if (!m.deprecationDate) delete m.deprecationDate;
    if (m.contextWindow === undefined) delete m.contextWindow;
    if (m.maxOutput === undefined) delete m.maxOutput;

    // LiteLLM lists some models twice (with and without a provider prefix); keep the first.
    if (!byId.has(m.id)) byId.set(m.id, m);
  }

  // Models resold by another provider, such as GLM or DeepSeek on Mistral, belong to their maker.
  for (const m of [...byId.values()]) {
    if (FOREIGN.some(([re, owner]) => re.test(m.model) && m.provider !== owner)) byId.delete(m.id);
  }

  // Collapse dated snapshots and "-latest" aliases of one model at one price into a single entry.
  // Preference: the plain name, then "-latest", then the newest dated snapshot.
  const groups = new Map<string, Model[]>();
  for (const m of byId.values()) {
    const base = m.model.replace(/-latest$/, "").replace(DATE_SUFFIX, "").replace(/-latest$/, "").replace(/\./g, "-");
    const key = `${m.provider}/${base}|${m.price.input}|${m.price.output}`;
    groups.set(key, [...(groups.get(key) ?? []), m]);
  }
  const kept: Model[] = [];
  for (const [key, list] of groups) {
    if (list.length === 1) {
      kept.push(list[0]);
      continue;
    }
    const base = key.split("|")[0].split("/").slice(1).join("/");
    const pick =
      list.find((m) => m.model.replace(/\./g, "-") === base && m.model.includes(".")) ??
      list.find((m) => m.model === base) ??
      list.find((m) => m.model.endsWith("-latest")) ??
      [...list].sort((a, b) => b.model.localeCompare(a.model))[0];
    kept.push(pick);
  }

  return kept.sort((a, b) => a.id.localeCompare(b.id));
}

/** Loose key used to match the same model across sources. */
export function matchKey(provider: string, model: string): string {
  return `${provider}/${model.toLowerCase().replace(/\./g, "-").replace(DATE_SUFFIX, "")}`;
}

/** Build provider/model -> prices from OpenRouter's public /models response. */
export function indexOpenRouter(raw: unknown): Map<string, { input: number; output: number }> {
  const out = new Map<string, { input: number; output: number }>();
  const list = (raw as { data?: unknown[] })?.data;
  if (!Array.isArray(list)) return out;
  for (const item of list) {
    const it = item as { id?: string; pricing?: Record<string, unknown> };
    if (!it.id || !it.pricing || it.id.endsWith(":free")) continue;
    const [author, ...rest] = it.id.split("/");
    const provider = OPENROUTER_MAP[author];
    if (!provider || rest.length === 0) continue;
    const input = perMillion(it.pricing.prompt);
    const output = perMillion(it.pricing.completion);
    if (input === undefined || output === undefined) continue;
    out.set(matchKey(provider, rest.join("/")), { input, output });
  }
  return out;
}

function within1pct(a: number, b: number): boolean {
  if (a === b) return true;
  return Math.abs(a - b) / Math.max(a, b) <= 0.01;
}

export function applyCrossCheck(models: Model[], index: Map<string, { input: number; output: number }>): Model[] {
  return models.map((m) => {
    const hit = index.get(matchKey(m.provider, m.model));
    if (!hit) return m;
    const crossCheck: CrossCheck = {
      source: "openrouter",
      input: hit.input,
      output: hit.output,
      match: within1pct(hit.input, m.price.input) && within1pct(hit.output, m.price.output),
    };
    return { ...m, crossCheck };
  });
}

export function applyOverrides(models: Model[], o: Overrides): Model[] {
  const hide = new Set(o.hide);
  return models
    .filter((m) => !hide.has(m.id))
    .map((m) => {
      const price: Record<string, unknown> = { ...m.price };
      for (const [k, v] of Object.entries(o.prices[m.id] ?? {})) {
        if (v === null) delete price[k];
        else if (v !== undefined) price[k] = v;
      }
      const next: Model = { ...m, price: price as unknown as Model["price"] };
      if (o.rename[m.id]) next.name = o.rename[m.id];
      if (o.longContext && m.id in o.longContext) {
        const lc = o.longContext[m.id];
        if (lc) next.longContext = lc;
        else delete next.longContext;
      }
      return next;
    });
}

const PRICE_FIELDS: (keyof Prices)[] = ["input", "output", "cacheRead", "cacheWrite", "batchInput", "batchOutput"];

export function diffModels(prev: Model[], next: Model[]): Change[] {
  const before = new Map(prev.map((m) => [m.id, m]));
  const after = new Map(next.map((m) => [m.id, m]));
  const changes: Change[] = [];
  for (const m of next) {
    const old = before.get(m.id);
    if (!old) {
      changes.push({ id: m.id, type: "added" });
      continue;
    }
    for (const f of PRICE_FIELDS) {
      const a = old.price[f] ?? null;
      const b = m.price[f] ?? null;
      if (a !== b) changes.push({ id: m.id, type: "price", field: f, from: a, to: b });
    }
  }
  for (const m of prev) if (!after.has(m.id)) changes.push({ id: m.id, type: "removed" });
  return changes;
}

/** Changes a human should look at twice before merging. */
export function warningsFor(prev: Model[], next: Model[], changes: Change[]): string[] {
  const w: string[] = [];
  if (prev.length > 0 && next.length < prev.length * 0.8) {
    w.push(`Model count dropped from ${prev.length} to ${next.length} (more than 20%). A source may be broken.`);
  }
  for (const c of changes) {
    if (c.type !== "price" || c.from === null || c.to === null || c.from === 0) continue;
    const ratio = c.to / c.from;
    if (ratio >= 3 || ratio <= 1 / 3) {
      w.push(`${c.id} ${c.field} moved from $${c.from} to $${c.to} per 1M tokens (3x or more).`);
    }
  }
  for (const m of next) {
    if (m.crossCheck && !m.crossCheck.match) {
      w.push(
        `${m.id}: LiteLLM says $${m.price.input}/$${m.price.output}, OpenRouter says $${m.crossCheck.input}/$${m.crossCheck.output} (input/output per 1M). Check the official page.`,
      );
    }
  }
  return w;
}
