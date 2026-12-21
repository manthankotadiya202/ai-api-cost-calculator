import { describe, expect, it } from "vitest";
import { breakEvenThinking, reasoningCost } from "../lib/reasoning-cost";

const pricey = { price: { input: 2, output: 10 } };
const cheap = { price: { input: 0.5, output: 2 } };
const longCtx = { price: { input: 2, output: 6 }, longContext: { threshold: 200_000, input: 4, output: 12 } };
const use = { inputTokens: 2_000, answerTokens: 500, thinkingTokens: 3_000, requestsPerMonth: 1_000 };

describe("reasoning cost", () => {
  it("bills thinking at the output price and matches a hand calculation", () => {
    const c = reasoningCost(pricey, use);
    expect(c.input).toBeCloseTo(0.004, 9); // 2,000 × $2/M
    expect(c.answer).toBeCloseTo(0.005, 9); // 500 × $10/M
    expect(c.thinking).toBeCloseTo(0.03, 9); // 3,000 × $10/M
    expect(c.perRequest).toBeCloseTo(0.039, 9);
    expect(c.perMonth).toBeCloseTo(39, 6);
    expect(c.thinkingShare).toBeCloseTo(0.03 / 0.039, 9);
  });

  it("has no thinking cost when there are no thinking tokens, and ignores bad input", () => {
    const c = reasoningCost(pricey, { ...use, thinkingTokens: 0 });
    expect(c.thinking).toBe(0);
    expect(c.thinkingShare).toBe(0);
    expect(reasoningCost(pricey, { ...use, thinkingTokens: -5, requestsPerMonth: NaN }).perMonth).toBe(0);
  });

  it("uses the long-context output price for thinking above the input threshold", () => {
    const c = reasoningCost(longCtx, { ...use, inputTokens: 250_000 });
    expect(c.longContext).toBe(true);
    expect(c.outputPrice).toBe(12);
    expect(c.thinking).toBeCloseTo(0.036, 9);
    expect(c.input).toBeCloseTo(1, 9);
  });
});

describe("break-even thinking", () => {
  it("finds how much a cheaper model can think before it costs more", () => {
    const target = reasoningCost(pricey, use).perRequest; // $0.039
    // cheap: 2,000 × $0.5 + 500 × $2 = $0.002 base; ($0.039 − $0.002) / $2 per M = 18,500 tokens
    const t = breakEvenThinking(cheap, use, target);
    expect(t).toBe(18_500);
    expect(reasoningCost(cheap, { ...use, thinkingTokens: t! }).perRequest).toBeCloseTo(target, 9);
    expect(reasoningCost(cheap, { ...use, thinkingTokens: t! + 1 }).perRequest).toBeGreaterThan(target);
  });

  it("returns null when the model costs more even without thinking", () => {
    expect(breakEvenThinking(pricey, use, reasoningCost(cheap, { ...use, thinkingTokens: 0 }).perRequest)).toBeNull();
  });

  it("returns the same model's own thinking count as its break-even", () => {
    expect(breakEvenThinking(pricey, use, reasoningCost(pricey, use).perRequest)).toBe(3_000);
  });
});
