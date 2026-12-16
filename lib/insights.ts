/**
 * Page-specific analysis worked out from the price data, so every model, provider and comparison
 * page says something true about that page's own models instead of repeating a template.
 * Everything here is a plain function of the data: it changes whenever prices change.
 */
import { TASKS, ranking, type Task } from "./cheapest";
import { costFor } from "./cost";
import { changelog, isIndexable, models, providerInfo } from "./data";
import type { Model } from "./types";
import retiredFile from "../data/retired.json";

const retiredName = (id: string) => (retiredFile.models as { model: Model }[]).find((e) => e.model.id === id)?.model.name;

/** Typical chat mix used across the site: 3 input tokens for each output token. */
const blend = (m: Model) => (3 * m.price.input + m.price.output) / 4;
const paid = (m: Model) => m.price.input > 0 || m.price.output > 0;

/** Indexable paid models: the market every comparison on the site is made against. */
export const market = (): Model[] => models.filter((m) => isIndexable(m) && paid(m));

const CHAT = { inputTokens: 1_500, outputTokens: 400, cachedShare: 0, batch: false, requestsPerDay: 1 };
export const chatCost = (m: Model) => costFor(m, CHAT).perRequest;

export type Tier = "budget" | "mid-priced" | "premium";

/** Where a model's typical-chat price sits among all tracked models. */
export function pricePosition(m: Model) {
  const pool = market();
  const mine = blend(m);
  const pricier = pool.filter((o) => o.id !== m.id && blend(o) > mine).length;
  const others = pool.filter((o) => o.id !== m.id).length;
  const cheaperThanPct = others > 0 ? Math.round((pricier / others) * 100) : 0;
  const tier: Tier = cheaperThanPct >= 70 ? "budget" : cheaperThanPct >= 30 ? "mid-priced" : "premium";
  return { cheaperThanPct, tier, poolSize: pool.length };
}

/** Position within the provider's own lineup, cheapest first. */
export function providerRank(m: Model) {
  const lineup = market()
    .filter((o) => o.provider === m.provider)
    .sort((a, b) => blend(a) - blend(b));
  const i = lineup.findIndex((o) => o.id === m.id);
  return { rank: i + 1, of: lineup.length, cheapest: lineup[0], priciest: lineup[lineup.length - 1] };
}

/** Share of a typical chat reply's cost that comes from output tokens, 0..1. */
export function outputShare(m: Model): number {
  const c = costFor(m, CHAT);
  return c.perRequest > 0 ? c.output / c.perRequest : 0;
}

const pct = (part: number, whole: number) => (whole > 0 ? Math.round((1 - part / whole) * 100) : 0);

/** Discount the prompt cache gives on input, if the model has one. */
export function cacheDiscount(m: Model): number | null {
  return m.price.cacheRead !== undefined && m.price.input > 0 ? pct(m.price.cacheRead, m.price.input) : null;
}

/** Discount the batch API gives on a typical chat request, if the model has batch prices. */
export function batchDiscount(m: Model): number | null {
  if (m.price.batchInput === undefined && m.price.batchOutput === undefined) return null;
  const normal = costFor(m, CHAT).perRequest;
  const batch = costFor(m, { ...CHAT, batch: true }).perRequest;
  return normal > 0 && batch < normal ? pct(batch, normal) : null;
}

/**
 * Money saved per 10,000 requests when a fixed 2,000-token system prompt is read from cache
 * instead of sent as fresh input. Ignores the one-off cache write, which is tiny at this volume.
 */
export function cacheSavingPer10k(m: Model): number | null {
  if (m.price.cacheRead === undefined) return null;
  return ((2_000 * 10_000) / 1_000_000) * (m.price.input - m.price.cacheRead);
}

/** Roughly how many book pages fit in the context window (about 500 words a page). */
export function contextPages(m: Model): number | null {
  return m.contextWindow ? Math.round((m.contextWindow * 0.75) / 500) : null;
}

/** How many typical chat replies a budget buys. */
export function repliesFor(m: Model, dollars: number): number | null {
  const c = chatCost(m);
  return c > 0 ? Math.floor(dollars / c) : null;
}

/** Jobs from the "cheapest model for…" lists where this model makes the top 10. */
export function taskRanks(m: Model): { task: Task; rank: number }[] {
  return TASKS.map((task) => ({ task, rank: ranking(task, 10).findIndex((r) => r.m.id === m.id) + 1 })).filter((x) => x.rank > 0);
}

