import { describe, expect, it } from "vitest";
import rules from "../data/cache-rules.json";
import { breakEvenHitRate, cacheCosts, writesPerSession, type CacheOption } from "../lib/cache-cost";
import { models } from "../lib/data";

const five: CacheOption = { label: "5m", minutes: 5, write: 1.25, readsExtend: true };
const hour: CacheOption = { label: "1h", minutes: 60, write: 2, readsExtend: true };
const fixed: CacheOption = { label: "12h", minutes: 720, write: 2.5, readsExtend: false };
const model = { price: { input: 2, output: 10, cacheRead: 0.1 } };
const use = { sharedTokens: 10_000, newTokens: 500, requests: 20, gapMinutes: 3, sessionsPerDay: 10 };
const cost = (r: ReturnType<typeof cacheCosts>, label: string | null) => r.find((x) => (x.option?.label ?? null) === label)!;

describe("cache writes per session", () => {
  it("writes once while reads keep the entry alive, and every time once the gap is too long", () => {
    expect(writesPerSession(five, 20, 5)).toBe(1);
    expect(writesPerSession(five, 20, 5.1)).toBe(20);
    expect(writesPerSession(hour, 20, 10)).toBe(1);
    expect(writesPerSession(five, 20, 0)).toBe(1);
  });
  it("rewrites a fixed-length entry when its clock runs out", () => {
    expect(writesPerSession(fixed, 13, 60)).toBe(1); // minute 0 to 720
    expect(writesPerSession(fixed, 14, 60)).toBe(2);
    expect(writesPerSession(fixed, 3, 1_000)).toBe(3);
  });
});

describe("cache costs", () => {
  it("matches a hand calculation", () => {
    const r = cacheCosts(model, [five, hour], 512, use);
    // 20 × 10,500 tokens × $2/M × 300 sessions
    expect(cost(r, null).perMonth).toBeCloseTo(126, 6);
    // write 10,000 × $2.50 + 19 reads × 10,000 × $0.10 + 20 × 500 × $2, per 1M, × 300
    expect(cost(r, "5m").perMonth).toBeCloseTo(19.2, 6);
    expect(cost(r, "1h").perMonth).toBeCloseTo(23.7, 6);
    expect(r[0].option?.label).toBe("5m");
  });
  it("prefers the longer cache for longer pauses, and no cache for one-off prompts", () => {
    expect(cacheCosts(model, [five, hour], 512, { ...use, gapMinutes: 10 })[0].option?.label).toBe("1h");
    expect(cacheCosts(model, [five, hour], 512, { ...use, requests: 1 })[0].option).toBeNull();
  });
  it("offers no caching below the minimum prompt size", () => {
    expect(cacheCosts(model, [five], 4096, { ...use, sharedTokens: 4095 })).toHaveLength(1);
  });
  it("uses long-context prices above the threshold", () => {
    const m = { ...model, longContext: { threshold: 10_000, input: 4, output: 20, cacheRead: 0.2 } };
    expect(cost(cacheCosts(m, [five], 512, use), null).perMonth).toBeCloseTo(252, 6);
  });
  it("finds the break-even hit rate", () => {
    const h = breakEvenHitRate(1.25, 0.05);
    expect(h).toBeCloseTo(0.2083, 4);
    expect((1 - h) * 1.25 + h * 0.05).toBeCloseTo(1, 10);
  });
});

describe("cache rules data", () => {
  it("covers models that exist and agrees with the synced cache-write prices", () => {
    for (const p of rules.providers)
      for (const id of p.models) {
        const m = models.find((x) => x.id === id);
        expect(m, id).toBeDefined();
        expect(m!.price.cacheRead, id).toBeDefined();
        if (m!.price.cacheWrite) expect(m!.price.cacheWrite, id).toBeCloseTo(m!.price.input * p.options[0].write, 6);
      }
  });
});
