/**
 * Batch API savings: what moving work that can wait to a provider's batch API saves.
 * Pure functions, shared by the batch calculator page and its tests.
 */
import { costFor, DAYS_PER_MONTH } from "./cost";
import type { Model } from "./types";

type Priced = Pick<Model, "price" | "longContext">;

export interface BatchJob {
  /** Input tokens per request, cached tokens included. */
  inputTokens: number;
  /** Output tokens per request, thinking tokens included. */
  outputTokens: number;
  requestsPerMonth: number;
  /** Share of the requests that can wait for a batch result, 0..1. */
  batchShare: number;
}

export interface BatchSavings {
  /** Everything at standard prices. */
  standard: number;
  /** The batch share at batch prices, the rest at standard prices. */
  withBatch: number;
  saved: number;
  savedPerYear: number;
  /** saved / standard, 0..1. */
  savedShare: number;
  /** False when the model has no batch price, or the prompt is above its long-context limit. */
  batchApplied: boolean;
  longContext: boolean;
}

const clamp01 = (n: number) => Math.min(1, Math.max(0, Number.isFinite(n) ? n : 0));
const nonNeg = (n: number) => (Number.isFinite(n) && n > 0 ? n : 0);

export const hasBatch = (m: Priced) =>
  m.price.batchInput !== undefined && m.price.batchOutput !== undefined && (m.price.input > 0 || m.price.output > 0);

/** The batch discount on input and output prices, as shares (0.5 = half price), or null if there is no batch price. */
export function batchDiscount(m: Priced): { input: number; output: number } | null {
  if (!hasBatch(m)) return null;
  const off = (std: number, batch: number) => (std > 0 ? Math.max(0, 1 - batch / std) : 0);
  return { input: off(m.price.input, m.price.batchInput!), output: off(m.price.output, m.price.batchOutput!) };
}

export function batchSavings(m: Priced, job: BatchJob): BatchSavings {
  const share = clamp01(job.batchShare);
  const w = {
    inputTokens: nonNeg(job.inputTokens),
    outputTokens: nonNeg(job.outputTokens),
    cachedShare: 0,
    requestsPerDay: nonNeg(job.requestsPerMonth) / DAYS_PER_MONTH,
  };
  const model = m as Model;
  const std = costFor(model, { ...w, batch: false });
  const bat = costFor(model, { ...w, batch: true });
  const standard = std.perMonth;
  const withBatch = bat.batchApplied ? standard * (1 - share) + bat.perMonth * share : standard;
  const saved = Math.max(0, standard - withBatch);
  return {
    standard,
    withBatch,
    saved,
    savedPerYear: saved * 12,
    savedShare: standard > 0 ? saved / standard : 0,
    batchApplied: bat.batchApplied,
    longContext: std.longContext,
  };
}

/** Models with batch prices, cheapest first for this job when all of it runs through batch. */
export function cheapestOnBatch<T extends Priced>(models: T[], job: Omit<BatchJob, "batchShare">, limit = 5): { model: T; perMonth: number }[] {
  return models
    .filter(hasBatch)
    .map((model) => {
      const r = batchSavings(model, { ...job, batchShare: 1 });
      return { model, perMonth: r.withBatch, applied: r.batchApplied };
    })
    .filter((x) => x.applied)
    .sort((a, b) => a.perMonth - b.perMonth)
    .slice(0, limit)
    .map(({ model, perMonth }) => ({ model, perMonth }));
}
