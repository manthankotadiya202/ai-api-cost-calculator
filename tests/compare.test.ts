import { describe, expect, it } from "vitest";
import { blended, compareHref, findPair, pairs, pairsWith, pctCheaper, scenarioCosts } from "../lib/compare";
import { featuredIds } from "../lib/data";

describe("comparison pages", () => {
  it("covers every pair of popular models exactly once", () => {
    const n = featuredIds.length;
    expect(pairs).toHaveLength((n * (n - 1)) / 2);
    expect(new Set(pairs.map((p) => p.slug)).size).toBe(pairs.length);
    for (const p of pairs) expect(p.a.id).not.toBe(p.b.id);
  });
  it("uses clean, findable URLs", () => {
    for (const p of pairs) {
      expect(p.slug).toMatch(/^[a-z0-9.-]+-vs-[a-z0-9.-]+$/);
      expect(findPair(p.slug)).toBe(p);
      expect(compareHref(p)).toBe(`/compare/${p.slug}/`);
    }
  });
  it("links each popular model to all the others", () => {
    for (const id of featuredIds) expect(pairsWith(id)).toHaveLength(featuredIds.length - 1);
  });
  it("computes sane numbers", () => {
    expect(pctCheaper(1, 4)).toBe(75);
    expect(pctCheaper(1, 0)).toBe(0);
    for (const p of pairs.slice(0, 5)) {
      expect(blended(p.a)).toBeGreaterThanOrEqual(0);
      for (const { cost } of scenarioCosts(p.a)) expect(Number.isFinite(cost)).toBe(true);
    }
  });
});
