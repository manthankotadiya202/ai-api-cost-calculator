import { costFor } from "./cost";
import type { Model } from "./types";

/**
 * Long-context pricing: some models charge higher rates once a request's input goes over a threshold
 * (for example 272,000 tokens on OpenAI's GPT-6 family). Above it, every input and output token in that
 * request is billed at the long rate, so one extra token can raise the price of the whole request.
 */

export interface LongContextUse {
  /** All input tokens in the request, cached ones included (they count toward the threshold). */
  inputTokens: number;
  outputTokens: number;
  /** Share of input tokens served from the prompt cache, 0..1. */
  cachedShare: number;
  requestsPerMonth: number;
}

export interface LongContextResult {
  /** Input tokens above which long rates apply; null if the model has a single price. */
  threshold: number | null;
  /** True when this request is over the threshold. */
  over: boolean;
  /** Cost of one request as billed. */
  perRequest: number;
  perMonth: number;
  /** What the same request would cost if it were billed at the short (standard) rates. */
  shortRatePerRequest: number;
  /** Extra cost per request caused by the long rates (0 when under the threshold). */
  surcharge: number;
  /** perRequest ÷ shortRatePerRequest (1 when under the threshold). */
  multiplier: number;
  /** Input tokens to cut to get back to the short rates (0 when under). */
  trimTokens: number;
  /** Cost per request after trimming the input to exactly the threshold (same output). */
  trimmedPerRequest: number | null;
  /** Saving per request from that trim. */
  trimSaving: number;
  /** Input tokens you can still add before the long rates start (0 when over or no threshold). */
  headroom: number;
  /** How much the request cost jumps when its input goes from the threshold to one token over it. */
  cliffJump: number | null;
}

type Priced = Pick<Model, "price" | "longContext">;

const nonNeg = (n: number) => (Number.isFinite(n) && n > 0 ? n : 0);

/** Cost of one request at standard (non-batch) prices, with the long rates when the input is over the threshold. */
export function requestCost(model: Priced, inputTokens: number, outputTokens: number, cachedShare: number): number {
  return costFor(model as Model, { inputTokens, outputTokens, cachedShare, batch: false, requestsPerDay: 1 }).perRequest;
}

export function longContextCost(model: Priced, u: LongContextUse): LongContextResult {
  const input = Math.round(nonNeg(u.inputTokens));
  const output = Math.round(nonNeg(u.outputTokens));
  const share = Math.min(1, nonNeg(u.cachedShare));
  const lc = model.longContext;
  const threshold = lc ? lc.threshold : null;

  const perRequest = requestCost(model, input, output, share);
  // The same request with the long-context rates removed.
  const shortRatePerRequest = requestCost({ price: model.price }, input, output, share);
  const over = threshold !== null && input > threshold;

  const trimmedPerRequest = over ? requestCost(model, threshold, output, share) : null;
  const cliffJump = threshold !== null ? requestCost(model, threshold + 1, output, share) - requestCost(model, threshold, output, share) : null;

  return {
    threshold,
    over,
    perRequest,
    perMonth: perRequest * nonNeg(u.requestsPerMonth),
    shortRatePerRequest,
    surcharge: perRequest - shortRatePerRequest,
    multiplier: shortRatePerRequest > 0 ? perRequest / shortRatePerRequest : 1,
    trimTokens: over ? input - threshold : 0,
    trimmedPerRequest,
    trimSaving: trimmedPerRequest === null ? 0 : perRequest - trimmedPerRequest,
    headroom: threshold !== null && !over ? threshold - input : 0,
    cliffJump,
  };
}

/** Cost of the same request at a few input sizes around the threshold, for a "price cliff" table. */
export function costLadder(model: Priced, outputTokens: number, cachedShare: number): { inputTokens: number; perRequest: number; long: boolean }[] {
  const t = model.longContext?.threshold;
  if (!t) return [];
  const sizes = [Math.round(t * 0.5), Math.round(t * 0.9), t, t + 1, Math.round(t * 1.1), Math.round(t * 1.5), t * 2];
  return sizes.map((n) => ({ inputTokens: n, perRequest: requestCost(model, n, outputTokens, cachedShare), long: n > t }));
}
