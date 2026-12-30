/**
 * Unit economics for an app that charges users a flat monthly price and pays per token behind the scenes:
 * AI cost per user, gross margin after AI cost, what heavy users do to it, and the price or usage cap
 * that keeps a target margin.
 */
import { costFor } from "./cost";
import type { Model } from "./types";

export interface UnitInput {
  /** What one user pays you a month, in US dollars. 0 for a free plan. */
  pricePerUser: number;
  /** AI requests a typical user makes a month. */
  requestsPerUser: number;
  inputTokens: number;
  outputTokens: number;
  /** Share of input tokens read from the prompt cache, 0..1. */
  cachedShare: number;
  /** Share of users who are heavy users, 0..1. */
  heavyShare: number;
  /** How many times more requests a heavy user makes than a typical one (at least 1). */
  heavyMultiplier: number;
  /** Gross margin you want to keep after AI cost, 0..1 (0.8 = 80%). */
  targetMargin: number;
  /** Paying users, for the monthly totals. */
  users: number;
}

export interface UnitResult {
  perRequest: number;
  /** AI cost of a typical user a month. */
  typicalCost: number;
  /** AI cost of a heavy user a month. */
  heavyCost: number;
  /** Average AI cost per user, mixing typical and heavy users. */
  avgCost: number;
  /** Margin after AI cost on the average user, or null on a free plan. */
  margin: number | null;
  typicalMargin: number | null;
  heavyMargin: number | null;
  /** Requests a month at which one user's AI cost equals what they pay. */
  breakEvenRequests: number;
  /** Monthly price that keeps the target margin on the average user. */
  priceForTarget: number;
  /** Requests a month a user can make before their AI cost eats into the target margin. */
  capForTarget: number;
  /** Monthly totals for all users. */
  totalCost: number;
  totalRevenue: number;
  totalProfit: number;
}

const num = (n: number) => (Number.isFinite(n) && n > 0 ? n : 0);
const clamp01 = (n: number) => Math.min(1, Math.max(0, Number.isFinite(n) ? n : 0));

export function unitEconomics(model: Pick<Model, "price" | "longContext">, u: UnitInput): UnitResult {
  const perRequest = costFor(model as Model, {
    inputTokens: u.inputTokens,
    outputTokens: u.outputTokens,
    cachedShare: u.cachedShare,
    batch: false,
    requestsPerDay: 1,
  }).perRequest;

  const price = num(u.pricePerUser);
  const reqs = num(u.requestsPerUser);
  const share = clamp01(u.heavyShare);
  const mult = Math.max(1, Number.isFinite(u.heavyMultiplier) ? u.heavyMultiplier : 1);
  // A target of 100% or more can't be met with any AI cost, so cap it just below.
  const target = Math.min(0.99, clamp01(u.targetMargin));
  const users = num(u.users);

  const typicalCost = perRequest * reqs;
  const heavyCost = typicalCost * mult;
  const avgCost = typicalCost * (1 - share) + heavyCost * share;
  const marginOf = (cost: number) => (price > 0 ? (price - cost) / price : null);

  return {
    perRequest,
    typicalCost,
    heavyCost,
    avgCost,
    margin: marginOf(avgCost),
    typicalMargin: marginOf(typicalCost),
    heavyMargin: marginOf(heavyCost),
    breakEvenRequests: perRequest > 0 ? price / perRequest : Infinity,
    priceForTarget: avgCost / (1 - target),
    capForTarget: perRequest > 0 ? (price * (1 - target)) / perRequest : Infinity,
    totalCost: avgCost * users,
    totalRevenue: price * users,
    totalProfit: (price - avgCost) * users,
  };
}
