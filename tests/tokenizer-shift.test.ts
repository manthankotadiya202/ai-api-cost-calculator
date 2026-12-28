import { describe, expect, it } from "vitest";
import { claudeVersion, tokenizerShift, usesNewTokenizer } from "../lib/tokenizer-shift";

// Shaped like Claude Opus 4.5 ($5 / $25, cached $0.50) and Opus 5.6 ($4 / $20, cached $0.20).
const opus45 = { price: { input: 5, output: 25, cacheRead: 0.5 } };
const opus56 = { price: { input: 4, output: 20, cacheRead: 0.2 } };
// Shaped like Claude Haiku 5.5: $0.10 / $0.50, and $0.50 / $2.50 once a prompt is over 100K tokens.
const haiku55 = { price: { input: 0.1, output: 0.5, cacheRead: 0.01 }, longContext: { threshold: 100_000, input: 0.5, output: 2.5, cacheRead: 0.05 } };
const use = { inputTokens: 2_000, outputTokens: 500, cachedShare: 0, requestsPerDay: 1_000 };

describe("Claude tokenizer versions", () => {
  it("reads versions from model ids", () => {
    expect(claudeVersion("anthropic/claude-opus-4-5")).toEqual([4, 5]);
    expect(claudeVersion("claude-opus-4-5-20251101")).toEqual([4, 5]);
    expect(claudeVersion("claude-sonnet-5")).toEqual([5, 0]);
    expect(claudeVersion("claude-mythos-preview")).toBeUndefined();
    expect(claudeVersion("gpt-6.2-sol")).toBeUndefined();
  });

  it("puts Claude 4.7 and later on the new tokenizer", () => {
    expect(usesNewTokenizer("claude-opus-4-6")).toBe(false);
    expect(usesNewTokenizer("claude-sonnet-4-6")).toBe(false);
    expect(usesNewTokenizer("claude-haiku-4-5")).toBe(false);
    expect(usesNewTokenizer("claude-opus-4-7")).toBe(true);
    expect(usesNewTokenizer("claude-opus-5-6")).toBe(true);
    expect(usesNewTokenizer("claude-haiku-5-5")).toBe(true);
    expect(usesNewTokenizer("claude-fable-5-2")).toBe(true);
    expect(usesNewTokenizer("claude-mythos-preview")).toBeUndefined();
  });
});

describe("tokenizer shift cost", () => {
  it("turns a 20% lower price into a small increase at 30% more tokens", () => {
    const r = tokenizerShift(opus45, opus56, use);
    expect(r.oldMonthly).toBeCloseTo(675, 9); // (2K × $5 + 500 × $25) / 1M × 1,000 × 30
    expect(r.newMonthly.none).toBeCloseTo(540, 9);
    expect(r.newMonthly.typical).toBeCloseTo(702, 9);
    expect(r.newMonthly.high).toBeCloseTo(729, 9);
    expect(r.diff.none).toBeCloseTo(-135, 9);
    expect(r.diff.typical).toBeCloseTo(27, 9);
    expect(r.breakEvenGrowth).toBeCloseTo(0.25, 6); // $5 / $4 − 1
  });

  it("returns 0 when the new model costs more even with no extra tokens", () => {
    expect(tokenizerShift(opus56, opus45, use).breakEvenGrowth).toBe(0);
  });

  it("applies growth to cached input as well", () => {
    const r = tokenizerShift(opus45, opus56, { ...use, outputTokens: 0, cachedShare: 1 });
    expect(r.oldMonthly).toBeCloseTo(30, 9); // 2K × $0.50 / 1M × 30,000
    expect(r.newMonthly.typical).toBeCloseTo(2_600 * 0.2 / 1e6 * 30_000, 9);
  });

  it("notices when extra tokens push a request over a long-context limit", () => {
    const big = { ...use, inputTokens: 90_000, outputTokens: 1_000, requestsPerDay: 10 };
    const r = tokenizerShift(opus45, haiku55, big);
    // 90K × 1.3 = 117K input tokens, so the whole request is billed at the higher Haiku rate.
    expect(r.newMonthly.none).toBeCloseTo((90_000 * 0.1 + 1_000 * 0.5) / 1e6 * 300, 9);
    expect(r.newMonthly.typical).toBeCloseTo((117_000 * 0.5 + 1_300 * 2.5) / 1e6 * 300, 9);
    expect(r.breakEvenGrowth).toBeGreaterThan(1);
  });

  it("handles an empty workload", () => {
    const r = tokenizerShift(opus45, opus56, { ...use, requestsPerDay: 0 });
    expect(r.oldMonthly).toBe(0);
    expect(r.breakEvenGrowth).toBe(Infinity);
  });
});
