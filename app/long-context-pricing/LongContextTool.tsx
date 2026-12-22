"use client";

import Link from "next/link";
import { useId, useMemo, useState } from "react";
import { Field, money } from "@/components/tools/Field";
import { perM } from "@/lib/format";
import { costLadder, longContextCost } from "@/lib/long-context";
import { asModel, type ToolModel } from "@/lib/tool-models";

interface Use {
  inputTokens: number;
  outputTokens: number;
  cachedPct: number;
  requestsPerMonth: number;
}

const PRESETS: { label: string; use: Use }[] = [
  { label: "Whole codebase in the prompt", use: { inputTokens: 300_000, outputTokens: 4_000, cachedPct: 0, requestsPerMonth: 500 } },
  { label: "Long agent session", use: { inputTokens: 280_000, outputTokens: 2_000, cachedPct: 80, requestsPerMonth: 3_000 } },
  { label: "Big PDF report", use: { inputTokens: 150_000, outputTokens: 3_000, cachedPct: 0, requestsPerMonth: 200 } },
];

const tok = (n: number) => Math.round(n).toLocaleString("en-US");

export function LongContextTool({ models, defaultId }: { models: ToolModel[]; defaultId: string }) {
  const selectId = useId();
  const [id, setId] = useState(defaultId);
  const [use, setUse] = useState<Use>(PRESETS[0].use);
  const set = (k: keyof Use) => (v: number) => setUse((s) => ({ ...s, [k]: v }));

  const m = models.find((x) => x.id === id) ?? models[0];
  const { r, ladder } = useMemo(() => {
    const model = asModel(m);
    const share = use.cachedPct / 100;
    return {
      r: longContextCost(model, { inputTokens: use.inputTokens, outputTokens: use.outputTokens, cachedShare: share, requestsPerMonth: use.requestsPerMonth }),
      ladder: costLadder(model, use.outputTokens, share),
    };
  }, [m, use]);

  const lc = m.longContext!;
  const t = lc.threshold;
  const perMonth = (n: number) => n * use.requestsPerMonth;
  const fill = Math.min(100, (use.inputTokens / (t * 2)) * 100);

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[0.85fr_1.15fr]">
      <section aria-labelledby="lc-in" className="min-w-0 rounded-2xl border border-rule bg-paper p-5">
        <h2 id="lc-in" className="text-[1.125rem] font-[700]">
          1. Your request
        </h2>
        <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Examples">
          {PRESETS.map((p) => {
            const on = (Object.keys(p.use) as (keyof Use)[]).every((k) => p.use[k] === use[k]);
            return (
              <button
                key={p.label}
                type="button"
                aria-pressed={on}
                onClick={() => setUse(p.use)}
                className={`rounded-full border px-3 py-1.5 text-[0.8125rem] font-[650] ${on ? "border-blue bg-blue-soft text-blue" : "border-rule bg-canvas hover:border-blue"}`}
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
                {x.name} ({x.providerName}, over {tok(x.longContext!.threshold)})
              </option>
            ))}
          </select>
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <Field label="Input" hint="Everything you send, cached tokens included" suffix="tokens" value={use.inputTokens} onChange={set("inputTokens")} max={10_000_000} step={1_000} />
          <Field label="Output" hint="Reply plus any thinking tokens" suffix="tokens" value={use.outputTokens} onChange={set("outputTokens")} max={1_000_000} step={100} />
          <Field label="Cached input" hint="Share read from the prompt cache" suffix="%" value={use.cachedPct} onChange={set("cachedPct")} max={100} step={5} />
          <Field label="Requests" suffix="a month" value={use.requestsPerMonth} onChange={set("requestsPerMonth")} max={100_000_000} step={100} />
        </div>
        <dl className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-canvas p-3 text-[0.8125rem]">
          <div>
            <dt className="text-slate">Up to {tok(t)} input tokens</dt>
            <dd className="font-[650] tabular-nums">
              {perM(m.price.input)} in · {perM(m.price.output)} out
            </dd>
          </div>
          <div>
            <dt className="text-slate">Over {tok(t)}</dt>
            <dd className="font-[650] tabular-nums">
              {perM(lc.input)} in · {perM(lc.output)} out
            </dd>
          </div>
        </dl>
        <p className="mt-2 text-[0.75rem] text-slate">
          Prices per 1M tokens, standard tier.{" "}
          <Link href={m.href} className="underline underline-offset-2">
            All {m.name} prices
          </Link>
        </p>
      </section>

      <section aria-labelledby="lc-out" className="min-w-0 rounded-2xl border border-rule bg-paper p-5">
        <h2 id="lc-out" className="text-[1.125rem] font-[700]">
          2. Which price you pay
        </h2>
        <div className={`mt-3 rounded-xl p-4 ${r.over ? "bg-navy text-white" : "bg-mint-soft"}`} aria-live="polite">
          {r.over ? (
            <>
              <p className="text-[1.125rem] font-[700]">
                You&rsquo;re {tok(r.trimTokens)} tokens over the line. The whole request is billed at long-context rates.
              </p>
              <p className="mt-1 text-[0.9375rem] text-white/85">
                It costs <strong className="text-gold">{money(r.perRequest)}</strong> instead of {money(r.shortRatePerRequest)} at the normal rates ({r.multiplier.toFixed(2)}×).
                Trim the input by {tok(r.trimTokens)} tokens and it drops to {money(r.trimmedPerRequest!)}, saving <strong className="text-gold">{money(perMonth(r.trimSaving))} a month</strong>.
              </p>
            </>
          ) : (
            <>
              <p className="text-[1.125rem] font-[700]">You&rsquo;re under the line, so normal prices apply.</p>
              <p className="mt-1 text-[0.9375rem]">
                You can add {tok(r.headroom)} more input tokens before the price jumps. Going one token over would add {money(r.cliffJump!)} to this request ({money(perMonth(r.cliffJump!))} a month).
              </p>
            </>
          )}
        </div>

        <div className="mt-4" aria-hidden="true">
          <div className="relative h-3 overflow-hidden rounded-full bg-canvas">
            <span className={`absolute inset-y-0 left-0 ${r.over ? "bg-gold" : "bg-mint"}`} style={{ width: `${fill}%` }} />
            <span className="absolute inset-y-0 left-1/2 w-0.5 bg-navy" />
          </div>
          <div className="mt-1 flex justify-between text-[0.75rem] text-slate">
            <span>0</span>
            <span>{tok(t)} limit</span>
            <span>{tok(t * 2)}</span>
          </div>
        </div>

        <dl className="mt-4 grid grid-cols-2 gap-3 text-[0.9375rem]">
          <div className="rounded-xl border border-rule p-3">
            <dt className="text-[0.8125rem] text-slate">Per request</dt>
            <dd className="text-[1.375rem] font-[800] tabular-nums">{money(r.perRequest)}</dd>
          </div>
          <div className="rounded-xl border border-rule p-3">
            <dt className="text-[0.8125rem] text-slate">Per month</dt>
            <dd className="text-[1.375rem] font-[800] tabular-nums">{money(r.perMonth)}</dd>
          </div>
          <div className="rounded-xl border border-rule p-3">
            <dt className="text-[0.8125rem] text-slate">Long-context extra a month</dt>
            <dd className="text-[1.375rem] font-[800] tabular-nums">{money(perMonth(r.surcharge))}</dd>
          </div>
          <div className="rounded-xl border border-rule p-3">
            <dt className="text-[0.8125rem] text-slate">Cost of 1 token over the line</dt>
            <dd className="text-[1.375rem] font-[800] tabular-nums">{money(r.cliffJump!)}</dd>
          </div>
        </dl>

        <h3 className="mt-5 font-[700]">The same request at other input sizes</h3>
        <div className="mt-2 overflow-x-auto rounded-xl border border-rule" tabIndex={0} role="region" aria-label="Cost at other input sizes">
          <table className="w-full min-w-[320px] text-left text-[0.875rem]">
            <thead className="bg-canvas text-[0.8125rem] text-slate">
              <tr>
                <th scope="col" className="px-3 py-2 font-[600]">
                  Input tokens
                </th>
                <th scope="col" className="px-3 py-2 font-[600]">
                  Rate
                </th>
                <th scope="col" className="px-3 py-2 text-right font-[600]">
                  Per request
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rule">
              {ladder.map((row) => (
                <tr key={row.inputTokens} className={row.inputTokens === t + 1 ? "bg-gold-soft" : undefined}>
                  <td className="px-3 py-1.5 tabular-nums">{tok(row.inputTokens)}</td>
                  <td className="px-3 py-1.5">{row.long ? "Long" : "Normal"}</td>
                  <td className="px-3 py-1.5 text-right font-[650] tabular-nums">{money(row.perRequest)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-[0.8125rem] text-slate">Standard prices, no batch discount. Output and cached input are billed at the long rates too when the input is over the limit.</p>
      </section>
    </div>
  );
}
