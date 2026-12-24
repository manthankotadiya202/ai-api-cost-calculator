/**
 * Paid speed tiers: OpenAI Fast and Ultrafast mode and Claude fast mode charge a multiple of a model's
 * standard prices for faster replies. This works out what that multiple costs for a workload, what it
 * will cost after an announced change, and (when you know your reply times) what each second saved costs.
 */
import { costFor } from "./cost";
import type { Model } from "./types";

type Priced = Pick<Model, "price" | "longContext">;

export interface SpeedTierChange {
  /** First day (YYYY-MM-DD) the new multiplier applies. */
  date: string;
  multiplier: number;
}

export interface SpeedTierOption {
  tier: string;
  multiplier: number;
  change?: SpeedTierChange;
}

export interface SpeedUse {
  inputTokens: number;
  outputTokens: number;
  /** Share of input tokens read from the prompt cache, 0..1. */
  cachedShare: number;
  requestsPerMonth: number;
}

const nonNeg = (n: number) => (Number.isFinite(n) && n > 0 ? n : 0);

/** The multiplier in force on a given day: the announced one from its date onward, the current one before. */
export function multiplierOn(t: SpeedTierOption, on: string): number {
  return t.change && on >= t.change.date ? t.change.multiplier : t.multiplier;
}

/** The model's prices with every token rate (long-context rates included) multiplied. */
export function scalePrices<T extends Priced>(m: T, multiplier: number): Priced {
  const k = nonNeg(multiplier);
  const p = m.price;
  return {
    price: {
      ...p,
      input: p.input * k,
      output: p.output * k,
      cacheRead: p.cacheRead === undefined ? undefined : p.cacheRead * k,
      cacheWrite: p.cacheWrite === undefined ? undefined : p.cacheWrite * k,
      // Speed tiers can't be combined with batch processing.
      batchInput: undefined,
      batchOutput: undefined,
    },
    longContext: m.longContext
      ? {
          ...m.longContext,
          input: m.longContext.input * k,
          output: m.longContext.output * k,
          cacheRead: m.longContext.cacheRead === undefined ? undefined : m.longContext.cacheRead * k,
        }
      : undefined,
  };
}

/** Cost of one request at standard prices times the multiplier (no batch discount). */
export function requestCostAt(m: Priced, u: SpeedUse, multiplier: number): number {
  const scaled = scalePrices(m, multiplier) as Model;
  return costFor(scaled, {
    inputTokens: nonNeg(u.inputTokens),
    outputTokens: nonNeg(u.outputTokens),
    cachedShare: Math.min(1, nonNeg(u.cachedShare)),
    batch: false,
    requestsPerDay: 1,
  }).perRequest;
}

export interface SpeedTierRow {
  tier: string;
  multiplier: number;
  perRequest: number;
  perMonth: number;
  /** Extra cost over standard speed. */
  extraPerRequest: number;
  extraPerMonth: number;
  /** The same tier after an announced multiplier change, if one is still ahead. */
  after?: { date: string; multiplier: number; perRequest: number; perMonth: number; extraPerMonth: number };
}

export interface SpeedTierResult {
  standard: { perRequest: number; perMonth: number };
  tiers: SpeedTierRow[];
}

export function speedTierCosts(m: Priced, u: SpeedUse, tiers: SpeedTierOption[], on: string): SpeedTierResult {
  const n = nonNeg(u.requestsPerMonth);
  const base = requestCostAt(m, u, 1);
  return {
    standard: { perRequest: base, perMonth: base * n },
    tiers: tiers.map((t) => {
      const k = multiplierOn(t, on);
      const per = requestCostAt(m, u, k);
      const row: SpeedTierRow = { tier: t.tier, multiplier: k, perRequest: per, perMonth: per * n, extraPerRequest: per - base, extraPerMonth: (per - base) * n };
      if (t.change && on < t.change.date) {
        const later = requestCostAt(m, u, t.change.multiplier);
        row.after = { date: t.change.date, multiplier: t.change.multiplier, perRequest: later, perMonth: later * n, extraPerMonth: (later - base) * n };
      }
      return row;
    }),
  };
}

export interface TimeSaved {
  /** Seconds the faster tier saves on each request. */
  secondsPerRequest: number;
  /** Hours saved across the month's requests. */
  hoursPerMonth: number;
  /** Extra money paid for each hour of waiting saved; null when nothing is saved. */
  costPerHourSaved: number | null;
}

/**
 * Time saved when the reply streams `speedup` times faster. `replySeconds` is how long the reply takes
 * to generate at standard speed; only that part speeds up (time to first token doesn't change).
 */
export function timeSaved(replySeconds: number, speedup: number, extraPerRequest: number, requestsPerMonth: number): TimeSaved {
  const s = nonNeg(replySeconds);
  const k = nonNeg(speedup);
  const secondsPerRequest = k > 1 ? s - s / k : 0;
  const n = nonNeg(requestsPerMonth);
  return {
    secondsPerRequest,
    hoursPerMonth: (secondsPerRequest * n) / 3600,
    costPerHourSaved: secondsPerRequest > 0 ? (extraPerRequest / secondsPerRequest) * 3600 : null,
  };
}
