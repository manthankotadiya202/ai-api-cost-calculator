import type { Model } from "./types";

export interface Workload {
  inputTokens: number;
  outputTokens: number;
  /** Share of input tokens served from the prompt cache, 0..1. */
  cachedShare: number;
  /** Use batch-API prices where the model has them. */
  batch: boolean;
  requestsPerDay: number;
}

export interface CostBreakdown {
  input: number;
  cachedInput: number;
  output: number;
  perRequest: number;
  perDay: number;
  perMonth: number;
  /** True when long-context (above threshold) prices were used. */
  longContext: boolean;
  /** True when batch prices were asked for and the model has them. */
  batchApplied: boolean;
}

export const DAYS_PER_MONTH = 30;

const clamp01 = (n: number) => Math.min(1, Math.max(0, Number.isFinite(n) ? n : 0));
const nonNeg = (n: number) => (Number.isFinite(n) && n > 0 ? n : 0);

export function costFor(model: Model, w: Workload): CostBreakdown {
  const inputTokens = nonNeg(w.inputTokens);
  const outputTokens = nonNeg(w.outputTokens);
  const share = clamp01(w.cachedShare);

  const lc = model.longContext && inputTokens > model.longContext.threshold ? model.longContext : undefined;
  let inPrice = lc ? lc.input : model.price.input;
  let outPrice = lc ? lc.output : model.price.output;
  let cachePrice = lc?.cacheRead ?? model.price.cacheRead ?? inPrice;

  const batchApplied = w.batch && model.price.batchInput !== undefined && model.price.batchOutput !== undefined && !lc;
  if (batchApplied) {
    // Batch discounts apply to the base rates; cached reads keep their own rate.
    inPrice = model.price.batchInput!;
    outPrice = model.price.batchOutput!;
    cachePrice = Math.min(cachePrice, inPrice);
  }

  const cachedTokens = inputTokens * share;
  const freshTokens = inputTokens - cachedTokens;

  const input = (freshTokens / 1e6) * inPrice;
  const cachedInput = (cachedTokens / 1e6) * cachePrice;
  const output = (outputTokens / 1e6) * outPrice;
  const perRequest = input + cachedInput + output;
  const perDay = perRequest * nonNeg(w.requestsPerDay);

  return {
    input,
    cachedInput,
    output,
    perRequest,
    perDay,
    perMonth: perDay * DAYS_PER_MONTH,
    longContext: Boolean(lc),
    batchApplied,
  };
}

/** Rough token estimate for non-OpenAI models: ~4 characters per token for English. */
export function estimateTokens(text: string): number {
  if (!text) return 0;
  return Math.ceil(text.length / 4);
}
