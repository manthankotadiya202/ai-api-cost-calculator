/**
 * Head-to-head comparison pages: every pair of popular models, e.g. /compare/gpt-6.2-sol-vs-claude-opus-5-5/.
 * Built from the same price data as the rest of the site, so they update whenever prices do.
 */
import { costFor } from "./cost";
import { featuredIds, models } from "./data";
import { SCENARIOS, wordsToTokens } from "./scenarios";
import type { Model } from "./types";

export interface Pair {
  slug: string;
  a: Model;
  b: Model;
}

const byId = new Map(models.map((m) => [m.id, m]));

/** Model slugs are unique among popular models; add the provider if two ever clash. */
function part(m: Model, all: Model[]): string {
  const clash = all.filter((o) => o.model === m.model).length > 1;
  return (clash ? `${m.provider}-${m.model}` : m.model).toLowerCase().replace(/[^a-z0-9.-]+/g, "-");
}

function buildPairs(): Pair[] {
  const list = featuredIds.map((id) => byId.get(id)).filter((m): m is Model => Boolean(m));
  const out: Pair[] = [];
  for (let i = 0; i < list.length; i++) {
    for (let j = i + 1; j < list.length; j++) {
      const a = list[i];
      const b = list[j];
      out.push({ slug: `${part(a, list)}-vs-${part(b, list)}`, a, b });
    }
  }
  return out;
}

export const pairs: Pair[] = buildPairs();

export function findPair(slug: string): Pair | undefined {
  return pairs.find((p) => p.slug === slug);
}

export function pairsWith(id: string): Pair[] {
  return pairs.filter((p) => p.a.id === id || p.b.id === id);
}

export const compareHref = (p: Pair) => `/compare/${p.slug}/`;

/** Typical chat-style mix: 3 input tokens for every output token. */
export const blended = (m: Model) => (3 * m.price.input + m.price.output) / 4;

/** How much cheaper `cheap` is than `dear`, as a whole percent. */
export function pctCheaper(cheap: number, dear: number): number {
  return dear > 0 ? Math.round((1 - cheap / dear) * 100) : 0;
}

export function scenarioCosts(m: Model) {
  return SCENARIOS.map((s) => {
    const c = costFor(m, {
      inputTokens: wordsToTokens(s.inWords),
      outputTokens: wordsToTokens(s.outWords),
      cachedShare: s.cachedPct / 100,
      batch: Boolean(s.batch),
      requestsPerDay: s.perDay,
    });
    return { s, cost: s.oneOff ? c.perRequest : c.perMonth };
  });
}
