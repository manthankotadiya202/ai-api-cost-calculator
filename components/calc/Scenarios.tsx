"use client";

import { costFor } from "@/lib/cost";
import { money, type Currency } from "@/lib/money";
import { SCENARIOS, wordsToTokens, type Scenario } from "@/lib/scenarios";
import type { Model } from "@/lib/types";

/** Plain-language examples with a budget, balanced and premium price for each. */
export function Scenarios({ popular, cur, onLoad }: { popular: Model[]; cur: Currency; onLoad: (s: Scenario) => void }) {
  return (
    <section aria-labelledby="examples-title" className="mt-12">
      <h2 id="examples-title" className="text-[1.25rem] font-[700]">
        Real-world examples
      </h2>
      <p className="mt-1 max-w-[70ch] text-[0.9375rem] text-slate">
        Never counted a token? These everyday jobs show what AI really costs. Prices use popular models: the cheapest, a middle
        one and the most expensive.
      </p>
      <ul className="mt-4 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        {SCENARIOS.map((s) => {
          const work = {
            inputTokens: wordsToTokens(s.inWords),
            outputTokens: wordsToTokens(s.outWords),
            requestsPerDay: s.perDay,
            cachedShare: s.cachedPct / 100,
            batch: Boolean(s.batch),
          };
          const costs = popular
            .filter((m) => !m.contextWindow || m.contextWindow >= work.inputTokens)
            .map((m) => ({ m, v: s.oneOff ? costFor(m, work).perRequest : costFor(m, work).perMonth }))
            .sort((a, b) => a.v - b.v);
          const tiers = costs.length
            ? [
                { label: "Budget", pick: costs[0], cls: "bg-mint-soft text-mint" },
                { label: "Balanced", pick: costs[Math.floor(costs.length / 2)], cls: "bg-blue-soft text-blue" },
                { label: "Premium", pick: costs[costs.length - 1], cls: "bg-violet-soft text-[#6D3FE0]" },
              ]
            : [];
          return (
            <li key={s.id} className="flex flex-col rounded-2xl border border-rule bg-paper p-5">
              <p className="text-[1.5rem]" aria-hidden="true">
                {s.emoji}
              </p>
              <h3 className="mt-1 text-[1.0625rem] font-[700]">{s.title}</h3>
              <p className="text-[0.875rem] text-slate">{s.who}</p>
              <dl className="mt-3 space-y-1.5 text-[0.875rem]">
                <div>
                  <dt className="inline font-[600]">In: </dt>
                  <dd className="inline text-slate">{s.input}</dd>
                </div>
                <div>
                  <dt className="inline font-[600]">Out: </dt>
                  <dd className="inline text-slate">{s.output}</dd>
                </div>
              </dl>
              <ul className="mt-4 space-y-1.5">
                {tiers.map(({ label, pick, cls }) => (
                  <li key={label} className="flex items-center justify-between gap-2 text-[0.875rem]">
                    <span className="flex min-w-0 items-center gap-2">
                      <span className={`shrink-0 rounded-md px-1.5 py-px text-[0.75rem] font-[650] ${cls}`}>{label}</span>
                      <span className="truncate text-slate">{pick.m.name}</span>
                    </span>
                    <span className="shrink-0 font-[700]">
                      {money(pick.v, cur)}
                      <span className="text-[0.75rem] font-[500] text-slate">{s.oneOff ? " total" : "/mo"}</span>
                    </span>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-[0.8125rem] leading-relaxed text-slate">💡 {s.tip}</p>
              <button
                type="button"
                onClick={() => onLoad(s)}
                className="mt-auto self-start pt-4 text-[0.875rem] font-[650] text-blue hover:underline"
              >
                Try this in the calculator ↑
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
