"use client";

import Link from "next/link";
import { useId, useMemo, useState } from "react";
import { Field, money } from "@/components/tools/Field";
import { dateLabel, perM } from "@/lib/format";
import { speedTierCosts, timeSaved, type SpeedTierOption } from "@/lib/speed-tiers";
import type { ToolModel } from "@/lib/tool-models";

export interface TierInfo {
  label: string;
  provider: string;
  how: string;
  speedup?: number;
  speedNote?: string;
  sources: { title: string; url: string }[];
}

export type SpeedModel = ToolModel & { tiers: SpeedTierOption[]; note?: string; source: string };

interface Use {
  inputTokens: number;
  outputTokens: number;
  cachedPct: number;
  requestsPerMonth: number;
}

const PRESETS: { label: string; use: Use }[] = [
  { label: "Coding agent step", use: { inputTokens: 40_000, outputTokens: 2_000, cachedPct: 80, requestsPerMonth: 3_000 } },
  { label: "Live chat reply", use: { inputTokens: 3_000, outputTokens: 500, cachedPct: 50, requestsPerMonth: 20_000 } },
  { label: "Long code review", use: { inputTokens: 100_000, outputTokens: 8_000, cachedPct: 0, requestsPerMonth: 300 } },
];

const hours = (h: number) => (h >= 10 ? Math.round(h).toLocaleString("en-US") : h.toFixed(1));

