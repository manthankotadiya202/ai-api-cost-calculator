"use client";

import Link from "next/link";
import { motion } from "motion/react";
import type { CostBreakdown } from "@/lib/cost";
import { money, roundLocalAmountInUsd, type Currency } from "@/lib/money";
import { providerColor } from "@/lib/providers";
import { describeTokens } from "@/lib/units";
import type { Model } from "@/lib/types";
import { AnimatedUsd } from "./AnimatedUsd";

type Priced = { m: Model; c: CostBreakdown };

export function YourModel({
  all,
  priced,
  selectedId,
  onSelect,
  cur,
  inTokens,
  outTokens,
  requestsPerDay,
  oneOff,
  providerName,
  featured,
  onCompare,
  comparing,
}: {
  all: Model[];
  priced: Priced[];
  selectedId: string;
  onSelect: (id: string) => void;
  cur: Currency;
  inTokens: number;
  outTokens: number;
  requestsPerDay: number;
  oneOff: boolean;
  providerName: Map<string, string>;
  featured: string[];
  onCompare: (id: string) => void;
  comparing: boolean;
}) {
  const sel = priced.find((p) => p.m.id === selectedId);
  const selModel = all.find((m) => m.id === selectedId);

  // Grouped options: popular first, then every provider.
  const groups = new Map<string, Model[]>();
  for (const m of all) groups.set(m.provider, [...(groups.get(m.provider) ?? []), m]);
  const popular = featured.map((id) => all.find((m) => m.id === id)).filter((m): m is Model => Boolean(m));

  // Cheapest model that can do at least what this one does.
  const saver = sel
    ? priced
        .filter(
          (p) =>
            p.m.id !== sel.m.id &&
            (!sel.m.features.reasoning || p.m.features.reasoning) &&
            (!sel.m.features.vision || p.m.features.vision) &&
            (!sel.m.features.functionCalling || p.m.features.functionCalling),
        )
        .sort((a, b) => a.c.perMonth - b.c.perMonth)[0]
    : undefined;
  const saving = sel && saver && saver.c.perMonth < sel.c.perMonth ? 1 - saver.c.perMonth / sel.c.perMonth : 0;

  const parts = sel
    ? [
        { label: "Input", value: sel.c.input, color: "var(--color-blue)" },
        { label: "Cached input", value: sel.c.cachedInput, color: "var(--color-mint)" },
        { label: "Output", value: sel.c.output, color: "#8B5CF6" },
      ]
    : [];
  const total = parts.reduce((s, p) => s + p.value, 0) || 1;

  return (
    <div className="rounded-2xl border border-rule bg-paper p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label htmlFor="your-model" className="text-[0.9375rem] font-[650]">
          The model you use or plan to use
        </label>
        <select
          id="your-model"
          value={selectedId}
          onChange={(e) => onSelect(e.target.value)}
          className="w-full rounded-xl border border-rule bg-canvas px-3 py-2 text-[0.9375rem] font-[600] sm:w-auto sm:min-w-72"
        >
          <optgroup label="Popular">
            {popular.map((m) => (
              <option key={`p-${m.id}`} value={m.id}>
                {m.name} ({providerName.get(m.provider)})
              </option>
            ))}
          </optgroup>
          {[...groups.entries()].map(([prov, list]) => (
            <optgroup key={prov} label={providerName.get(prov) ?? prov}>
              {list.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </div>

      {!sel ? (
        <p className="mt-5 rounded-xl bg-amber-soft p-4 text-amber">
          {selModel ? `${selModel.name} can't take a prompt this long. Pick another model or a shorter input.` : "Pick a model to see its cost."}
        </p>
      ) : (
        <>
          <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="flex items-center gap-2 text-[0.875rem] text-slate">
                <span aria-hidden="true" className="size-2.5 rounded-full" style={{ background: providerColor(sel.m.provider) }} />
                {oneOff ? "Total for this job" : "Your monthly cost"} on {sel.m.name}
              </p>
              <p className="mt-1 text-[2.75rem] font-[800] leading-none tracking-[-0.03em]">
                <AnimatedUsd value={oneOff ? sel.c.perRequest : sel.c.perMonth} cur={cur} />
              </p>
            </div>
            {!oneOff && (
              <dl className="grid grid-cols-3 gap-4 text-right">
                {[
                  ["Per request", sel.c.perRequest],
                  ["Per day", sel.c.perDay],
                  ["Per year", sel.c.perMonth * 12],
                ].map(([k, v]) => (
                  <div key={k as string}>
                    <dt className="text-[0.75rem] text-slate">{k}</dt>
                    <dd className="text-[1.0625rem] font-[700]">{money(v as number, cur)}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>

          {/* Where the money goes */}
          <div className="mt-5">
            <div className="flex h-3.5 overflow-hidden rounded-full bg-canvas" role="img" aria-label={parts.map((p) => `${p.label} ${Math.round((p.value / total) * 100)}%`).join(", ")}>
              {parts.map((p) => (
                <motion.span
                  key={p.label}
                  className="h-full"
                  style={{ background: p.color }}
                  initial={false}
                  animate={{ width: `${(p.value / total) * 100}%` }}
                  transition={{ duration: 0.5, ease: "easeOut" }}
                />
              ))}
            </div>
            <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-[0.8125rem] text-slate">
              {parts.map((p) => (
                <li key={p.label} className="flex items-center gap-1.5">
                  <span aria-hidden="true" className="size-2.5 rounded-sm" style={{ background: p.color }} />
                  {p.label} {Math.round((p.value / total) * 100)}%
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-5 rounded-xl bg-canvas p-4 text-[0.9375rem] leading-relaxed">
            <p className="font-[650]">What this means in real life</p>
            <ul className="mt-1.5 space-y-1 text-slate">
              <li>
                Each request sends {describeTokens(inTokens)}. The answer is {describeTokens(outTokens)}.
              </li>
              {!oneOff && (
                <li>
                  In a month the model reads and writes {describeTokens((inTokens + outTokens) * requestsPerDay * 30)}.
                </li>
              )}
              <li>
                1,000 requests cost <strong className="text-ink">{money(sel.c.perRequest * 1000, cur)}</strong>
                {sel.c.perRequest > 0 && (
                  <>
                    , so {money(roundLocalAmountInUsd(cur), cur)} buys about{" "}
                    <strong className="text-ink">{Math.max(1, Math.floor(roundLocalAmountInUsd(cur) / sel.c.perRequest)).toLocaleString("en-US")}</strong> requests
                  </>
                )}
                .
              </li>
            </ul>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            {saver && saving > 0.05 && (
              <button
                type="button"
                onClick={() => onSelect(saver.m.id)}
                className="rounded-xl bg-mint-soft px-3.5 py-2 text-left text-[0.875rem] text-mint hover:brightness-95"
              >
                <span className="font-[700]">Save {Math.round(saving * 100)}%:</span> {saver.m.name} has the same features for{" "}
                {money(oneOff ? saver.c.perRequest : saver.c.perMonth, cur)}
                {oneOff ? "" : "/month"}
              </button>
            )}
            <button type="button" onClick={() => onCompare(sel.m.id)} className="rounded-xl border border-ink px-3.5 py-2 text-[0.875rem] font-[600] hover:bg-canvas">
              {comparing ? "Remove from compare" : "Add to compare"}
            </button>
            <Link href={`/models/${sel.m.provider}/${encodeURIComponent(sel.m.model)}/`} className="px-2 text-[0.875rem] font-[600] text-blue hover:underline">
              All {sel.m.name} prices
            </Link>
          </div>
        </>
      )}
    </div>
  );
}
