"use client";

import Link from "next/link";
import { useId, useMemo, useState } from "react";
import { Field, money } from "@/components/tools/Field";
import { perM } from "@/lib/format";
import type { ToolModel } from "@/lib/tool-models";
import { unitEconomics, type UnitInput } from "@/lib/unit-economics";

export type UserModel = Pick<ToolModel, "id" | "name" | "providerName" | "href" | "popular" | "price" | "longContext">;

interface Plan {
  price: number;
  requests: number;
  inputTokens: number;
  outputTokens: number;
  cachedPct: number;
  heavyPct: number;
  heavyX: number;
  targetPct: number;
  users: number;
}

/** Example plans to start from. They are starting points, not measured averages: enter your own numbers. */
const PRESETS: { label: string; plan: Plan }[] = [
  { label: "Writing app", plan: { price: 20, requests: 300, inputTokens: 1_500, outputTokens: 800, cachedPct: 0, heavyPct: 10, heavyX: 5, targetPct: 80, users: 500 } },
  { label: "Support chatbot", plan: { price: 49, requests: 2_000, inputTokens: 3_000, outputTokens: 300, cachedPct: 50, heavyPct: 10, heavyX: 4, targetPct: 80, users: 100 } },
  { label: "Coding assistant", plan: { price: 20, requests: 600, inputTokens: 30_000, outputTokens: 1_500, cachedPct: 70, heavyPct: 10, heavyX: 8, targetPct: 70, users: 300 } },
];

const pct = (n: number | null) => (n === null ? "—" : `${Math.round(n * 100)}%`);
const count = (n: number) => (n === Infinity ? "no limit" : Math.floor(n).toLocaleString("en-US"));

