import { describe, expect, it } from "vitest";
import { isIndexable, models } from "../lib/data";
import { batchDiscount, batchSavings, cheapestOnBatch, hasBatch } from "../lib/batch-savings";

// Shaped like GPT-6.2 Sol: $2 / $10, batch $1 / $5; over 272K input: $4 / $15.
const sol = { price: { input: 2, output: 10, cacheRead: 0.1, batchInput: 1, batchOutput: 5 }, longContext: { threshold: 272_000, input: 4, output: 15, cacheRead: 0.2 } };
// Shaped like Grok 4.7: $2 / $6, batch $1.60 / $4.80 (20% off).
const grok = { price: { input: 2, output: 6, cacheRead: 0.5, batchInput: 1.6, batchOutput: 4.8 } };
const noBatch = { price: { input: 0.3, output: 1.2, cacheRead: 0.006 } };
const job = { inputTokens: 10_000, outputTokens: 2_000, requestsPerMonth: 1_000 };

describe("batch discount", () => {
  it("reads the discount from the prices", () => {
    expect(batchDiscount(sol)).toEqual({ input: 0.5, output: 0.5 });
    const g = batchDiscount(grok)!;
    expect(g.input).toBeCloseTo(0.2, 9);
    expect(g.output).toBeCloseTo(0.2, 9);
    expect(batchDiscount(noBatch)).toBeNull();
    expect(hasBatch(noBatch)).toBe(false);
  });
});

describe("batch savings", () => {
  it("halves the bill when everything goes through a 50% batch API", () => {
    // 10K × $2 + 2K × $10 = $0.04 a request; 1,000 a month = $40
    const r = batchSavings(sol, { ...job, batchShare: 1 });
    expect(r.standard).toBeCloseTo(40, 6);
    expect(r.withBatch).toBeCloseTo(20, 6);
    expect(r.saved).toBeCloseTo(20, 6);
    expect(r.savedPerYear).toBeCloseTo(240, 6);
    expect(r.savedShare).toBeCloseTo(0.5, 9);
    expect(r.batchApplied).toBe(true);
  });

  it("only discounts the share that can wait", () => {
    const r = batchSavings(sol, { ...job, batchShare: 0.6 });
    expect(r.withBatch).toBeCloseTo(40 * 0.4 + 20 * 0.6, 6);
    expect(r.savedShare).toBeCloseTo(0.3, 9);
  });

  it("uses each provider's own discount", () => {
    // 10K × $2 + 2K × $6 = $0.032; batch $0.0256; 1,000 a month
    const r = batchSavings(grok, { ...job, batchShare: 1 });
    expect(r.standard).toBeCloseTo(32, 6);
    expect(r.withBatch).toBeCloseTo(25.6, 6);
    expect(r.savedShare).toBeCloseTo(0.2, 9);
  });

  it("saves nothing without a batch price or above the long-context limit", () => {
    const a = batchSavings(noBatch, { ...job, batchShare: 1 });
    expect(a.batchApplied).toBe(false);
    expect(a.saved).toBe(0);
    const b = batchSavings(sol, { ...job, inputTokens: 300_000, batchShare: 1 });
    expect(b.longContext).toBe(true);
    expect(b.batchApplied).toBe(false);
    expect(b.withBatch).toBe(b.standard);
  });

  it("treats bad input as zero and clamps the share", () => {
    const r = batchSavings(sol, { inputTokens: -5, outputTokens: Number.NaN, requestsPerMonth: 100, batchShare: 7 });
    expect(r.standard).toBe(0);
    expect(r.saved).toBe(0);
    expect(r.savedShare).toBe(0);
    expect(batchSavings(sol, { ...job, batchShare: -1 }).saved).toBe(0);
  });
});

describe("cheapest on batch", () => {
  it("ranks only models with batch prices, cheapest first", () => {
    const list = cheapestOnBatch([grok, noBatch, sol], job);
    expect(list.map((x) => x.model)).toEqual([sol, grok]);
    expect(list[0].perMonth).toBeCloseTo(20, 6);
  });

  it("finds batch prices in the real data", () => {
    const live = models.filter((m) => isIndexable(m) && hasBatch(m));
    expect(live.length).toBeGreaterThan(10);
    for (const m of live) {
      const d = batchDiscount(m)!;
      expect(d.input).toBeGreaterThanOrEqual(0);
      expect(d.input).toBeLessThan(1);
    }
    expect(cheapestOnBatch(live, job, 3)).toHaveLength(3);
  });
});
