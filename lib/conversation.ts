/**
 * Cost of a multi-turn chat or agent run. Unlike a single request, every turn resends the whole
 * conversation so far, and every tool call is one more model call with that context. This is
 * why chatbots and agents cost far more than "tokens in × price" suggests.
 *
 * Model per turn k (k = 0..turns-1), with `calls = 1 + toolCalls`:
 *   call j input  = system + tools + history_k + user + j × (callOut + toolResult)
 *   call j output = callOut for tool calls, reply for the last call
 *   history_{k+1} = history_k + user + toolCalls × (callOut + toolResult) + reply
 * With caching on, everything already seen by an earlier call is read from cache; only new
 * tokens are written (cache-write price where the model has one, else the input price).
 * Retries add a share of failed calls billed again in full.
 */
import type { Model } from "./types";

export interface ConversationSpec {
  /** Instructions sent with every call (system prompt). */
  systemTokens: number;
  /** Tool definitions (JSON schemas) sent with every call. */
  toolTokens: number;
  /** What the person types each turn. */
  userTokens: number;
  /** The model's final answer each turn. */
  replyTokens: number;
  /** Messages from the person in one conversation. */
  turns: number;
  /** Tool calls the model makes per turn (searches, lookups, actions). */
  toolCallsPerTurn: number;
  /** Size of each tool call the model writes. */
  toolCallTokens: number;
  /** Size of each tool result fed back in. */
  toolResultTokens: number;
  /** Share of calls that fail and are retried, 0..1. */
  retryRate: number;
  caching: boolean;
}

export interface ConversationCost {
  /** Fresh input tokens billed at the input (or cache-write) price. */
  freshTokens: number;
  /** Input tokens read from the cache. */
  cachedTokens: number;
  outputTokens: number;
  calls: number;
  input: number;
  cached: number;
  output: number;
  total: number;
  /** What the same conversation would cost if nothing were resent (naive estimate). */
  naive: number;
}

const n = (x: number) => (Number.isFinite(x) && x > 0 ? x : 0);

export function conversationCost(model: Model, s: ConversationSpec): ConversationCost {
  const sys = n(s.systemTokens);
  const tools = n(s.toolTokens);
  const user = n(s.userTokens);
  const reply = n(s.replyTokens);
  const turns = Math.max(1, Math.round(n(s.turns)) || 1);
  const toolCalls = Math.round(n(s.toolCallsPerTurn));
  const callOut = n(s.toolCallTokens);
  const result = n(s.toolResultTokens);
  const retry = Math.min(1, n(s.retryRate));

  const inPrice = model.price.input;
  const outPrice = model.price.output;
  const readPrice = s.caching ? (model.price.cacheRead ?? inPrice) : inPrice;
  const writePrice = s.caching ? (model.price.cacheWrite ?? inPrice) : inPrice;

  let fresh = 0;
  let cached = 0;
  let out = 0;
  let calls = 0;
  let seen = 0; // tokens already sent in an earlier call (cacheable prefix)
  let history = 0;

  for (let k = 0; k < turns; k++) {
    for (let j = 0; j <= toolCalls; j++) {
      const input = sys + tools + history + user + j * (callOut + result);
      const reuse = s.caching ? Math.min(seen, input) : 0;
      cached += reuse;
      fresh += input - reuse;
      out += j < toolCalls ? callOut : reply;
      seen = input;
      calls++;
    }
    history += user + toolCalls * (callOut + result) + reply;
    // The final reply becomes part of the prefix for the next turn.
    seen += reply;
  }

  const factor = 1 + retry;
  const input = (fresh / 1e6) * writePrice * factor;
  const cachedCost = (cached / 1e6) * readPrice * factor;
  const output = (out / 1e6) * outPrice * factor;
  const naive = ((turns * (sys + user)) / 1e6) * inPrice + ((turns * reply) / 1e6) * outPrice;
  return {
    freshTokens: fresh * factor,
    cachedTokens: cached * factor,
    outputTokens: out * factor,
    calls: calls * factor,
    input,
    cached: cachedCost,
    output,
    total: input + cachedCost + output,
    naive,
  };
}

/** Words → tokens, the site's usual rule of thumb for English. */
export const wordsToTokens = (words: number) => Math.round(n(words) * 1.33);
