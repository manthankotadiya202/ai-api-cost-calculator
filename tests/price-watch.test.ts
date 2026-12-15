import { describe, expect, it } from "vitest";
import { models } from "../lib/data";
import { changes, isPeak, nextChangeFor, nextSwitch, recent, upcoming } from "../lib/price-watch";

describe("DeepSeek peak hours", () => {
  it("is peak inside the UTC windows on weekdays only", () => {
    expect(isPeak(new Date("2026-12-16T01:30:00Z"))).toBe(true); // Wednesday
    expect(isPeak(new Date("2026-12-16T04:00:00Z"))).toBe(false); // window end is exclusive
    expect(isPeak(new Date("2026-12-16T05:00:00Z"))).toBe(false);
    expect(isPeak(new Date("2026-12-16T09:59:00Z"))).toBe(true);
    expect(isPeak(new Date("2026-12-19T02:00:00Z"))).toBe(false); // Saturday
    expect(isPeak(new Date("2026-12-20T07:00:00Z"))).toBe(false); // Sunday
  });

  it("finds the next switch", () => {
    expect(nextSwitch(new Date("2026-12-16T02:10:00Z")).toISOString()).toBe("2026-12-16T04:00:00.000Z");
    expect(nextSwitch(new Date("2026-12-16T04:10:00Z")).toISOString()).toBe("2026-12-16T06:00:00.000Z");
    expect(nextSwitch(new Date("2026-12-18T11:00:00Z")).toISOString()).toBe("2026-12-21T01:00:00.000Z"); // Friday -> Monday
  });
});

describe("scheduled price changes", () => {
  it("only lists models that exist, with valid dates and higher or lower prices", () => {
    for (const c of changes) {
      expect(c.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(c.sources.length).toBeGreaterThan(0);
      for (const x of c.models) {
        expect(models.some((m) => m.id === x.id)).toBe(true);
        expect(x.to.input).not.toBe(x.from.input);
      }
    }
  });

  it("splits upcoming and recent by date", () => {
    expect(upcoming("2026-12-15").map((c) => c.id)).toContain("gemini-flash-2027-01");
    expect(recent("2026-12-15").map((c) => c.id)).toContain("gemini-4-2026-12");
    expect(upcoming("2027-01-02").map((c) => c.id)).not.toContain("gemini-flash-2027-01");
    expect(nextChangeFor("google/gemini-3.8-flash", "2026-12-15")?.rates.to.output).toBe(7.5);
  });
});
