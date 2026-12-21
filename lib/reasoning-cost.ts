import { costFor } from "./cost";
import type { Model } from "./types";

/** One request to a reasoning model, in tokens, plus how many such requests a month. */
export interface ReasoningUse {
  inputTokens: number;
  /** The visible answer: output tokens minus thinking tokens. */
  answerTokens: number;
  /** Hidden thinking (reasoning) tokens, billed at the output price. */
  thinkingTokens: number;
  requestsPerMonth: number;
}

export interface ReasoningCost {
  input: number;
  answer: number;
  thinking: number;
  perRequest: number;
  perMonth: number;
  /** Share of the request cost that is thinking, 0..1. */
  thinkingShare: number;
  /** Output price per 1M tokens that applied (long-context rate when the input is above the threshold). */
  outputPrice: number;
  longContext: boolean;
}

type Priced = Pick<Model, "price" | "longContext">;

const nonNeg = (n: number) => (Number.isFinite(n) && n > 0 ? n : 0);

/** Cost of a request when thinking tokens are billed as output, at standard (non-batch, uncached) prices. */
export function reasoningCost(model: Priced, u: ReasoningUse): ReasoningCost {
  const answerTokens = nonNeg(u.answerTokens);
  const thinkingTokens = nonNeg(u.thinkingTokens);
  const c = costFor(model as Model, {
    inputTokens: nonNeg(u.inputTokens),
    outputTokens: answerTokens + thinkingTokens,
    cachedShare: 0,
    batch: false,
    requestsPerDay: 1,
  });
  const outputPrice = c.longContext ? model.longContext!.output : model.price.output;
  const thinking = (thinkingTokens / 1e6) * outputPrice;
  const answer = c.output - thinking;
  const perRequest = c.perRequest;
  return {
    input: c.input,
    answer,
    thinking,
    perRequest,
    perMonth: perRequest * nonNeg(u.requestsPerMonth),
    thinkingShare: perRequest > 0 ? thinking / perRequest : 0,
    outputPrice,
    longContext: c.longContext,
  };
}

/**
 * The most thinking tokens a model can use per request and still cost no more than `targetPerRequest`.
 * Returns null when even zero thinking costs more than the target.
 */
export function breakEvenThinking(model: Priced, u: Omit<ReasoningUse, "thinkingTokens" | "requestsPerMonth">, targetPerRequest: number): number | null {
  const base = reasoningCost(model, { ...u, thinkingTokens: 0, requestsPerMonth: 1 });
  if (base.perRequest > targetPerRequest) return null;
  if (base.outputPrice <= 0) return Infinity;
  // Tiny tolerance so a target computed from the same prices doesn't lose a token to float rounding.
  return Math.floor(((targetPerRequest - base.perRequest) / base.outputPrice) * 1e6 + 1e-6);
}
