"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Field, money } from "@/components/tools/Field";
import { cacheCosts, type CacheOption, type CacheUse } from "@/lib/cache-cost";
import { asModel, type ToolModel } from "@/lib/tool-models";

export interface CacheGroup {
  name: string;
  minTokens: number;
  options: CacheOption[];
  models: ToolModel[];
}

const PRESETS: { label: string; use: CacheUse }[] = [
  { label: "Coding with pauses", use: { sharedTokens: 40_000, newTokens: 1_000, requests: 20, gapMinutes: 10, sessionsPerDay: 5 } },
  { label: "Busy chatbot", use: { sharedTokens: 10_000, newTokens: 300, requests: 500, gapMinutes: 1, sessionsPerDay: 1 } },
  { label: "Job every 45 minutes", use: { sharedTokens: 20_000, newTokens: 1_000, requests: 32, gapMinutes: 45, sessionsPerDay: 1 } },
  { label: "One-off documents", use: { sharedTokens: 8_000, newTokens: 200, requests: 1, gapMinutes: 0, sessionsPerDay: 500 } },
];

export function CacheTool({ groups }: { groups: CacheGroup[] }) {
  const [u, setU] = useState<CacheUse>(PRESETS[0].use);
  const set = (k: keyof CacheUse) => (v: number) => setU((s) => ({ ...s, [k]: v }));

  const rows = useMemo(
    () =>
      groups
        .flatMap((g) => g.models.map((m) => ({ m, g, results: cacheCosts(asModel(m), g.options, g.minTokens, u) })))
        .sort((a, b) => a.results[0].perMonth - b.results[0].perMonth),
    [groups, u],
  );

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[0.8fr_1.2fr]">
      <section aria-labelledby="c-in" className="rounded-2xl border border-rule bg-paper p-5">
        <h2 id="c-in" className="text-[1.125rem] font-[700]">
          1. How you use the prompt
        </h2>
        <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Examples">
          {PRESETS.map((p) => {
            const on = (Object.keys(p.use) as (keyof CacheUse)[]).every((k) => p.use[k] === u[k]);
            return (
              <button
                key={p.label}
                type="button"
                aria-pressed={on}
                onClick={() => setU(p.use)}
                className={`rounded-full border px-3 py-1.5 text-[0.8125rem] font-[650] ${on ? "border-blue bg-blue-soft text-blue" : "border-rule bg-canvas hover:border-blue"}`}
              >
                {p.label}
              </button>
            );
          })}
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
          <Field label="Shared part of the prompt" hint="Instructions, tools, documents: the same every time" suffix="tokens" value={u.sharedTokens} onChange={set("sharedTokens")} max={200_000} step={500} />
          <Field label="New part" hint="Different in every request" suffix="tokens" value={u.newTokens} onChange={set("newTokens")} max={50_000} step={100} />
          <Field label="Requests in a row" hint="Per chat, agent run or burst of work" suffix="requests" value={u.requests} onChange={set("requests")} min={1} max={10_000} />
          <Field label="Time between requests" hint="Include your own pauses" suffix="minutes" value={u.gapMinutes} onChange={set("gapMinutes")} max={1_440} />
          <Field label="How often that happens" suffix="times a day" value={u.sessionsPerDay} onChange={set("sessionsPerDay")} max={100_000} />
        </div>
      </section>

      <section aria-labelledby="c-out" className="rounded-2xl border border-rule bg-paper p-5">
        <h2 id="c-out" className="text-[1.125rem] font-[700]">
          2. Cheapest cache setting per model
        </h2>
        <p className="mt-1 text-[0.875rem] text-slate">Input cost over 30 days. Output costs the same with or without caching. Writes save the prompt to the cache; reads reuse it.</p>
        <p className="sr-only" aria-live="polite">
          {rows[0] && `Lowest input cost: ${rows[0].m.name}, ${rows[0].results[0].option?.label ?? "no caching"}, ${money(rows[0].results[0].perMonth)} a month.`}
        </p>
        <ul className="mt-3 space-y-3">
          {rows.map(({ m, g, results }) => {
            const best = results[0];
            const base = results.find((r) => !r.option)!;
            return (
              <li key={m.id} className="rounded-xl border border-rule p-3">
                <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                  <Link href={m.href} className="inline-flex items-center gap-2 font-[650] hover:text-blue">
                    <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full" style={{ background: m.color }} />
                    {m.name}
                  </Link>
                  <span className={`text-[0.8125rem] font-[650] ${best.option ? "text-mint" : "text-amber"}`}>
                    {best.option
                      ? `Use the ${best.option.label}, save ${Math.round((1 - best.perMonth / base.perMonth) * 100)}%`
                      : u.sharedTokens < g.minTokens
                        ? `Too short to cache (minimum ${g.minTokens.toLocaleString("en-US")} tokens)`
                        : "Leave caching off"}
                  </span>
                </div>
                <dl className="mt-2 grid grid-cols-[repeat(auto-fit,minmax(6.5rem,1fr))] gap-2">
                  {[base, ...g.options.map((o) => results.find((r) => r.option === o)).filter((r) => r !== undefined)].map((r) => (
                    <div key={r.option?.label ?? "none"} className={`rounded-lg px-2.5 py-2 ${r === best ? "bg-blue-soft" : "bg-canvas"}`}>
                      <dt className="text-[0.75rem] text-slate">{r.option?.label ?? "No caching"}</dt>
                      <dd className="font-[700] tabular-nums">{money(r.perMonth)}</dd>
                      {r.option && (
                        <dd className="text-[0.75rem] text-slate">
                          {r.writes.toLocaleString("en-US")} {r.writes === 1 ? "write" : "writes"}, {r.reads.toLocaleString("en-US")} {r.reads === 1 ? "read" : "reads"}
                        </dd>
                      )}
                    </div>
                  ))}
                </dl>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
