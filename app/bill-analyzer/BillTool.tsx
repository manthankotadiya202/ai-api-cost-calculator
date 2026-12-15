"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { money } from "@/components/tools/Field";
import type { ToolModel } from "@/lib/tool-models";
import { aggregate, billFor, detectColumns, matchModel, parseCsv, SAMPLE_CSV, type Columns } from "@/lib/usage-import";

interface Row {
  key: number;
  raw: string;
  modelId: string;
  /** Millions of tokens. */
  fresh: number;
  cached: number;
  cacheWrite: number;
  output: number;
}

const M = 1e6;
const mt = (n: number) => (n >= 100 ? Math.round(n).toLocaleString("en-US") : +n.toFixed(2));
let seq = 0;

export function BillTool({ models }: { models: ToolModel[] }) {
  const [rows, setRows] = useState<Row[]>([]);
  const [file, setFile] = useState<{ name: string; head: string[]; body: string[][]; cols: Columns } | null>(null);
  const [error, setError] = useState("");
  const [sameFeatures, setSameFeatures] = useState(true);
  const [dragging, setDragging] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const byId = useMemo(() => new Map(models.map((m) => [m.id, m])), [models]);

  const load = (name: string, text: string, cols?: Columns) => {
    const all = parseCsv(text);
    if (all.length < 2) {
      setError("That file has no data rows. Export the usage table as CSV and try again.");
      return;
    }
    const [head, ...body] = all;
    const c = cols ?? detectColumns(head);
    setFile({ name, head, body, cols: c });
    const usage = aggregate(body, c);
    if (usage.length === 0) {
      setError("We couldn't find token columns in that file. Pick them below.");
      setRows([]);
      return;
    }
    setError("");
    setRows(
      usage.map((u) => ({
        key: seq++,
        raw: u.raw,
        modelId: matchModel(u.raw, models)?.id ?? "",
        fresh: u.fresh / M,
        cached: u.cached / M,
        cacheWrite: u.cacheWrite / M,
        output: u.output / M,
      })),
    );
  };

  const readFile = async (f: File | undefined) => {
    if (!f) return;
    if (f.size > 20 * M) {
      setError("That file is over 20 MB. Export a shorter period, or group by model only.");
      return;
    }
    load(f.name, await f.text());
  };

  const setCol = (field: keyof Columns, i: number) => {
    if (!file) return;
    const cols = { ...file.cols, [field]: field === "cacheWrite" ? (i >= 0 ? [i] : []) : i } as Columns;
    load(file.name, [file.head, ...file.body].map((r) => r.map((c) => (/[",\n]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c)).join(",")).join("\n"), cols);
  };

  const update = (key: number, patch: Partial<Row>) => setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));

  const priced = rows.filter((r) => byId.has(r.modelId));
  const tokens = (r: Row) => ({ fresh: r.fresh * M, cached: r.cached * M, cacheWrite: r.cacheWrite * M, output: r.output * M });
  const current = priced.reduce((s, r) => s + billFor(byId.get(r.modelId)!, tokens(r)), 0);
  const total = priced.reduce(
    (t, r) => ({ fresh: t.fresh + r.fresh * M, cached: t.cached + r.cached * M, cacheWrite: t.cacheWrite + r.cacheWrite * M, output: t.output + r.output * M }),
    { fresh: 0, cached: 0, cacheWrite: 0, output: 0 },
  );
  const usesVision = priced.some((r) => byId.get(r.modelId)!.features.vision);
  const usesTools = priced.some((r) => byId.get(r.modelId)!.features.functionCalling);

  const alternatives = useMemo(() => {
    if (priced.length === 0) return [];
    return models
      .filter((m) => !sameFeatures || ((!usesVision || m.features.vision) && (!usesTools || m.features.functionCalling)))
      .map((m) => ({ m, cost: billFor(m, total) }))
      .sort((a, b) => a.cost - b.cost);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [models, sameFeatures, usesVision, usesTools, JSON.stringify(total), priced.length]);

  const popularAlts = alternatives.filter((a) => a.m.popular);
  // Headline against a well-known model, so the suggestion is a realistic switch, not the tiniest model there is.
  const cheapest = popularAlts[0] ?? alternatives[0];

  return (
    <div className="space-y-6">
      <section aria-labelledby="bill-in" className="rounded-2xl border border-rule bg-paper p-5">
        <h2 id="bill-in" className="text-[1.125rem] font-[700]">
          1. Add your usage
        </h2>
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            void readFile(e.dataTransfer.files?.[0]);
          }}
          className={`mt-3 rounded-xl border-2 border-dashed p-6 text-center ${dragging ? "border-blue bg-blue-soft" : "border-rule bg-canvas"}`}
        >
          <p className="font-[650]">Drop your usage CSV here</p>
          <p className="mt-1 text-[0.875rem] text-slate">From the OpenAI or Claude Console usage page (Export → CSV), grouped by model. It&rsquo;s read in your browser and never uploaded.</p>
          <div className="mt-3 flex flex-wrap justify-center gap-3">
            <button type="button" onClick={() => input.current?.click()} className="rounded-full bg-ink px-5 py-2 font-[650] text-white hover:bg-navy">
              Choose a file
            </button>
            <button type="button" onClick={() => load("sample.csv", SAMPLE_CSV)} className="rounded-full border border-rule bg-paper px-5 py-2 font-[650] hover:border-slate">
              Try sample data
            </button>
            <button
              type="button"
              onClick={() => setRows((rs) => [...rs, { key: seq++, raw: "", modelId: models.find((m) => m.popular)?.id ?? models[0].id, fresh: 10, cached: 0, cacheWrite: 0, output: 2 }])}
              className="rounded-full border border-rule bg-paper px-5 py-2 font-[650] hover:border-slate"
            >
              Enter by hand
            </button>
          </div>
          <input ref={input} type="file" accept=".csv,text/csv" className="sr-only" aria-label="Usage CSV file" onChange={(e) => void readFile(e.target.files?.[0])} />
        </div>
        {error && (
          <p role="alert" className="mt-3 rounded-xl border border-amber/40 bg-canvas p-3 text-[0.9375rem]">
            {error}
          </p>
        )}

        {file && (
          <details className="mt-3" open={Boolean(error)}>
            <summary className="cursor-pointer text-[0.875rem] font-[600] text-blue">
              Columns read from {file.name} (change if a number looks wrong)
            </summary>
            <div className="mt-2 grid gap-2 sm:grid-cols-3">
              {(
                [
                  ["model", "Model"],
                  ["input", "Input tokens (total)"],
                  ["uncached", "Uncached input"],
                  ["cached", "Cached input (cache reads)"],
                  ["cacheWrite", "Cache writes"],
                  ["output", "Output tokens"],
                ] as [keyof Columns, string][]
              ).map(([k, label]) => {
                const v = k === "cacheWrite" ? (file.cols.cacheWrite[0] ?? -1) : (file.cols[k] as number);
                return (
                  <label key={k} className="text-[0.8125rem]">
                    <span className="font-[600]">{label}</span>
                    <select value={v} onChange={(e) => setCol(k, Number(e.target.value))} className="mt-0.5 block w-full rounded-lg border border-rule bg-canvas px-2 py-1.5">
                      <option value={-1}>(none)</option>
                      {file.head.map((h, i) => (
                        <option key={i} value={i}>
                          {h}
                        </option>
                      ))}
                    </select>
                  </label>
                );
              })}
            </div>
          </details>
        )}

        {rows.length > 0 && (
          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[720px] text-[0.9375rem]">
              <thead className="text-left text-[0.8125rem] text-slate">
                <tr>
                  <th className="py-2 pr-2 font-[600]">Model</th>
                  <th className="py-2 pr-2 text-right font-[600]">Input (M)</th>
                  <th className="py-2 pr-2 text-right font-[600]">Cached (M)</th>
                  <th className="py-2 pr-2 text-right font-[600]">Output (M)</th>
                  <th className="py-2 pr-2 text-right font-[600]">At list prices</th>
                  <th className="py-2" />
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  const m = byId.get(r.modelId);
                  const num = (field: "fresh" | "cached" | "output") => (
                    <input
                      type="number"
                      min={0}
                      step={0.1}
                      value={mt(r[field])}
                      aria-label={`${field} tokens in millions`}
                      onChange={(e) => update(r.key, { [field]: Math.max(0, Number(e.target.value) || 0) })}
                      className="w-24 rounded-lg border border-rule bg-canvas px-2 py-1 text-right tabular-nums"
                    />
                  );
                  return (
                    <tr key={r.key} className="border-t border-rule">
                      <td className="py-2 pr-2">
                        {r.raw && <span className="block text-[0.75rem] text-slate">{r.raw}</span>}
                        <select
                          value={r.modelId}
                          onChange={(e) => update(r.key, { modelId: e.target.value })}
                          aria-label="Model"
                          className={`max-w-[15rem] rounded-lg border bg-canvas px-2 py-1 ${m ? "border-rule" : "border-amber"}`}
                        >
                          <option value="">Not matched: pick a model</option>
                          {models.map((x) => (
                            <option key={x.id} value={x.id}>
                              {x.providerName} · {x.name}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-2 pr-2 text-right">{num("fresh")}</td>
                      <td className="py-2 pr-2 text-right">{num("cached")}</td>
                      <td className="py-2 pr-2 text-right">{num("output")}</td>
                      <td className="py-2 pr-2 text-right font-[650] tabular-nums">{m ? money(billFor(m, tokens(r))) : "–"}</td>
                      <td className="py-2 text-right">
                        <button type="button" onClick={() => setRows((rs) => rs.filter((x) => x.key !== r.key))} aria-label="Remove row" className="px-2 text-slate hover:text-ink">
                          ✕
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <p className="mt-2 text-[0.8125rem] text-slate">
              Input here means uncached input. Cache writes ({mt(rows.reduce((s, r) => s + r.cacheWrite, 0))}M tokens) are included in the totals.
            </p>
          </div>
        )}
      </section>

      {priced.length > 0 && cheapest && (
        <section aria-labelledby="bill-out" className="rounded-2xl border border-rule bg-paper p-5" aria-live="polite">
          <h2 id="bill-out" className="text-[1.125rem] font-[700]">
            2. What you could save
          </h2>
          <div className="mt-3 grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-rule bg-canvas p-4">
              <p className="text-[0.8125rem] font-[600] text-slate">This usage at list prices</p>
              <p className="text-[1.75rem] font-[800] tabular-nums">{money(current)}</p>
            </div>
            <div className="rounded-xl border border-mint/40 bg-mint-soft p-4">
              <p className="text-[0.8125rem] font-[600] text-slate">All of it on {cheapest.m.name}, the cheapest popular option</p>
              <p className="text-[1.75rem] font-[800] tabular-nums">{money(cheapest.cost)}</p>
            </div>
            <div className="rounded-xl border border-rule bg-canvas p-4">
              <p className="text-[0.8125rem] font-[600] text-slate">Possible saving</p>
              <p className="text-[1.75rem] font-[800] tabular-nums">
                {current > cheapest.cost ? `${money(current - cheapest.cost)} (${Math.round((1 - cheapest.cost / current) * 100)}%)` : "Already cheapest"}
              </p>
            </div>
          </div>
          <label className="mt-4 flex items-center gap-2 text-[0.875rem] font-[600]">
            <input type="checkbox" checked={sameFeatures} onChange={(e) => setSameFeatures(e.target.checked)} className="size-4 accent-blue" />
            Only models with the same features as yours{usesVision || usesTools ? ` (${[usesVision && "images", usesTools && "tool calling"].filter(Boolean).join(", ")})` : ""}
          </label>
          <div className="mt-4 grid gap-6 lg:grid-cols-2">
            {[
              { title: "Cheapest overall", list: alternatives.slice(0, 8) },
              { title: "Popular models", list: popularAlts.slice(0, 8) },
            ].map((g) => (
              <div key={g.title}>
                <h3 className="font-[700]">{g.title}</h3>
                <table className="mt-2 w-full text-[0.9375rem]">
                  <tbody>
                    {g.list.map((a) => {
                      const diff = current - a.cost;
                      return (
                        <tr key={a.m.id} className="border-t border-rule">
                          <td className="py-2 pr-2">
                            <Link href={a.m.href} className="font-[600] hover:underline">
                              {a.m.name}
                            </Link>
                            <span className="block text-[0.75rem] text-slate">{a.m.providerName}</span>
                          </td>
                          <td className="py-2 pr-2 text-right tabular-nums">{money(a.cost)}</td>
                          <td className={`py-2 text-right text-[0.875rem] font-[650] tabular-nums ${diff > 0 ? "text-mint" : "text-slate"}`}>
                            {Math.abs(diff) < 0.005 ? "same" : diff > 0 ? `save ${money(diff)}` : `+${money(-diff)}`}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ))}
          </div>
          <p className="mt-4 text-[0.8125rem] text-slate">
            Uses public list prices at standard rates. Your invoice can differ because of discounts, credits, Scale Tier or Priority plans, long-prompt tiers, audio and
            image tokens, and taxes. A cheaper model is only a saving if it does your job well, so test it on real examples first.
          </p>
        </section>
      )}
    </div>
  );
}
