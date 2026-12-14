import { describe, expect, it } from "vitest";
import {
  applyCrossCheck,
  applyOverrides,
  diffModels,
  displayName,
  indexOpenRouter,
  normalizeLiteLLM,
  perMillion,
  warningsFor,
} from "../lib/normalize";

const raw = {
  sample_spec: { input_cost_per_token: 0 },
  "claude-sonnet-5-5": {
    litellm_provider: "anthropic",
    mode: "chat",
    input_cost_per_token: 2e-6,
    output_cost_per_token: 1e-5,
    cache_read_input_token_cost: 1e-7,
    input_cost_per_token_batches: 1e-6,
    output_cost_per_token_batches: 5e-6,
    max_input_tokens: 1_000_000,
    supports_vision: true,
  },
  // Dated snapshot with the same price as the base model: should be dropped.
  "claude-sonnet-5-5-20260301": {
    litellm_provider: "anthropic",
    mode: "chat",
    input_cost_per_token: 2e-6,
    output_cost_per_token: 1e-5,
  },
  "gemini/gemini-3.5-flash": {
    litellm_provider: "gemini",
    mode: "chat",
    input_cost_per_token: 1.5e-6,
    output_cost_per_token: 9e-6,
    input_cost_per_token_above_200k_tokens: 3e-6,
    output_cost_per_token_above_200k_tokens: 1.8e-5,
  },
  "gpt-old": { litellm_provider: "openai", mode: "chat", input_cost_per_token: 1e-6, output_cost_per_token: 1e-6, deprecation_date: "2020-01-01" },
  "gpt-audio": { litellm_provider: "openai", mode: "chat", input_cost_per_token: 1e-6, output_cost_per_token: 1e-6 },
  "text-embedding-3": { litellm_provider: "openai", mode: "embedding", input_cost_per_token: 1e-7 },
  "bedrock/claude": { litellm_provider: "bedrock", mode: "chat", input_cost_per_token: 1e-6, output_cost_per_token: 1e-6 },
  "ft:gpt-4o": { litellm_provider: "openai", mode: "chat", input_cost_per_token: 1e-6, output_cost_per_token: 1e-6 },
};

describe("perMillion", () => {
  it("converts per-token USD to per-1M and handles strings", () => {
    expect(perMillion(2e-6)).toBe(2);
    expect(perMillion("0.0000025")).toBe(2.5);
    expect(perMillion(undefined)).toBeUndefined();
    expect(perMillion(-1)).toBeUndefined();
  });
});

describe("displayName", () => {
  it("formats names the way providers write them", () => {
    expect(displayName("claude-sonnet-5-5", "anthropic")).toBe("Claude Sonnet 5.5");
    expect(displayName("gpt-4.1-mini", "openai")).toBe("GPT-4.1 mini");
    expect(displayName("o3-pro", "openai")).toBe("o3 pro");
    expect(displayName("gemini-3.5-flash-lite", "google")).toBe("Gemini 3.5 Flash Lite");
    expect(displayName("deepseek-r1", "deepseek")).toBe("DeepSeek R1");
    expect(displayName("gemini-exp-1206", "google")).toBe("Gemini Exp 1206");
    expect(displayName("gpt-4o-mini", "openai")).toBe("GPT-4o mini");
  });
});

describe("normalizeLiteLLM", () => {
  const models = normalizeLiteLLM(raw, "2026-12-09");
  const ids = models.map((m) => m.id);

  it("keeps first-party chat models only", () => {
    expect(ids).toEqual(["anthropic/claude-sonnet-5-5", "google/gemini-3.5-flash"]);
  });

  it("converts all price fields to per 1M tokens", () => {
    const s = models[0];
    expect(s.price).toEqual({ input: 2, output: 10, cacheRead: 0.1, batchInput: 1, batchOutput: 5 });
    expect(s.features.vision).toBe(true);
    expect(s.features.promptCaching).toBe(true);
  });

  it("reads long-context pricing tiers", () => {
    expect(models[1].longContext).toEqual({ threshold: 200_000, input: 3, output: 18 });
  });
});

