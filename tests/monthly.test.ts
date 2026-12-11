import { describe, expect, it } from "vitest";
import { monthlyReport, previousMonth } from "../scripts/blog/prices";
import type { Model, PricingData } from "../lib/types";

const model = (id: string, input: number, output: number): Model => {
  const [provider, name] = id.split("/");
  return {
    id,
    provider,
    model: name,
    name,
    price: { input, output },
    features: { vision: false, functionCalling: false, reasoning: false, promptCaching: false, webSearch: false },
    sourceKey: id,
  };
};

const pricing: PricingData = { updatedAt: "", sources: [], models: [model("openai/a", 1, 4), model("anthropic/b", 2, 8)] } as PricingData;
const ctx = { pricing, changelog: [], providerName: (s: string) => s, featured: ["openai/a"] };

describe("previousMonth", () => {
  it("handles the new year", () => {
    expect(previousMonth(new Date("2027-01-01T11:00:00Z"))).toEqual({ key: "2026-12", label: "December 2026", from: "2026-12-01", to: "2026-12-31" });
  });
  it("handles February", () => {
    expect(previousMonth(new Date("2028-03-01T00:00:00Z")).to).toBe("2028-02-29");
  });
});

describe("monthlyReport", () => {
  it("only runs on the 1st unless forced", async () => {
    expect(await monthlyReport(ctx, new Date("2027-01-02T11:00:00Z"), false)).toBeNull();
    expect(await monthlyReport(ctx, new Date("2027-01-02T11:00:00Z"), true)).not.toBeNull();
  });
  it("writes a report about the previous month even when nothing changed", async () => {
    const r = await monthlyReport(ctx, new Date("2027-01-01T11:00:00Z"), false);
    expect(r?.slug).toBe("ai-api-prices-2026-12");
    expect(r?.title).toContain("December 2026");
    expect(r?.body).toContain("No list prices changed in December 2026.");
    expect(r?.problems).toEqual([]);
  });
});
