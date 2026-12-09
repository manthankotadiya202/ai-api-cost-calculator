import { describe, expect, it } from "vitest";
import { costFor, estimateTokens } from "../lib/cost";
import type { Model } from "../lib/types";

const model: Model = {
  id: "x/m",
  provider: "x",
  model: "m",
  name: "M",
  price: { input: 2, output: 10, cacheRead: 0.2, batchInput: 1, batchOutput: 5 },
  longContext: { threshold: 200_000, input: 4, output: 15 },
  features: { vision: false, functionCalling: false, reasoning: false, promptCaching: true, webSearch: false },
  sourceKey: "m",
};

const base = { inputTokens: 1_000_000, outputTokens: 100_000, cachedShare: 0, batch: false, requestsPerDay: 10 };

describe("costFor", () => {
  it("prices input and output per 1M tokens", () => {
    const c = costFor({ ...model, longContext: undefined }, base);
    expect(c.input).toBeCloseTo(2);
    expect(c.output).toBeCloseTo(1);
    expect(c.perRequest).toBeCloseTo(3);
    expect(c.perDay).toBeCloseTo(30);
    expect(c.perMonth).toBeCloseTo(900);
  });

  it("uses the cache-read price for the cached share", () => {
    const c = costFor({ ...model, longContext: undefined }, { ...base, cachedShare: 0.5 });
    expect(c.input).toBeCloseTo(1);
    expect(c.cachedInput).toBeCloseTo(0.1);
  });

  it("switches to long-context prices above the threshold", () => {
    const c = costFor(model, base);
    expect(c.longContext).toBe(true);
    expect(c.input).toBeCloseTo(4);
    expect(c.output).toBeCloseTo(1.5);
  });

  it("applies batch prices only when the model has them", () => {
    const small = { ...base, inputTokens: 100_000 };
    expect(costFor(model, { ...small, batch: true }).input).toBeCloseTo(0.1);
    const noBatch = { ...model, price: { input: 2, output: 10 } };
    const c = costFor(noBatch, { ...small, batch: true });
    expect(c.batchApplied).toBe(false);
    expect(c.input).toBeCloseTo(0.2);
  });

  it("treats bad input as zero instead of returning NaN", () => {
    const c = costFor(model, { inputTokens: NaN, outputTokens: -5, cachedShare: 3, batch: false, requestsPerDay: NaN });
    expect(c.perRequest).toBe(0);
    expect(c.perMonth).toBe(0);
  });
});

describe("estimateTokens", () => {
  it("estimates about 4 characters per token", () => {
    expect(estimateTokens("")).toBe(0);
    expect(estimateTokens("abcdefgh")).toBe(2);
  });
});