export function FastModeTool({ models, tiers, defaultId, on }: { models: SpeedModel[]; tiers: Record<string, TierInfo>; defaultId: string; on: string }) {
  const selectId = useId();
  const tierId = useId();
  const [id, setId] = useState(defaultId);
  const [use, setUse] = useState<Use>(PRESETS[0].use);
  const [pick, setPick] = useState(0);
  const [replySeconds, setReplySeconds] = useState(0);
  const [speedups, setSpeedups] = useState<Record<string, number>>({});
  const set = (k: keyof Use) => (v: number) => setUse((s) => ({ ...s, [k]: v }));

  const m = models.find((x) => x.id === id) ?? models[0];
  const tierIndex = Math.min(pick, m.tiers.length - 1);
  const r = useMemo(
    () => speedTierCosts(m, { inputTokens: use.inputTokens, outputTokens: use.outputTokens, cachedShare: use.cachedPct / 100, requestsPerMonth: use.requestsPerMonth }, m.tiers, on),
    [m, use, on],
  );
  const row = r.tiers[tierIndex];
  const info = tiers[row.tier];
  const speedup = speedups[row.tier] ?? info.speedup ?? 0;
  const t = timeSaved(replySeconds, speedup, row.extraPerRequest, use.requestsPerMonth);

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[0.85fr_1.15fr]">
      <section aria-labelledby="fm-in" className="min-w-0 rounded-2xl border border-rule bg-paper p-5">
        <h2 id="fm-in" className="text-[1.125rem] font-[700]">
          1. Your requests
        </h2>
        <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Examples">
          {PRESETS.map((p) => {
            const active = (Object.keys(p.use) as (keyof Use)[]).every((k) => p.use[k] === use[k]);
            return (
              <button
                key={p.label}
                type="button"
                aria-pressed={active}
                onClick={() => setUse(p.use)}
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
          <select
            id={selectId}
            value={m.id}
            onChange={(e) => {
              setId(e.target.value);
              setPick(0);
            }}
            className="mt-1 w-full rounded-xl border border-rule bg-canvas px-3 py-2 font-[550]"
          >
            {models.map((x) => (
              <option key={x.id} value={x.id}>
                {x.name} ({x.providerName})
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
        <p className="mt-3 text-[0.75rem] text-slate">
          Standard price: {perM(m.price.input)} in · {perM(m.price.output)} out per 1M tokens.{" "}
          <Link href={m.href} className="underline underline-offset-2">
            All {m.name} prices
          </Link>
        </p>
        {m.note && <p className="mt-2 rounded-xl bg-gold-soft p-3 text-[0.8125rem]">{m.note}</p>}
      </section>

      <section aria-labelledby="fm-out" className="min-w-0 rounded-2xl border border-rule bg-paper p-5">
        <h2 id="fm-out" className="text-[1.125rem] font-[700]">
          2. What speed costs
        </h2>
        {m.tiers.length > 1 && (
          <div className="mt-3 flex flex-wrap gap-2" role="radiogroup" aria-labelledby={tierId}>
            <span id={tierId} className="sr-only">
              Speed tier
            </span>
            {r.tiers.map((x, i) => (
              <button
                key={x.tier}
                type="button"
                role="radio"
                aria-checked={i === tierIndex}
                onClick={() => setPick(i)}
                className={`rounded-full border px-3 py-1.5 text-[0.8125rem] font-[650] ${i === tierIndex ? "border-blue bg-blue-soft text-blue" : "border-rule bg-canvas hover:border-blue"}`}
              >
                {tiers[x.tier].label} ({x.multiplier}×)
              </button>
            ))}
          </div>
        )}

        <div aria-live="polite">
          <div className="mt-3 rounded-xl bg-navy p-4 text-white">
            <p className="text-[1.125rem] font-[700]">
              {info.label} adds <span className="text-gold">{money(row.extraPerMonth)} a month</span> on {m.name}.
            </p>
            <p className="mt-1 text-[0.9375rem] text-white/85">
              That&rsquo;s {money(row.perMonth)} instead of {money(r.standard.perMonth)}, or {money(row.perRequest)} per request instead of {money(r.standard.perRequest)} ({row.multiplier}× the standard price). Turn it on with{" "}
              <code className="rounded bg-white/10 px-1">{info.how}</code>.
            </p>
          </div>

          {row.after && (
            <p className="mt-3 rounded-xl bg-gold-soft p-3 text-[0.9375rem]">
              <strong>Price change ahead:</strong> from {dateLabel(row.after.date)}, {info.label} on {m.name} costs {row.after.multiplier}× the standard price. The same requests will cost{" "}
              <strong>{money(row.after.perMonth)} a month</strong>, {money(row.after.extraPerMonth)} more than standard speed.
            </p>
          )}

          <dl className="mt-4 grid grid-cols-2 gap-3 text-[0.9375rem]">
            <div className="rounded-xl border border-rule p-3">
              <dt className="text-[0.8125rem] text-slate">Standard, per month</dt>
              <dd className="text-[1.375rem] font-[800] tabular-nums">{money(r.standard.perMonth)}</dd>
            </div>
            {r.tiers.map((x) => (
              <div key={x.tier} className="rounded-xl border border-rule p-3">
                <dt className="text-[0.8125rem] text-slate">
                  {tiers[x.tier].label} ({x.multiplier}×), per month
                </dt>
                <dd className="text-[1.375rem] font-[800] tabular-nums">{money(x.perMonth)}</dd>
              </div>
            ))}
          </dl>
        </div>

        <h3 className="mt-5 font-[700]">Is the time saved worth it?</h3>
        <div className="mt-2 grid gap-3 sm:grid-cols-2">
          <Field label="Reply time at standard speed" hint="How long one reply takes to stream now" suffix="seconds" value={replySeconds} onChange={setReplySeconds} max={3_600} step={1} />
          <Field
            label={`${info.label} is this much faster`}
            hint={info.speedup ? `${info.provider === "anthropic" ? "Anthropic" : "Provider"}: up to ${info.speedup}×` : "OpenAI publishes no figure. Use what you measure"}
            suffix="×"
            value={speedup}
            onChange={(v) => setSpeedups((s) => ({ ...s, [row.tier]: v }))}
            max={20}
            step={0.1}
          />
        </div>
        <div className="mt-3 rounded-xl bg-canvas p-4" aria-live="polite">
          {t.costPerHourSaved === null ? (
            <p className="text-[0.9375rem] text-slate">Enter how long a reply takes now and how much faster the tier is to see what each hour of waiting saved costs you.</p>
          ) : (
            <>
              <p className="text-[1.0625rem] font-[700]">
                You pay <span className="text-blue">{money(t.costPerHourSaved)}</span> for each hour of waiting saved.
              </p>
              <p className="mt-1 text-[0.9375rem] text-slate">
                Each reply arrives {t.secondsPerRequest.toFixed(1)} seconds sooner, about {hours(t.hoursPerMonth)} hours a month across {use.requestsPerMonth.toLocaleString("en-US")} requests. Worth it if that time is worth more than {money(t.costPerHourSaved)} an hour to you or your users.
              </p>
            </>
          )}
          {info.speedNote && <p className="mt-2 text-[0.8125rem] text-slate">{info.speedNote}</p>}
        </div>
        <p className="mt-3 text-[0.8125rem] text-slate">
          Speed tier prices never include batch discounts. Long prompts pay the long-context rate times the same multiplier.{" "}
          <a href={m.source} rel="nofollow noopener" target="_blank" className="underline underline-offset-2">
            Source for {m.name}
          </a>
        </p>
      </section>
    </div>
  );
}
