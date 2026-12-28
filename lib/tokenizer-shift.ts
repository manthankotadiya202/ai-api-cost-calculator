/**
 * What Claude's newer tokenizer does to a bill. Anthropic says Claude 4.7 and later count the
 * same text as more tokens: "about 30%" more, and "up to about 35 percent" more, depending on
 * the content. Prices per token are lower on most newer models, so whether a switch saves
 * money depends on how much your own text grows.
 *
 * Sources (checked December 28, 2026):
 * - https://platform.claude.com/docs/en/about-claude/models/optimizing-for-cost-and-intelligence
 * - https://platform.claude.com/docs/en/models/opus-5-6/migration-guide
 * - https://www.anthropic.com/news/claude-opus-4-7 ("roughly 1.0–1.35×")
 */
import { costFor } from "./cost";
import type { Model } from "./types";

/** Anthropic's own figures: no change, about 30% more, up to about 35% more. */
export const TOKEN_GROWTH = { none: 1, typical: 1.3, high: 1.35 } as const;

export const TOKENIZER_SOURCES = [
  { title: "Claude Opus 5.6 migration guide", url: "https://platform.claude.com/docs/en/models/opus-5-6/migration-guide" },
  { title: "Optimizing for cost and intelligence", url: "https://platform.claude.com/docs/en/about-claude/models/optimizing-for-cost-and-intelligence" },
  { title: "Introducing Claude Opus 4.7", url: "https://www.anthropic.com/news/claude-opus-4-7" },
];

/**
 * The Claude version in a model id, e.g. "claude-opus-4-5" → [4, 5], "claude-sonnet-5" → [5, 0].
 * Dated suffixes ("-20251101") are ignored. Undefined for anything we can't read.
 */
export function claudeVersion(id: string): [number, number] | undefined {
  const m = id.replace(/^anthropic\//, "").match(/^claude-(?:opus|sonnet|haiku|fable|mythos)-(\d{1,2})(?:-(\d{1,2}))?(?:-\d{8})?$/);
  if (!m) return undefined;
  return [Number(m[1]), m[2] ? Number(m[2]) : 0];
}

/** Claude 4.7 and later use the newer tokenizer. Undefined when the id isn't a versioned Claude model. */
export function usesNewTokenizer(id: string): boolean | undefined {
  const v = claudeVersion(id);
  if (!v) return undefined;
  return v[0] > 4 || (v[0] === 4 && v[1] >= 7);
}

export interface ShiftUse {
  /** Tokens per request as counted on the old model. */
  inputTokens: number;
  outputTokens: number;
  /** Share of input read from the prompt cache, 0..1. */
  cachedShare: number;
  requestsPerDay: number;
}

type Priced = Pick<Model, "price" | "longContext">;

export interface ShiftResult {
  /** Monthly cost on the old model, at your token counts. */
  oldMonthly: number;
  /** Monthly cost on the new model if the same text took 1.0×, 1.3× and 1.35× the tokens. */
  newMonthly: { none: number; typical: number; high: number };
  /** Change against the old model at each growth level (negative = saving). */
  diff: { none: number; typical: number; high: number };
  /**
   * How much the token count can grow before the new model costs more than the old one,
   * e.g. 0.25 for 25%. Infinity when the new model is never dearer, 0 when it is dearer even at 1.0×.
   */
  breakEvenGrowth: number;
}

const monthly = (m: Priced, u: ShiftUse, growth: number) =>
  costFor(m as Model, {
    inputTokens: u.inputTokens * growth,
    outputTokens: u.outputTokens * growth,
    cachedShare: u.cachedShare,
    requestsPerDay: u.requestsPerDay,
    batch: false,
  }).perMonth;

/**
 * Compares an old-tokenizer model with a new-tokenizer one on the same text. Growth is applied
 * to input and output alike, because both are the same kind of text run through the same tokenizer.
 */
export function tokenizerShift(oldModel: Priced, newModel: Priced, u: ShiftUse): ShiftResult {
  const oldMonthly = monthly(oldModel, u, 1);
  const newMonthly = {
    none: monthly(newModel, u, TOKEN_GROWTH.none),
    typical: monthly(newModel, u, TOKEN_GROWTH.typical),
    high: monthly(newModel, u, TOKEN_GROWTH.high),
  };
  const diff = { none: newMonthly.none - oldMonthly, typical: newMonthly.typical - oldMonthly, high: newMonthly.high - oldMonthly };
  return { oldMonthly, newMonthly, diff, breakEvenGrowth: breakEven(oldModel, newModel, u, oldMonthly) };
}

/**
 * Cost grows in a straight line with token count, except where a long-context limit is crossed,
 * so search for the break-even point instead of dividing.
 */
function breakEven(oldModel: Priced, newModel: Priced, u: ShiftUse, oldMonthly: number): number {
  if (oldMonthly <= 0) return Infinity;
  const at = (g: number) => monthly(newModel, u, g);
  if (at(1) >= oldMonthly) return 0;
  let hi = 2;
  while (at(hi) < oldMonthly) {
    hi *= 2;
    if (hi > 1e6) return Infinity;
  }
  let lo = 1;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (at(mid) < oldMonthly) lo = mid;
    else hi = mid;
  }
  return lo - 1;
}
