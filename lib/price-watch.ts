/** Announced price changes and time-of-day pricing, from hand-checked data files. */
import scheduled from "../data/scheduled.json";
import timePricing from "../data/time-pricing.json";
import { costFor } from "./cost";
import { featuredIds, isIndexable, models } from "./data";
import type { Model } from "./types";

export interface Rates {
  input: number;
  cacheRead?: number;
  output: number;
}

export interface ScheduledChange {
  id: string;
  date: string;
  provider: string;
  title: string;
  summary: string;
  reason: string;
  models: { id: string; name: string; from: Rates; to: Rates }[];
  sources: { title: string; url: string }[];
  checked: string;
}

export const changes = (scheduled.changes as ScheduledChange[]).slice().sort((a, b) => a.date.localeCompare(b.date));

/** Today's date (UTC) at build time, as YYYY-MM-DD. */
export const today = () => new Date().toISOString().slice(0, 10);

export const upcoming = (on = today()) => changes.filter((c) => c.date > on);
export const recent = (on = today()) => changes.filter((c) => c.date <= on).reverse();

/** The next announced change for a model, if any. */
export function nextChangeFor(id: string, on = today()) {
  for (const c of upcoming(on)) {
    const m = c.models.find((x) => x.id === id);
    if (m) return { change: c, rates: m };
  }
  return null;
}

/** A typical workload used to show what a change means in dollars: 1,000 chat replies a day. */
export const WORKLOAD = { inputTokens: 1_500, outputTokens: 400, cachedShare: 0, batch: false, requestsPerDay: 1_000 };

const withRates = (m: Model, r: Rates): Model => ({ ...m, price: { ...m.price, input: r.input, output: r.output, cacheRead: r.cacheRead ?? m.price.cacheRead } });

export function monthlyBeforeAfter(m: Model, from: Rates, to: Rates) {
  return { before: costFor(withRates(m, from), WORKLOAD).perMonth, after: costFor(withRates(m, to), WORKLOAD).perMonth };
}

/**
 * Cheaper models with the same key features as the affected model, priced at today's rates,
 * that would cost less than the affected model after the change.
 */
export function alternativesFor(m: Model, after: number, limit = 5) {
  const pool = models
    .filter(
      (o) =>
        o.id !== m.id &&
        o.provider !== m.provider &&
        isIndexable(o) &&
        o.price.input > 0 &&
        (!m.features.vision || o.features.vision) &&
        (!m.features.functionCalling || o.features.functionCalling) &&
        (o.contextWindow ?? 0) >= Math.min(m.contextWindow ?? 0, 200_000),
    )
    .map((o) => ({ m: o, perMonth: costFor(o, WORKLOAD).perMonth }))
    .filter((x) => x.perMonth < after);
  // Well-known models first (the ones people actually switch to), then the closest in price.
  const popular = pool.filter((x) => featuredIds.includes(x.m.id)).sort((a, b) => b.perMonth - a.perMonth).slice(0, 3);
  const others = pool.filter((x) => !popular.includes(x)).sort((a, b) => b.perMonth - a.perMonth);
  return [...popular, ...others].slice(0, limit);
}

export interface TimeModel {
  id: string;
  label: string;
  peak: Rates;
  offPeak: Rates;
}

export const deepseekHours = timePricing.deepseek as {
  name: string;
  source: { title: string; url: string };
  checked: string;
  peak: { days: number[]; windowsUtc: number[][]; note: string };
  models: TimeModel[];
};

/** Whether a moment is in DeepSeek's peak window (holidays are not known here, so they count as normal days). */
export function isPeak(d: Date, peak = deepseekHours.peak): boolean {
  const day = d.getUTCDay();
  if (!peak.days.includes(day)) return false;
  const h = d.getUTCHours() + d.getUTCMinutes() / 60;
  return peak.windowsUtc.some(([a, b]) => h >= a && h < b);
}

/** The next moment the status flips, searching minute by minute in 15-minute steps (windows start on the hour). */
export function nextSwitch(d: Date, peak = deepseekHours.peak): Date {
  const now = isPeak(d, peak);
  const t = new Date(d);
  t.setUTCSeconds(0, 0);
  t.setUTCMinutes(Math.floor(t.getUTCMinutes() / 15) * 15);
  for (let i = 0; i < 7 * 24 * 4 + 1; i++) {
    t.setUTCMinutes(t.getUTCMinutes() + 15);
    if (isPeak(t, peak) !== now) return t;
  }
  return t;
}
