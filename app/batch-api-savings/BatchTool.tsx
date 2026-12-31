"use client";

import Link from "next/link";
import { useId, useMemo, useState } from "react";
import { Field, money } from "@/components/tools/Field";
import { batchDiscount, batchSavings, cheapestOnBatch } from "@/lib/batch-savings";
import { perM } from "@/lib/format";
import type { ToolModel } from "@/lib/tool-models";

interface Job {
  inputTokens: number;
  outputTokens: number;
  requestsPerMonth: number;
  batchPct: number;
}

const PRESETS: { label: string; job: Job }[] = [
  { label: "Classify support tickets", job: { inputTokens: 1_500, outputTokens: 50, requestsPerMonth: 200_000, batchPct: 100 } },
  { label: "Summarize documents", job: { inputTokens: 20_000, outputTokens: 800, requestsPerMonth: 10_000, batchPct: 100 } },
  { label: "Nightly evals", job: { inputTokens: 4_000, outputTokens: 1_000, requestsPerMonth: 30_000, batchPct: 100 } },
  { label: "Mixed app traffic", job: { inputTokens: 3_000, outputTokens: 600, requestsPerMonth: 50_000, batchPct: 40 } },
];

const pct = (n: number) => `${Math.round(n * 100)}%`;

export function BatchTool({ models, defaultId }: { models: ToolModel[]; defaultId: string }) {
  const selectId = useId();
  const [id, setId] = useState(defaultId);
  const [job, setJob] = useState<Job>(PRESETS[0].job);
  const set = (k: keyof Job) => (v: number) => setJob((s) => ({ ...s, [k]: v }));

  const m = models.find((x) => x.id === id) ?? models[0];
  const d = batchDiscount(m);
  const r = useMemo(
    () => batchSavings(m, { inputTokens: job.inputTokens, outputTokens: job.outputTokens, requestsPerMonth: job.requestsPerMonth, batchShare: job.batchPct / 100 }),
    [m, job],
  );
  const cheapest = useMemo(
    () => cheapestOnBatch(models, { inputTokens: job.inputTokens, outputTokens: job.outputTokens, requestsPerMonth: job.requestsPerMonth }, 5),
    [models, job.inputTokens, job.outputTokens, job.requestsPerMonth],
  );
  const sameDiscount = d && Math.abs(d.input - d.output) < 0.005;

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[0.85fr_1.15fr]">
      <section aria-labelledby="bt-in" className="min-w-0 rounded-2xl border border-rule bg-paper p-5">
        <h2 id="bt-in" className="text-[1.125rem] font-[700]">
          1. Your job
        </h2>
        <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Examples">
          {PRESETS.map((p) => {
            const active = (Object.keys(p.job) as (keyof Job)[]).every((k) => p.job[k] === job[k]);
            return (
              <button
                key={p.label}
                type="button"
                aria-pressed={active}
                onClick={() => setJob(p.job)}
                className={`rounded-full border px-3 py-1.5 text-[0.8125rem] font-[650] ${active ? "border-blue bg-blue-soft text-blue" : "border-rule bg-canvas hover:border-blue"}`}
              >
                {p.label}
              </button>
            );
          })}
        </div>
        <div className="mt-3">
          <label htmlFor={selectId} className="block text-[0.875rem] font-[650]">
            Model
          </label>
          <select id={selectId} value={m.id} onChange={(e) => setId(e.target.value)} className="mt-1 w-full rounded-xl border border-rule bg-canvas px-3 py-2 font-[550]">
            {models.map((x) => (
              <option key={x.id} value={x.id}>
                {x.name} ({x.providerName})
              </option>
            ))}
          </select>
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <Field label="Input per request" hint="Prompt, instructions and documents" suffix="tokens" value={job.inputTokens} onChange={set("inputTokens")} max={10_000_000} step={100} />
          <Field label="Output per request" hint="Reply plus any thinking tokens" suffix="tokens" value={job.outputTokens} onChange={set("outputTokens")} max={1_000_000} step={50} />
          <Field label="Requests" suffix="a month" value={job.requestsPerMonth} onChange={set("requestsPerMonth")} max={1_000_000_000} step={1_000} />
          <Field label="Can wait for results" hint="Share that doesn't need an answer right away" suffix="%" value={job.batchPct} onChange={set("batchPct")} max={100} step={5} />
        </div>
        <p className="mt-3 text-[0.75rem] text-slate">
          {m.name}: {perM(m.price.input)} in · {perM(m.price.output)} out standard, {perM(m.price.batchInput ?? 0)} in · {perM(m.price.batchOutput ?? 0)} out on batch, per 1M tokens.{" "}
          <Link href={m.href} className="underline underline-offset-2">
            All {m.name} prices
          </Link>
        </p>
      </section>

      <section aria-labelledby="bt-out" className="min-w-0 rounded-2xl border border-rule bg-paper p-5">
        <h2 id="bt-out" className="text-[1.125rem] font-[700]">
          2. What batch saves
        </h2>
        <div aria-live="polite">
          {r.batchApplied ? (
            <div className="mt-3 rounded-xl bg-navy p-4 text-white">
              <p className="text-[1.125rem] font-[700]">
                Batch saves <span className="text-gold">{money(r.saved)} a month</span> on {m.name}, {money(r.savedPerYear)} a year.
              </p>
              <p className="mt-1 text-[0.9375rem] text-white/85">
                {money(r.withBatch)} a month instead of {money(r.standard)}, {pct(r.savedShare)} less. {m.providerName}&rsquo;s batch price is{" "}
                {d && sameDiscount ? `${pct(d.input)} off` : d ? `${pct(d.input)} off input and ${pct(d.output)} off output` : "not listed"} for this model.
              </p>
            </div>
          ) : (
            <p className="mt-3 rounded-xl bg-gold-soft p-3 text-[0.9375rem]">
              {r.longContext
                ? `This prompt is above ${m.name}'s long-context limit, where the site has no batch price, so it is shown at the standard long-context rate: ${money(r.standard)} a month.`
                : `The site has no batch price for ${m.name}.`}
            </p>
          )}

          <dl className="mt-4 grid grid-cols-2 gap-3 text-[0.9375rem]">
            <div className="rounded-xl border border-rule p-3">
              <dt className="text-[0.8125rem] text-slate">All standard, per month</dt>
              <dd className="text-[1.375rem] font-[800] tabular-nums">{money(r.standard)}</dd>
            </div>
            <div className="rounded-xl border border-rule p-3">
              <dt className="text-[0.8125rem] text-slate">With {job.batchPct}% on batch, per month</dt>
              <dd className="text-[1.375rem] font-[800] tabular-nums">{money(r.withBatch)}</dd>
            </div>
          </dl>
        </div>

        <h3 className="mt-5 font-[700]">Cheapest models for this job on batch</h3>
        <p className="mt-1 text-[0.8125rem] text-slate">All requests through the batch API, at the sizes above. Check quality before you switch.</p>
        <ol className="mt-2 divide-y divide-rule rounded-xl border border-rule" aria-live="polite">
          {cheapest.map((x, i) => (
            <li key={x.model.id} className="flex items-baseline justify-between gap-3 px-3 py-2 text-[0.9375rem]">
              <span className="min-w-0">
                <span className="text-slate">{i + 1}. </span>
                <Link href={x.model.href} className="font-[600] hover:text-blue">
                  {x.model.name}
                </Link>{" "}
                <span className="text-[0.8125rem] text-slate">{x.model.providerName}</span>
              </span>
              <span className="shrink-0 font-[700] tabular-nums">{money(x.perMonth)}/mo</span>
            </li>
          ))}
        </ol>
        <p className="mt-3 text-[0.8125rem] text-slate">Not included: prompt caching discounts, which some providers let you stack with batch, and long-context batch rates. Prices update daily.</p>
      </section>
    </div>
  );
}