const FIELD: Record<string, string> = {
  input: "input",
  output: "output",
  cacheRead: "cached input",
  cacheWrite: "cache write",
  batchInput: "batch input",
  batchOutput: "batch output",
};

/** Plain-English list of the provider's latest price events, newest first. */
export function providerChanges(provider: string, limit = 6) {
  const byId = new Map(models.map((m) => [m.id, m]));
  const out: { date: string; text: string }[] = [];
  for (const entry of changelog) {
    for (const c of entry.changes) {
      if (!c.id.startsWith(`${provider}/`)) continue;
      const name = byId.get(c.id)?.name ?? retiredName(c.id) ?? c.id.slice(provider.length + 1);
      const text =
        c.type === "price"
          ? `${name}: ${FIELD[c.field] ?? c.field} price ${c.to !== null && c.from !== null && c.to < c.from ? "cut" : "changed"} from $${c.from} to $${c.to} per 1M tokens`
          : c.type === "added"
            ? `${name} added`
            : `${name} removed`;
      out.push({ date: entry.date, text });
    }
  }
  return out.slice(0, limit);
}

/** Facts about a provider's whole lineup. */
export function providerSummary(provider: string) {
  const lineup = market()
    .filter((m) => m.provider === provider)
    .sort((a, b) => blend(a) - blend(b));
  if (lineup.length === 0) return null;
  const share = (f: (m: Model) => boolean) => lineup.filter(f).length;
  const biggest = [...lineup].sort((a, b) => (b.contextWindow ?? 0) - (a.contextWindow ?? 0))[0];
  const inputs = lineup.map((m) => m.price.input).sort((a, b) => a - b);
  const median = inputs[Math.floor(inputs.length / 2)];

  // How this provider's cheapest model ranks against the other providers' cheapest models.
  const cheapestBy = new Map<string, number>();
  for (const m of market()) {
    const c = chatCost(m);
    cheapestBy.set(m.provider, Math.min(cheapestBy.get(m.provider) ?? Infinity, c));
  }
  const ranked = [...cheapestBy.entries()].sort((a, b) => a[1] - b[1]).map(([p]) => p);

  return {
    lineup,
    count: lineup.length,
    cheapest: lineup[0],
    priciest: lineup[lineup.length - 1],
    biggest,
    minInput: inputs[0],
    maxInput: inputs[inputs.length - 1],
    medianInput: median,
    caching: share((m) => m.price.cacheRead !== undefined),
    batch: share((m) => m.price.batchInput !== undefined),
    vision: share((m) => m.features.vision),
    reasoning: share((m) => m.features.reasoning),
    entryRank: ranked.indexOf(provider) + 1,
    providerCount: ranked.length,
  };
}

/**
 * Reply length, as a share of prompt length, at which two models cost the same per request.
 * Null when one model is cheaper (or equal) on both input and output.
 */
export function breakEvenReplyRatio(a: Model, b: Model): number | null {
  const dIn = b.price.input - a.price.input;
  const dOut = a.price.output - b.price.output;
  if (dIn === 0 || dOut === 0 || Math.sign(dIn) !== Math.sign(dOut)) return null;
  const r = dIn / dOut;
  return r > 0 && Number.isFinite(r) ? r : null;
}

/** Monthly cost of 1,000 typical chat replies a day, with and without half the prompt cached. */
export function chatMonthly(m: Model) {
  const base = { inputTokens: 1_500, outputTokens: 400, batch: false, requestsPerDay: 1_000 };
  return {
    plain: costFor(m, { ...base, cachedShare: 0 }).perMonth,
    cached: costFor(m, { ...base, cachedShare: m.price.cacheRead !== undefined ? 0.5 : 0 }).perMonth,
  };
}

/** Newest price change for a model, as plain words. */
export function lastChange(m: Model): { date: string; text: string } | null {
  for (const entry of changelog) {
    const c = entry.changes.find((x) => x.id === m.id);
    if (!c) continue;
    if (c.type === "price")
      return { date: entry.date, text: `${FIELD[c.field] ?? c.field} price went from $${c.from} to $${c.to} per 1M tokens` };
    if (c.type === "added") return { date: entry.date, text: "added to our tracker" };
  }
  return null;
}

export const providerName = (m: Model) => providerInfo(m.provider).name;