export function CostPerUserTool({ models, defaultId }: { models: UserModel[]; defaultId: string }) {
  const sel = useId();
  const [id, setId] = useState(defaultId);
  const [plan, setPlan] = useState<Plan>(PRESETS[0].plan);
  const set = (k: keyof Plan) => (v: number) => setPlan((s) => ({ ...s, [k]: v }));

  const m = models.find((x) => x.id === id) ?? models[0];
  const input: UnitInput = useMemo(
    () => ({
      pricePerUser: plan.price,
      requestsPerUser: plan.requests,
      inputTokens: plan.inputTokens,
      outputTokens: plan.outputTokens,
      cachedShare: plan.cachedPct / 100,
      heavyShare: plan.heavyPct / 100,
      heavyMultiplier: plan.heavyX,
      targetMargin: plan.targetPct / 100,
      users: plan.users,
    }),
    [plan],
  );
  const r = useMemo(() => unitEconomics(m, input), [m, input]);
  const target = Math.min(0.99, plan.targetPct / 100);

  const popular = useMemo(
    () =>
      models
        .filter((x) => x.popular)
        .map((x) => ({ m: x, r: unitEconomics(x, input) }))
        .sort((a, b) => a.r.avgCost - b.r.avgCost),
    [models, input],
  );

  const free = plan.price <= 0;
  const ok = !free && r.margin !== null && r.margin >= target;
  const heavyLoses = !free && r.heavyMargin !== null && r.heavyMargin < 0;
  const verdict = free
    ? `On a free plan, each user costs you ${money(r.avgCost)} a month on average.`
    : r.margin !== null && r.margin < 0
      ? `You lose money: the average user costs ${money(r.avgCost)} in AI but pays ${money(plan.price)}.`
      : ok
        ? `You keep ${pct(r.margin)} of each user's ${money(plan.price)} after AI costs. That meets your ${pct(target)} target.`
        : `You keep ${pct(r.margin)} of each user's ${money(plan.price)} after AI costs, below your ${pct(target)} target.`;

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[0.9fr_1.1fr]">
      <section aria-labelledby="cpu-in" className="min-w-0 rounded-2xl border border-rule bg-paper p-5">
        <h2 id="cpu-in" className="text-[1.125rem] font-[700]">
          1. Your plan and usage
        </h2>
        <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Examples">
          {PRESETS.map((p) => {
            const on = (Object.keys(p.plan) as (keyof Plan)[]).every((k) => p.plan[k] === plan[k]);
            return (
              <button
                key={p.label}
                type="button"
                aria-pressed={on}
                onClick={() => setPlan(p.plan)}
                className={`rounded-full border px-3 py-1.5 text-[0.8125rem] font-[650] ${on ? "border-blue bg-blue-soft text-blue" : "border-rule bg-canvas hover:border-blue"}`}
              >
                {p.label}
              </button>
            );
          })}
        </div>
        <div className="mt-3">
          <label htmlFor={sel} className="block text-[0.875rem] font-[650]">
            AI model
          </label>
          <select id={sel} value={m.id} onChange={(e) => setId(e.target.value)} className="mt-1 w-full rounded-xl border border-rule bg-canvas px-3 py-2 font-[550]">
            <optgroup label="Popular">
              {models
                .filter((x) => x.popular)
                .map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.name} ({x.providerName})
                  </option>
                ))}
            </optgroup>
            <optgroup label="All models">
              {models
                .filter((x) => !x.popular)
                .map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.name} ({x.providerName})
                  </option>
                ))}
            </optgroup>
          </select>
          <p className="mt-1 text-[0.75rem] text-slate">
            <Link href={m.href} className="underline underline-offset-2">
              {m.name}
            </Link>
            : {perM(m.price.input)} in · {perM(m.price.output)} out per 1M tokens{m.price.cacheRead !== undefined ? ` · ${perM(m.price.cacheRead)} cached` : ""}
          </p>
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <Field label="You charge" hint="Per user, a month" prefix="$" value={plan.price} onChange={set("price")} max={100_000} step={1} />
          <Field label="AI requests" hint="Typical user, a month" value={plan.requests} onChange={set("requests")} max={10_000_000} step={50} />
          <Field label="Input per request" hint="Prompt, history, documents" suffix="tokens" value={plan.inputTokens} onChange={set("inputTokens")} max={2_000_000} step={100} />
          <Field label="Output per request" hint="Reply plus thinking" suffix="tokens" value={plan.outputTokens} onChange={set("outputTokens")} max={200_000} step={50} />
          <Field label="Cached input" hint="Share read from the cache" suffix="%" value={plan.cachedPct} onChange={set("cachedPct")} max={100} step={5} />
          <Field label="Target margin" hint="Kept after AI cost" suffix="%" value={plan.targetPct} onChange={set("targetPct")} max={99} step={5} />
          <Field label="Heavy users" hint="Share of your users" suffix="%" value={plan.heavyPct} onChange={set("heavyPct")} max={100} step={1} />
          <Field label="Heavy users use" hint="Times a typical user" suffix="×" value={plan.heavyX} onChange={set("heavyX")} min={1} max={1_000} step={1} />
          <Field label="Paying users" hint="For monthly totals" value={plan.users} onChange={set("users")} max={100_000_000} step={10} />
        </div>
        <p className="mt-3 text-[0.75rem] text-slate">Standard prices, no batch discount. Prices update daily.</p>
      </section>

      <section aria-labelledby="cpu-out" className="min-w-0 rounded-2xl border border-rule bg-paper p-5">
        <h2 id="cpu-out" className="text-[1.125rem] font-[700]">
          2. What each user costs you
        </h2>
        <div aria-live="polite">
          <div className={`mt-3 rounded-xl p-4 ${ok ? "bg-mint-soft" : "bg-navy text-white"}`}>
            <p className="text-[1.125rem] font-[700]">{verdict}</p>
            {heavyLoses && (
              <p className={`mt-1 text-[0.9375rem] ${ok ? "text-slate" : "text-white/85"}`}>
                Heavy users cost <strong className={ok ? "text-ink" : "text-gold"}>{money(r.heavyCost)}</strong> each, more than they pay.
              </p>
            )}
          </div>
          <dl className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              { k: "Per request", v: money(r.perRequest) },
              { k: "Typical user", v: money(r.typicalCost) },
              { k: "Heavy user", v: money(r.heavyCost) },
              { k: "Average user", v: money(r.avgCost) },
            ].map((x) => (
              <div key={x.k} className="min-w-0 rounded-xl bg-canvas p-3">
                <dt className="text-[0.75rem] text-slate">{x.k}</dt>
                <dd className="text-[1.0625rem] font-[750] tabular-nums">{x.v}</dd>
              </div>
            ))}
          </dl>
          <ul className="mt-3 divide-y divide-rule rounded-xl border border-rule">
            <li className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 px-4 py-3">
              <span className="min-w-0 font-[650]">Price to keep {pct(target)} margin</span>
              <span className="tabular-nums">
                <strong>{money(r.priceForTarget)}</strong> a user a month
              </span>
            </li>
            {!free && (
              <>
                <li className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 px-4 py-3">
                  <span className="min-w-0 font-[650]">Usage cap that keeps {pct(target)} on every user</span>
                  <span className="tabular-nums">
                    <strong>{count(r.capForTarget)}</strong> requests a month
                  </span>
                </li>
                <li className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 px-4 py-3">
                  <span className="min-w-0 font-[650]">A user costs more than they pay after</span>
                  <span className="tabular-nums">
                    <strong>{count(r.breakEvenRequests)}</strong> requests a month
                  </span>
                </li>
                <li className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 px-4 py-3">
                  <span className="min-w-0 font-[650]">Margin: typical / heavy user</span>
                  <span className="tabular-nums">
                    <strong>{pct(r.typicalMargin)}</strong> / <strong className={heavyLoses ? "text-amber" : ""}>{pct(r.heavyMargin)}</strong>
                  </span>
                </li>
              </>
            )}
            {plan.users > 0 && (
              <li className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 px-4 py-3">
                <span className="min-w-0 font-[650]">{plan.users.toLocaleString("en-US")} users a month</span>
                <span className="text-[0.9375rem] tabular-nums">
                  {money(r.totalCost)} AI bill{!free && (
                    <>
                      {" · "}
                      <strong className={r.totalProfit < 0 ? "text-amber" : ""}>{money(r.totalProfit)}</strong> left
                    </>
                  )}
                </span>
              </li>
            )}
          </ul>
        </div>

        <h3 className="mt-6 font-[700]">The same plan on popular models</h3>
        <div className="mt-2 overflow-x-auto rounded-xl border border-rule">
          <table className="w-full text-[0.875rem]">
            <caption className="sr-only">Average AI cost per user and margin on popular models</caption>
            <thead className="bg-canvas text-left text-[0.75rem] text-slate">
              <tr>
                <th scope="col" className="px-3 py-2 font-[650]">
                  Model
                </th>
                <th scope="col" className="px-3 py-2 text-right font-[650]">
                  Avg. user
                </th>
                <th scope="col" className="px-3 py-2 text-right font-[650]">
                  Margin
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rule">
              {popular.map(({ m: x, r: xr }) => (
                <tr key={x.id} className={x.id === m.id ? "bg-blue-soft" : ""}>
                  <th scope="row" className="px-3 py-2 text-left font-[550]">
                    <button type="button" onClick={() => setId(x.id)} className="text-left underline-offset-2 hover:underline">
                      {x.name}
                    </button>
                  </th>
                  <td className="px-3 py-2 text-right tabular-nums">{money(xr.avgCost)}</td>
                  <td className={`px-3 py-2 text-right tabular-nums ${xr.margin !== null && xr.margin < target ? "text-amber" : ""}`}>{pct(xr.margin)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-[0.8125rem] text-slate">
          Price only: a cheaper model can need longer prompts or more retries to do the same job, so test it on your own tasks. Costs leave out payment fees, hosting and other services such as embeddings or a vector database.
        </p>
      </section>
    </div>
  );
}
