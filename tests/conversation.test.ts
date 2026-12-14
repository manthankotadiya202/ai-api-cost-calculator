import { describe, expect, it } from "vitest";
import { conversationCost, type ConversationSpec } from "../lib/conversation";
import type { Model } from "../lib/types";

const model: Model = {
  id: "x/m",
  provider: "x",
  model: "m",
  name: "M",
  price: { input: 1, output: 10, cacheRead: 0.1, cacheWrite: 1.25 },
  features: { vision: false, functionCalling: true, reasoning: false, promptCaching: true, webSearch: false },
  sourceKey: "x/m",
};

const base: ConversationSpec = {
  systemTokens: 1000,
  toolTokens: 0,
  userTokens: 100,
  replyTokens: 200,
  turns: 1,
  toolCallsPerTurn: 0,
  toolCallTokens: 0,
  toolResultTokens: 0,
  retryRate: 0,
  caching: false,
};

describe("conversationCost", () => {
  it("one turn with no tools is a single plain request", () => {
    const c = conversationCost(model, base);
    expect(c.calls).toBe(1);
    expect(c.freshTokens).toBe(1100);
    expect(c.outputTokens).toBe(200);
    expect(c.total).toBeCloseTo((1100 / 1e6) * 1 + (200 / 1e6) * 10, 10);
    expect(c.total).toBeCloseTo(c.naive, 10);
  });

  it("resends the growing history every turn", () => {
    const c = conversationCost(model, { ...base, turns: 3 });
    // inputs: 1100, 1100+300, 1100+600
    expect(c.freshTokens).toBe(1100 + 1400 + 1700);
    expect(c.total).toBeGreaterThan(c.naive);
  });

  it("caching bills only new tokens at full price", () => {
    const off = conversationCost(model, { ...base, turns: 3 });
    const on = conversationCost(model, { ...base, turns: 3, caching: true });
    expect(on.freshTokens + on.cachedTokens).toBe(off.freshTokens);
    // second call reuses 1100 + previous reply 200
    expect(on.cachedTokens).toBe(1300 + 1600);
    expect(on.total).toBeLessThan(off.total);
  });

  it("each tool call is another model call", () => {
    const c = conversationCost(model, { ...base, toolCallsPerTurn: 2, toolCallTokens: 50, toolResultTokens: 500 });
    expect(c.calls).toBe(3);
    expect(c.outputTokens).toBe(50 + 50 + 200);
    expect(c.freshTokens).toBe(1100 + 1650 + 2200);
  });

  it("retries scale the bill", () => {
    const a = conversationCost(model, base);
    const b = conversationCost(model, { ...base, retryRate: 0.1 });
    expect(b.total).toBeCloseTo(a.total * 1.1, 10);
  });

  it("survives junk input", () => {
    const c = conversationCost(model, { ...base, turns: Number.NaN, userTokens: -5 });
    expect(Number.isFinite(c.total)).toBe(true);
    expect(c.calls).toBe(1);
  });
});
