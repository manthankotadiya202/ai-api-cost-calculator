import { describe, expect, it } from "vitest";
import speedData from "../data/speed-tiers.json";
import { models } from "../lib/data";
import { multiplierOn, requestCostAt, scalePrices, speedTierCosts, timeSaved } from "../lib/speed-tiers";

// Shaped like GPT-6.2 Sol: $2 / $10, cached $0.10; over 272K input: $4 / $15, cached $0.20.
const sol = { price: { input: 2, output: 10, cacheRead: 0.1, batchInput: 1, batchOutput: 5 }, longContext: { threshold: 272_000, input: 4, output: 15, cacheRead: 0.2 } };
const use = { inputTokens: 10_000, outputTokens: 2_000, cachedShare: 0, requestsPerMonth: 1_000 };
const ultrafast = { tier: "openai-ultrafast", multiplier: 3, change: { date: "2027-03-01", multiplier: 6 } };

describe("speed tier multipliers", () => {
  it("switches to the announced multiplier on its date", () => {
    expect(multiplierOn(ultrafast, "2027-02-28")).toBe(3);
    expect(multiplierOn(ultrafast, "2027-03-01")).toBe(6);
    expect(multiplierOn({ tier: "x", multiplier: 2 }, "2030-01-01")).toBe(2);
  });

  it("scales every rate, long-context too, and drops batch prices", () => {
    const s = scalePrices(sol, 2);
    expect(s.price).toMatchObject({ input: 4, output: 20, cacheRead: 0.2 });
    expect(s.price.batchInput).toBeUndefined();
    expect(s.longContext).toMatchObject({ threshold: 272_000, input: 8, output: 30, cacheRead: 0.4 });
  });

  it("prices a request at the multiplied rates", () => {
    // 10K × $2 + 2K × $10 = $0.04 at standard; 3× = $0.12
    expect(requestCostAt(sol, use, 1)).toBeCloseTo(0.04, 9);
    expect(requestCostAt(sol, use, 3)).toBeCloseTo(0.12, 9);
    // Cached input is multiplied too: 5K × $0.20 + 5K × $4 + 2K × $20
    expect(requestCostAt(sol, { ...use, cachedShare: 0.5 }, 2)).toBeCloseTo(0.001 + 0.02 + 0.04, 9);
  });
});

describe("speed tier costs", () => {
  it("shows the monthly extra and the cost after an announced change", () => {
    const r = speedTierCosts(sol, use, [{ tier: "openai-fast", multiplier: 2 }, ultrafast], "2026-12-24");
    expect(r.standard.perMonth).toBeCloseTo(40, 6);
    expect(r.tiers[0].perMonth).toBeCloseTo(80, 6);
    expect(r.tiers[0].extraPerMonth).toBeCloseTo(40, 6);
    expect(r.tiers[0].after).toBeUndefined();
    expect(r.tiers[1].multiplier).toBe(3);
    expect(r.tiers[1].extraPerMonth).toBeCloseTo(80, 6);
    expect(r.tiers[1].after).toMatchObject({ date: "2027-03-01", multiplier: 6 });
    expect(r.tiers[1].after!.perMonth).toBeCloseTo(240, 6);
    expect(r.tiers[1].after!.extraPerMonth).toBeCloseTo(200, 6);
  });

  it("uses the new multiplier once the change has happened", () => {
    const r = speedTierCosts(sol, use, [ultrafast], "2027-03-02");
    expect(r.tiers[0].multiplier).toBe(6);
    expect(r.tiers[0].after).toBeUndefined();
  });

  it("handles bad input", () => {
    const r = speedTierCosts(sol, { inputTokens: NaN, outputTokens: -5, cachedShare: 9, requestsPerMonth: -1 }, [ultrafast], "2026-12-24");
    expect(r.standard.perMonth).toBe(0);
    expect(r.tiers[0].perMonth).toBe(0);
  });
});

describe("time saved", () => {
  it("speeds up only the reply time", () => {
    // 20 s reply, 2.5× faster → 8 s, saves 12 s; $0.04 extra per request → $12 per hour saved
    const t = timeSaved(20, 2.5, 0.04, 3_000);
    expect(t.secondsPerRequest).toBeCloseTo(12, 9);
    expect(t.hoursPerMonth).toBeCloseTo(10, 9);
    expect(t.costPerHourSaved).toBeCloseTo(12, 9);
  });

  it("returns no cost per hour when nothing is saved", () => {
    expect(timeSaved(0, 2.5, 0.04, 100).costPerHourSaved).toBeNull();
    expect(timeSaved(20, 1, 0.04, 100).costPerHourSaved).toBeNull();
    expect(timeSaved(20, NaN, 0.04, 100).secondsPerRequest).toBe(0);
  });
});

describe("speed tier data", () => {
  it("only lists models we have, with known tiers and sane multipliers", () => {
    const ids = new Set(models.map((m) => m.id));
    for (const m of speedData.models) {
      expect(ids.has(m.id), m.id).toBe(true);
      for (const t of m.tiers) {
        expect(Object.keys(speedData.tiers)).toContain(t.tier);
        expect(t.multiplier).toBeGreaterThan(1);
        const change = (t as { change?: { date: string; multiplier: number } }).change;
        if (change) expect(change.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      }
    }
  });
});
