/**
 * Is prompt caching worth it? Compares sending a shared prompt uncached with each cache
 * lifetime a provider sells. Saving to the cache costs more than normal input, reading it back
 * costs far less, so the answer depends on how often the prompt comes back before it expires.
 */
import { DAYS_PER_MONTH } from "./cost";
import type { Model } from "./types";

export interface CacheOption {
  label: string;
  /** How long an entry lasts. */
  minutes: number;
  /** Price of a cache write, as a multiple of the input price. */
  write: number;
  /** True when each read restarts the clock. */
  readsExtend: boolean;
}

export interface CacheUse {
  /** Tokens at the start of the prompt that are the same every time. */
  sharedTokens: number;
  /** Tokens that differ per request. Never cached here. */
  newTokens: number;
  /** Requests in one session (one chat, one agent run, one burst of work). */
  requests: number;
  /** Minutes between requests in a session. */
  gapMinutes: number;
  sessionsPerDay: number;
}

export interface CacheResult {
  /** Null for "no caching". */
  option: CacheOption | null;
  /** Cache writes in one session. */
  writes: number;
  reads: number;
  perMonth: number;
}

const pos = (x: number) => (Number.isFinite(x) && x > 0 ? x : 0);

/** How many of a session's evenly spaced requests have to write the cache again. */
export function writesPerSession(o: CacheOption, requests: number, gapMinutes: number): number {
  const n = Math.max(1, Math.round(pos(requests)));
  const gap = pos(gapMinutes);
  if (gap === 0) return 1;
  if (o.readsExtend) return gap <= o.minutes ? 1 : n;
  return Math.ceil(n / (Math.floor(o.minutes / gap) + 1));
}

/** Share of cacheable tokens that must be read back before caching beats not caching. */
export const breakEvenHitRate = (write: number, read: number) => (write <= 1 ? 0 : (write - 1) / (write - read));

/** Monthly input cost without caching and with each option, cheapest first. Output is the same either way. */
export function cacheCosts(m: Pick<Model, "price" | "longContext">, options: CacheOption[], minTokens: number, u: CacheUse): CacheResult[] {
  const shared = pos(u.sharedTokens);
  const fresh = pos(u.newTokens);
  const n = Math.max(1, Math.round(pos(u.requests)));
  const sessions = pos(u.sessionsPerDay) * DAYS_PER_MONTH;
  const lc = m.longContext && shared + fresh > m.longContext.threshold ? m.longContext : undefined;
  const input = lc?.input ?? m.price.input;
  const read = lc?.cacheRead ?? m.price.cacheRead ?? input;
  const month = (perSession: number) => (perSession / 1e6) * sessions;

  const results: CacheResult[] = [{ option: null, writes: 0, reads: 0, perMonth: month(n * (shared + fresh) * input) }];
  if (shared >= minTokens) {
    for (const option of options) {
      const writes = writesPerSession(option, n, u.gapMinutes);
      const reads = n - writes;
      results.push({ option, writes, reads, perMonth: month(writes * shared * input * option.write + reads * shared * read + n * fresh * input) });
    }
  }
  return results.sort((a, b) => a.perMonth - b.perMonth);
}
