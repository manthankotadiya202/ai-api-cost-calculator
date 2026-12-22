import { describe, expect, it } from "vitest";
import { costLadder, longContextCost } from "../lib/long-context";

// Shaped like GPT-6.2 Sol: $2 / $10, cached $0.20; over 272K input: $4 / $15, cached $0.40.
const sol = { price: { input: 2, output: 10, cacheRead: 0.2 }, longContext: { threshold: 272_000, input: 4, output: 15, cacheRead: 0.4 } };
const flat = { price: { input: 1, output: 5 } };
const use = { inputTokens: 300_000, outputTokens: 4_000, cachedShare: 0, requestsPerMonth: 1_000 };

describe("long-context cost", () => {
  it("bills the whole request at the long rates once input is over the threshold", () => {
    const r = longContextCost(sol, use);
    expect(r.over).toBe(true);
    expect(r.perRequest).toBeCloseTo(1.26, 9); // 300K × $4 + 4K × $15
    expect(r.shortRatePerRequest).toBeCloseTo(0.64, 9); // 300K × $2 + 4K × $10
    expect(r.surcharge).toBeCloseTo(0.62, 9);
    expect(r.multiplier).toBeCloseTo(1.26 / 0.64, 9);
    expect(r.perMonth).toBeCloseTo(1260, 6);
  });

  it("shows how many tokens to trim and what that saves", () => {
    const r = longContextCost(sol, use);
    expect(r.trimTokens).toBe(28_000);
    expect(r.trimmedPerRequest).toBeCloseTo(0.584, 9); // 272K × $2 + 4K × $10
    expect(r.trimSaving).toBeCloseTo(1.26 - 0.584, 9);
    expect(r.headroom).toBe(0);
  });

  it("treats exactly the threshold as short and reports headroom below it", () => {
    const at = longContextCost(sol, { ...use, inputTokens: 272_000 });
    expect(at.over).toBe(false);
    expect(at.surcharge).toBe(0);
    expect(at.headroom).toBe(0);
    const under = longContextCost(sol, { ...use, inputTokens: 200_000 });
    expect(under.headroom).toBe(72_000);
    expect(under.multiplier).toBe(1);
  });

  it("measures the jump from one extra token", () => {
    const r = longContextCost(sol, use);
    // 272,001 × $4 + 4K × $15 − (272,000 × $2 + 4K × $10)
    expect(r.cliffJump).toBeCloseTo(272_001 * 4e-6 + 0.06 - (0.544 + 0.04), 9);
  });

  it("counts cached tokens toward the threshold and uses the long cached rate", () => {
    const r = longContextCost(sol, { ...use, cachedShare: 0.5 });
    // 150K fresh × $4 + 150K cached × $0.40 + 4K × $15
    expect(r.perRequest).toBeCloseTo(0.6 + 0.06 + 0.06, 9);
    expect(r.over).toBe(true);
  });

  it("handles models without long-context pricing and bad input", () => {
    const r = longContextCost(flat, use);
    expect(r.threshold).toBeNull();
    expect(r.over).toBe(false);
    expect(r.cliffJump).toBeNull();
    expect(r.surcharge).toBe(0);
    expect(longContextCost(sol, { inputTokens: NaN, outputTokens: -1, cachedShare: 5, requestsPerMonth: -3 }).perMonth).toBe(0);
  });
});

describe("cost ladder", () => {
  it("lists sizes around the threshold with the jump after it", () => {
    const rows = costLadder(sol, 4_000, 0);
    expect(rows.map((r) => r.long)).toEqual([false, false, false, true, true, true, true]);
    const at = rows[2];
    const after = rows[3];
    expect(after.perRequest).toBeGreaterThan(at.perRequest * 1.8);
    expect(costLadder(flat, 1_000, 0)).toEqual([]);
  });
});
