"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Field, Toggle, money } from "@/components/tools/Field";
import { costFor, DAYS_PER_MONTH } from "@/lib/cost";
import { SCENARIOS, wordsToTokens } from "@/lib/scenarios";

export interface BudgetModel {
  id: string;
  name: string;
  providerName: string;
  color: string;
  href: string;
  popular: boolean;
  price: import("@/lib/types").Model["price"];
  longContext?: import("@/lib/types").Model["longContext"];
}

const JOBS = [
  ...SCENARIOS.filter((s) => !s.oneOff).map((s) => ({ id: s.id, label: `${s.emoji} ${s.title}`, unit: s.title.toLowerCase().includes("email") ? "emails" : "requests", inWords: s.inWords, outWords: s.outWords, cached: s.cachedPct, batch: Boolean(s.batch) })),
  { id: "custom", label: "✏️ My own sizes", unit: "requests", inWords: 750, outWords: 300, cached: 0, batch: false },
];

const fmt = (n: number) => (n >= 1e6 ? `${(n / 1e6).toFixed(n >= 1e7 ? 0 : 1)}M` : n >= 1e4 ? `${Math.round(n / 1e3)}k` : Math.floor(n).toLocaleString("en-US"));

export function BudgetTool({ models }: { models: BudgetModel[] }) {
  const [budget, setBudget] = useState(50);
  const [job, setJob] = useState(JOBS[0].id);
  const [inWords, setInWords] = useState(750);
  const [outWords, setOutWords] = useState(300);
  const [all, setAll] = useState(false);
  const j = JOBS.find((x) => x.id === job)!;
  const custom = job === "custom";

  const rows = useMemo(() => {
    const w = {
      inputTokens: wordsToTokens(custom ? inWords : j.inWords),
      outputTokens: wordsToTokens(custom ? outWords : j.outWords),
      cachedShare: (custom ? 0 : j.cached) / 100,
      batch: custom ? false : j.batch,
      requestsPerDay: 1,
    };
    return models
      .filter((m) => all || m.popular)
      .map((m) => {
        const per = costFor(m as unknown as import("@/lib/types").Model, w).perRequest;
        const month = per > 0 ? budget / per : Infinity;
        return { m, per, month, day: month / DAYS_PER_MONTH };
      })
      .sort((a, b) => b.month - a.month);
  }, [models, all, budget, j, custom, inWords, outWords]);

  const best = rows[0];
  return (
    <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
      <section aria-labelledby="b-in" className="rounded-2xl border border-rule bg-paper p-5">
        <h2 id="b-in" className="text-[1.125rem] font-[700]">
          1. Your budget and job
        </h2>
        <div className="mt-3">
          <Field label="Monthly budget" prefix="$" suffix="USD a month" value={budget} onChange={setBudget} step={10} />
        </div>
        <label className="mt-3 block text-[0.875rem] font-[650]">
          What will the AI do?
          <select value={job} onChange={(e) => setJob(e.target.value)} className="mt-1 w-full rounded-xl border border-rule bg-canvas px-3 py-2 font-[550]">
            {JOBS.map((x) => (
              <option key={x.id} value={x.id}>
                {x.label}
              </option>
            ))}
          </select>
        </label>
        {custom ? (
          <div className="mt-3 grid grid-cols-2 gap-3">
            <Field label="Words in" hint="Per request" value={inWords} onChange={setInWords} step={50} />
            <Field label="Words out" hint="Per request" value={outWords} onChange={setOutWords} step={50} />
          </div>
        ) : (
          <p className="mt-2 text-[0.8125rem] text-slate">
            About {j.inWords.toLocaleString("en-US")} words in and {j.outWords.toLocaleString("en-US")} words out per request
            {j.cached ? `, ${j.cached}% of it cached` : ""}
            {j.batch ? ", using batch prices" : ""}.
          </p>
        )}
        <div className="mt-3">
          <Toggle label="Show all models" hint={`Off: the ${models.filter((m) => m.popular).length} most popular models only`} checked={all} onChange={setAll} />
        </div>
      </section>

      <section aria-labelledby="b-out" className="rounded-2xl border border-rule bg-paper p-5" aria-live="polite">
        <h2 id="b-out" className="text-[1.125rem] font-[700]">
          2. What {money(budget)} a month gets you
        </h2>
        {best && Number.isFinite(best.month) && (
          <p className="mt-2 rounded-xl bg-navy p-4 text-white">
            <span className="text-[0.875rem] text-white/70">Most for your money</span>
            <br />
            <strong className="text-[1.5rem] font-[800]">{best.m.name}</strong>
            <span className="text-white/75">
              {" "}
              about <strong className="text-gold">{fmt(best.day)}</strong> {j.unit} a day
            </span>
          </p>
        )}
        <div className="mt-3 max-h-[560px] overflow-auto rounded-xl border border-rule">
          <table className="w-full text-left text-[0.9375rem]">
            <thead className="sticky top-0 bg-canvas text-[0.8125rem] text-slate">
              <tr>
                <th scope="col" className="px-3 py-2 font-[600]">Model</th>
                <th scope="col" className="px-3 py-2 text-right font-[600]">Per day</th>
                <th scope="col" className="px-3 py-2 text-right font-[600]">Per month</th>
                <th scope="col" className="px-3 py-2 text-right font-[600]">Each</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rule">
              {rows.map(({ m, per, month, day }) => (
                <tr key={m.id}>
                  <th scope="row" className="px-3 py-2 font-[550]">
                    <Link href={m.href} className="inline-flex items-center gap-2 hover:text-blue">
                      <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full" style={{ background: m.color }} />
                      {m.name}
                    </Link>
                    <span className="block text-[0.75rem] font-[450] text-slate">{m.providerName}</span>
                  </th>
                  <td className="px-3 py-2 text-right font-[700] tabular-nums">{Number.isFinite(day) ? fmt(day) : "∞"}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{Number.isFinite(month) ? fmt(month) : "∞"}</td>
                  <td className="px-3 py-2 text-right tabular-nums text-slate">{money(per)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
