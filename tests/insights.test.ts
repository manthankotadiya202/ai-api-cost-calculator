import { describe, expect, it } from "vitest";
import { models } from "../lib/data";
import {
  batchDiscount,
  breakEvenReplyRatio,
  cacheDiscount,
  contextPages,
  market,
  pricePosition,
  providerRank,
  providerSummary,
} from "../lib/insights";
import type { Model } from "../lib/types";

const fake = (input: number, output: number, extra: Partial<Model> = {}): Model => ({
  id: `t/${input}-${output}`,
  provider: "t",
  model: `${input}-${output}`,
  name: "T",
  price: { input, output },
  features: { vision: false, functionCalling: false, reasoning: false, promptCaching: false, webSearch: false },
  sourceKey: "",
  ...extra,
});

describe("insights", () => {
  it("finds the reply/prompt ratio where two models cost the same", () => {
    // a: cheap input, dear output. Equal when 1 + 10r = 3 + 2r -> r = 0.25
    const r = breakEvenReplyRatio(fake(1, 10), fake(3, 2));
    expect(r).toBeCloseTo(0.25);
    expect(breakEvenReplyRatio(fake(1, 2), fake(3, 4))).toBeNull(); // one model wins on both
  });

  it("gives cache and batch discounts only when prices exist", () => {
    expect(cacheDiscount(fake(2, 10))).toBeNull();
    expect(cacheDiscount(fake(2, 10, { price: { input: 2, output: 10, cacheRead: 0.2 } }))).toBe(90);
    expect(batchDiscount(fake(2, 10, { price: { input: 2, output: 10, batchInput: 1, batchOutput: 5 } }))).toBe(50);
  });

  it("estimates pages from the context window", () => {
    expect(contextPages(fake(1, 1, { contextWindow: 200_000 }))).toBe(300);
  });

  it("places every market model somewhere sensible", () => {
    const pool = market();
    expect(pool.length).toBeGreaterThan(10);
    for (const m of pool) {
      const p = pricePosition(m);
      expect(p.cheaperThanPct).toBeGreaterThanOrEqual(0);
      expect(p.cheaperThanPct).toBeLessThanOrEqual(100);
      const r = providerRank(m);
      expect(r.rank).toBeGreaterThan(0);
      expect(r.rank).toBeLessThanOrEqual(r.of);
    }
  });

  it("summarizes each provider with a valid price range", () => {
    for (const provider of new Set(models.map((m) => m.provider))) {
      const s = providerSummary(provider);
      if (!s) continue;
      expect(s.minInput).toBeLessThanOrEqual(s.maxInput);
      expect(s.entryRank).toBeGreaterThan(0);
      expect(s.caching).toBeLessThanOrEqual(s.count);
    }
  });
});
