/**
 * The direct answer to "how much does an AI token cost?", worked out from the live price data.
 * Shown on the homepage and in its FAQ, so it is always current.
 */
import { featuredIds, models } from "./data";
import { market } from "./insights";
import type { Model } from "./types";

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
};

export interface Range {
  min: number;
  max: number;
  median: number;
  cheapest: Model;
  priciest: Model;
}

function range(pool: Model[], pick: (m: Model) => number): Range {
  const priced = pool.filter((m) => pick(m) > 0);
  const sorted = [...priced].sort((a, b) => pick(a) - pick(b));
  return { min: pick(sorted[0]), max: pick(sorted[sorted.length - 1]), median: median(priced.map(pick)), cheapest: sorted[0], priciest: sorted[sorted.length - 1] };
}

export function tokenCostSummary() {
  const pool = market();
  const popular = featuredIds
    .map((id) => models.find((m) => m.id === id))
    .filter((m): m is Model => Boolean(m && m.price.input > 0 && m.price.output > 0))
    .sort((a, b) => a.price.input - b.price.input);
  const ratios = popular.map((m) => m.price.output / m.price.input);
  const cacheOff = popular.filter((m) => m.price.cacheRead !== undefined).map((m) => Math.round((1 - m.price.cacheRead! / m.price.input) * 100));
  return {
    count: pool.length,
    input: range(pool, (m) => m.price.input),
    output: range(pool, (m) => m.price.output),
    popular,
    /** Output price as a multiple of input, across popular models. */
    ratio: { min: Math.min(...ratios), max: Math.max(...ratios) },
    /** Cached-input discount in percent, across popular models that have one. */
    cacheOff: cacheOff.length ? { min: Math.min(...cacheOff), max: Math.max(...cacheOff) } : null,
  };
}

/** Plain dollar amount for very small per-token prices, e.g. 0.000002 -> "$0.000002". */
export function tiny(n: number): string {
  if (n === 0) return "$0";
  if (n >= 0.01) return `$${n.toFixed(2)}`;
  const digits = Math.min(10, Math.max(2, -Math.floor(Math.log10(n)) + 1));
  return `$${n.toFixed(digits).replace(/0+$/, "").replace(/\.$/, "")}`;
}
