import { describe, expect, it } from "vitest";
import { featuredIds, isIndexable, models } from "../lib/data";
import type { Model } from "../lib/types";

const base = models.find((m) => !m.deprecationDate && !featuredIds.includes(m.id) && /^[a-z]+-[\d.]+$/.test(m.model)) as Model;
const as = (model: string, extra: Partial<Model> = {}): Model => ({ ...base, id: `${base.provider}/${model}`, model, ...extra });

describe("isIndexable", () => {
  it("indexes ordinary and popular models", () => {
    expect(isIndexable(as("grok-4.5"))).toBe(true);
    for (const id of featuredIds) expect(isIndexable(models.find((m) => m.id === id)!)).toBe(true);
  });

  it("keeps betas, previews, snapshots, industry variants and deprecated models out of search", () => {
    for (const name of [
      "grok-4.20-beta-reasoning",
      "grok-4.20-experimental-beta-0304-non-reasoning",
      "gpt-5.5-cyber-preview",
      "grok-4.20-0309-reasoning",
      "mistral-large-2512",
      "command-r-08-2024",
      "gpt-6-astra-healthcare",
      "gpt-6.2-astra-law",
    ]) {
      expect(isIndexable(as(name)), name).toBe(false);
    }
    expect(isIndexable(as("grok-4.5", { deprecationDate: "2026-12-01" }))).toBe(false);
  });

  it("honours the noindex list in overrides", () => {
    expect(isIndexable(models.find((m) => m.id === "openai/daybreak-red-latest")!)).toBe(false);
  });
});
