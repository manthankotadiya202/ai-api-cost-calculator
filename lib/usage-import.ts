/**
 * Reads a usage export (CSV) from OpenAI, Anthropic or similar, entirely in the browser.
 * Column names differ between providers and change over time, so columns are found by name
 * patterns, and the page lets people pick them by hand when detection fails.
 */
import type { ToolModel } from "./tool-models";

/** RFC 4180-style CSV parser: quotes, escaped quotes, commas and newlines inside quotes. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  const src = text.replace(/^﻿/, "");
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"') {
        if (src[i + 1] === '"') {
          cell += '"';
          i++;
        } else quoted = false;
      } else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") {
      row.push(cell);
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && src[i + 1] === "\n") i++;
      row.push(cell);
      if (row.some((c) => c.trim() !== "")) rows.push(row);
      row = [];
      cell = "";
    } else cell += ch;
  }
  row.push(cell);
  if (row.some((c) => c.trim() !== "")) rows.push(row);
  return rows;
}

export type Field = "model" | "input" | "uncached" | "cached" | "cacheWrite" | "output";

export interface Columns {
  model: number;
  /** Total input; on OpenAI this includes cached and cache-write tokens. */
  input: number;
  /** Input that was not read from or written to the cache (Anthropic style). */
  uncached: number;
  cached: number;
  /** Cache-write columns, summed (Anthropic splits 5-minute and 1-hour writes). */
  cacheWrite: number[];
  output: number;
}

const norm = (h: string) =>
  h
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "");

const skip = (h: string) => /audio|image|video|cost|usd|price|request|search|per_/.test(h);

function first(headers: string[], tests: ((h: string) => boolean)[]): number {
  for (const t of tests) {
    const i = headers.findIndex((h) => !skip(h) && t(h));
    if (i >= 0) return i;
  }
  return -1;
}

export function detectColumns(raw: string[]): Columns {
  const h = raw.map(norm);
  const model = h.findIndex((x) => ["model", "model_name", "model_id", "model_version", "snapshot_id", "snapshot"].includes(x));
  const modelLoose = model >= 0 ? model : h.findIndex((x) => x.includes("model") && !x.includes("request"));

  const uncached = first(h, [(x) => x.includes("uncached") && x.includes("input")]);
  const cached = first(h, [
    (x) => ["input_cached_tokens", "cache_read_input_tokens", "cached_input_tokens", "cached_tokens", "cache_read_tokens", "cache_read"].includes(x),
    (x) => (x.includes("cache_read") || (x.includes("cached") && !x.includes("uncached"))) && !x.includes("text"),
  ]);
  const writeTotal = first(h, [(x) => ["cache_creation_input_tokens", "input_cache_write_tokens", "cache_write_tokens", "cache_creation_tokens"].includes(x)]);
  const writeParts = h
    .map((x, i) => ({ x, i }))
    .filter(({ x }) => !skip(x) && (x.includes("cache_creation") || x.includes("cache_write")) && /(5m|1h|30m|12h|ephemeral)/.test(x))
    .map(({ i }) => i);
  const input = first(h, [
    (x) => ["input_tokens", "prompt_tokens", "n_context_tokens_total", "context_tokens", "total_input_tokens", "input"].includes(x),
    (x) => (x.includes("input") || x.includes("prompt")) && !x.includes("cache") && !x.includes("uncached"),
  ]);
  const output = first(h, [
    (x) => ["output_tokens", "completion_tokens", "n_generated_tokens_total", "generated_tokens", "total_output_tokens", "output"].includes(x),
    (x) => x.includes("output") || x.includes("completion") || x.includes("generated"),
  ]);
  return { model: modelLoose, input, uncached, cached, cacheWrite: writeTotal >= 0 ? [writeTotal] : writeParts, output };
}

export interface Usage {
  /** Model name as it appears in the file. */
  raw: string;
  fresh: number;
  cached: number;
  cacheWrite: number;
  output: number;
}

const num = (s: string | undefined) => {
  const v = Number(String(s ?? "").replace(/[,\s$]/g, ""));
  return Number.isFinite(v) && v > 0 ? v : 0;
};

/** Sum token counts per model. */
export function aggregate(rows: string[][], c: Columns): Usage[] {
  const by = new Map<string, Usage>();
  for (const r of rows) {
    const raw = (c.model >= 0 ? r[c.model] : "")?.trim() || "(no model name)";
    const cached = c.cached >= 0 ? num(r[c.cached]) : 0;
    const cacheWrite = c.cacheWrite.reduce((s, i) => s + num(r[i]), 0);
    const output = c.output >= 0 ? num(r[c.output]) : 0;
    const fresh =
      c.uncached >= 0 ? num(r[c.uncached]) : c.input >= 0 ? Math.max(0, num(r[c.input]) - cached - cacheWrite) : 0;
    const u = by.get(raw) ?? { raw, fresh: 0, cached: 0, cacheWrite: 0, output: 0 };
    u.fresh += fresh;
    u.cached += cached;
    u.cacheWrite += cacheWrite;
    u.output += output;
    by.set(raw, u);
  }
  return [...by.values()].filter((u) => u.fresh + u.cached + u.cacheWrite + u.output > 0).sort((a, b) => b.fresh + b.output - (a.fresh + a.output));
}

const simple = (s: string) =>
  s
    .toLowerCase()
    .replace(/^.*\//, "") // provider prefix: "openai/gpt-6.2-sol"
    .replace(/@.*$/, "") // "claude-sonnet-5-5@20261001"
    .replace(/-(20\d{2}-?\d{2}-?\d{2}|latest|preview)$/, "") // dated snapshots
    .replace(/[\s_.]+/g, "-");

/** Find our model for a name from a usage file: exact id first, then the longest matching prefix. */
export function matchModel(raw: string, models: ToolModel[]): ToolModel | undefined {
  const s = simple(raw);
  if (!s) return undefined;
  const exact = models.find((m) => simple(m.model) === s || simple(m.name) === s);
  if (exact) return exact;
  let best: ToolModel | undefined;
  let bestLen = 0;
  for (const m of models) {
    const k = simple(m.model);
    if (k.length > bestLen && (s.startsWith(k + "-") || s === k)) {
      best = m;
      bestLen = k.length;
    }
  }
  return best;
}

/** Cost of a usage total at a model's list prices (standard rates; long-context tiers not applied). */
export function billFor(m: Pick<ToolModel, "price">, u: Omit<Usage, "raw">): number {
  const p = m.price;
  return (u.fresh * p.input + u.cached * (p.cacheRead ?? p.input) + u.cacheWrite * (p.cacheWrite ?? p.input) + u.output * p.output) / 1e6;
}

export const SAMPLE_CSV = `model,input_tokens,input_cached_tokens,output_tokens,num_model_requests
gpt-6.2-sol-2026-10-01,182400000,96000000,21300000,61200
gpt-5.4-mini,64800000,12000000,9100000,40500
gpt-6.2-sol-2026-10-01,9800000,4100000,1300000,3900
`;