describe("duplicates and resold models", () => {
  const entry = (provider: string, input = 1e-6) => ({ litellm_provider: provider, mode: "chat", input_cost_per_token: input, output_cost_per_token: input });
  it("keeps one entry per model and price, preferring -latest over dated snapshots", () => {
    const out = normalizeLiteLLM(
      {
        "mistral/ministral-3b-2512": entry("mistral"),
        "mistral/ministral-3b-latest": entry("mistral"),
        "mistral/ministral-3b-2410": entry("mistral", 2e-6),
        "mistral/zai-glm-5-3-flash": entry("mistral"),
      },
      "2026-12-09",
    );
    expect(out.map((m) => m.id)).toEqual(["mistral/ministral-3b-2410", "mistral/ministral-3b-latest"]);
  });
});

describe("cross-check, overrides and diff", () => {
  const models = normalizeLiteLLM(raw, "2026-12-09");

  it("matches OpenRouter ids with dots and flags disagreements", () => {
    const index = indexOpenRouter({
      data: [
        { id: "anthropic/claude-sonnet-5.5", pricing: { prompt: "0.000002", completion: "0.00001" } },
        { id: "google/gemini-3.5-flash", pricing: { prompt: "0.000002", completion: "0.000009" } },
        { id: "google/gemini-3.5-flash:free", pricing: { prompt: "0", completion: "0" } },
      ],
    });
    const checked = applyCrossCheck(models, index);
    expect(checked[0].crossCheck?.match).toBe(true);
    expect(checked[1].crossCheck?.match).toBe(false);
    expect(warningsFor(models, checked, [])).toHaveLength(1);
  });

  it("applies manual price corrections, renames and hides", () => {
    const out = applyOverrides(models, {
      providers: {},
      hide: ["google/gemini-3.5-flash"],
      rename: { "anthropic/claude-sonnet-5-5": "Sonnet 5.5" },
      prices: { "anthropic/claude-sonnet-5-5": { input: 2.5 } },
    });
    expect(out).toHaveLength(1);
    expect(out[0].name).toBe("Sonnet 5.5");
    expect(out[0].price.input).toBe(2.5);
    expect(out[0].price.output).toBe(10);
  });

  it("removes prices and long-context prices overridden with null", () => {
    const withExtras = [
      { ...models[0], price: { ...models[0].price, cacheWrite: 10 }, longContext: { threshold: 272000, input: 16, output: 60 } },
    ];
    const out = applyOverrides(withExtras, {
      providers: {},
      hide: [],
      rename: {},
      prices: { "anthropic/claude-sonnet-5-5": { cacheWrite: null } },
      longContext: { "anthropic/claude-sonnet-5-5": null },
    });
    expect(out[0].price).not.toHaveProperty("cacheWrite");
    expect(out[0].price.input).toBe(models[0].price.input);
    expect(out[0]).not.toHaveProperty("longContext");
  });

  it("reports price changes, additions and removals", () => {
    const next = [{ ...models[0], price: { ...models[0].price, output: 12 } }];
    const changes = diffModels(models, next);
    expect(changes).toContainEqual({ id: "anthropic/claude-sonnet-5-5", type: "price", field: "output", from: 10, to: 12 });
    expect(changes).toContainEqual({ id: "google/gemini-3.5-flash", type: "removed" });
  });

  it("warns on big jumps and on a large drop in model count", () => {
    const next = [{ ...models[0], price: { ...models[0].price, input: 20 } }];
    const w = warningsFor(models, next, diffModels(models, next));
    expect(w.some((x) => x.includes("3x"))).toBe(true);
    expect(w.some((x) => x.includes("dropped"))).toBe(true);
  });
});
