import { describe, expect, it } from "vitest";
import { unitEconomics, type UnitInput } from "../lib/unit-economics";

// Shaped like a $2 / $10 per 1M token model with $0.10 cached input.
const mid = { price: { input: 2, output: 10, cacheRead: 0.1 } };
// 1,000 input + 500 output tokens = $0.002 + $0.005 = $0.007 a request.
const base: UnitInput = {
  pricePerUser: 20,
  requestsPerUser: 1_000,
  inputTokens: 1_000,
  outputTokens: 500,
  cachedShare: 0,
  heavyShare: 0.1,
  heavyMultiplier: 5,
  targetMargin: 0.8,
  users: 100,
};

describe("unit economics", () => {
  it("prices a request and a typical user", () => {
    const r = unitEconomics(mid, base);
    expect(r.perRequest).toBeCloseTo(0.007, 10);
    expect(r.typicalCost).toBeCloseTo(7, 10);
    expect(r.heavyCost).toBeCloseTo(35, 10);
  });

  it("mixes heavy users into the average", () => {
    const r = unitEconomics(mid, base);
    // 90% at $7 + 10% at $35 = $9.80
    expect(r.avgCost).toBeCloseTo(9.8, 10);
    expect(r.margin).toBeCloseTo((20 - 9.8) / 20, 10);
    expect(r.typicalMargin).toBeCloseTo(0.65, 10);
    expect(r.heavyMargin).toBeCloseTo(-0.75, 10);
  });

  it("finds break-even usage, the price for a target margin and a usage cap", () => {
    const r = unitEconomics(mid, base);
    expect(r.breakEvenRequests).toBeCloseTo(20 / 0.007, 6);
    expect(r.priceForTarget).toBeCloseTo(9.8 / 0.2, 10);
    // 20% of $20 = $4 of AI cost allowed, at $0.007 a request
    expect(r.capForTarget).toBeCloseTo(4 / 0.007, 6);
  });

  it("totals the month for all users", () => {
    const r = unitEconomics(mid, base);
    expect(r.totalRevenue).toBe(2_000);
    expect(r.totalCost).toBeCloseTo(980, 8);
    expect(r.totalProfit).toBeCloseTo(1_020, 8);
  });

  it("applies cached input prices", () => {
    const r = unitEconomics(mid, { ...base, cachedShare: 0.5 });
    // 500 fresh at $2 + 500 cached at $0.10 + 500 output at $10
    expect(r.perRequest).toBeCloseTo(0.001 + 0.00005 + 0.005, 10);
  });

  it("has no margin on a free plan", () => {
    const r = unitEconomics(mid, { ...base, pricePerUser: 0 });
    expect(r.margin).toBeNull();
    expect(r.heavyMargin).toBeNull();
    expect(r.breakEvenRequests).toBe(0);
    expect(r.totalProfit).toBeCloseTo(-980, 8);
  });

  it("guards bad input", () => {
    const r = unitEconomics(mid, { ...base, heavyShare: 2, heavyMultiplier: 0.2, targetMargin: 1.5, requestsPerUser: -5 });
    expect(r.typicalCost).toBe(0);
    expect(r.avgCost).toBe(0);
    expect(Number.isFinite(r.priceForTarget)).toBe(true);
    const free = unitEconomics({ price: { input: 0, output: 0 } }, base);
    expect(free.breakEvenRequests).toBe(Infinity);
    expect(free.capForTarget).toBe(Infinity);
  });

  it("uses long-context rates when a prompt is over the threshold", () => {
    const lc = { price: { input: 2, output: 10 }, longContext: { threshold: 200_000, input: 4, output: 15 } };
    const r = unitEconomics(lc, { ...base, inputTokens: 300_000, outputTokens: 0 });
    expect(r.perRequest).toBeCloseTo(1.2, 10);
  });
});
