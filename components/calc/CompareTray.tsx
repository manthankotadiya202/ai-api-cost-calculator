"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import type { CostBreakdown } from "@/lib/cost";
import { perM, tokens } from "@/lib/format";
import { money, type Currency } from "@/lib/money";
import { providerColor } from "@/lib/providers";
import type { Model } from "@/lib/types";

type Item = { m: Model; c: CostBreakdown };

const rowsFor = (cur: Currency): { label: string; value: (i: Item) => number | undefined; fmt: (n: number | undefined) => string; best: "min" | "max" }[] => [
  { label: "Monthly cost", value: (i) => i.c.perMonth, fmt: (n) => money(n ?? 0, cur), best: "min" },
  { label: "Cost per request", value: (i) => i.c.perRequest, fmt: (n) => money(n ?? 0, cur), best: "min" },
  { label: "Yearly cost", value: (i) => i.c.perMonth * 12, fmt: (n) => money(n ?? 0, cur), best: "min" },
  { label: "Input per 1M", value: (i) => i.m.price.input, fmt: perM, best: "min" },
  { label: "Cached input per 1M", value: (i) => i.m.price.cacheRead, fmt: perM, best: "min" },
  { label: "Output per 1M", value: (i) => i.m.price.output, fmt: perM, best: "min" },
  { label: "Context window", value: (i) => i.m.contextWindow, fmt: (n) => (n ? tokens(n) : "—"), best: "max" },
  { label: "Max output", value: (i) => i.m.maxOutput, fmt: (n) => (n ? tokens(n) : "—"), best: "max" },
];

const FEATS: [keyof Model["features"], string][] = [
  ["reasoning", "Reasoning"],
  ["vision", "Reads images"],
  ["functionCalling", "Tool calling"],
  ["promptCaching", "Prompt caching"],
];

export function CompareTray({
  items,
  providerName,
  cur,
  onRemove,
  onClear,
}: {
  items: Item[];
  providerName: Map<string, string>;
  cur: Currency;
  onRemove: (id: string) => void;
  onClear: () => void;
}) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (items.length === 0) setOpen(false);
  }, [items.length]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <AnimatePresence>
        {items.length > 0 && !open && (
          <motion.div
            initial={{ y: 80, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 80, opacity: 0 }}
            transition={{ type: "spring", stiffness: 400, damping: 32 }}
            className="fixed inset-x-0 bottom-4 z-40 mx-auto w-[min(44rem,calc(100%-2rem))]"
          >
            <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-ink p-3 text-white shadow-2xl">
              <span className="px-1 text-[0.875rem] text-white/70">Compare</span>
              {items.map(({ m }) => (
                <span key={m.id} className="inline-flex items-center gap-1.5 rounded-full bg-white/10 py-1 pl-2.5 pr-1 text-[0.875rem]">
                  <span aria-hidden="true" className="size-2 rounded-full" style={{ background: providerColor(m.provider) }} />
                  {m.name}
                  <button type="button" onClick={() => onRemove(m.id)} aria-label={`Remove ${m.name}`} className="rounded-full px-1.5 hover:bg-white/20">
                    ×
                  </button>
                </span>
              ))}
              <span className="ml-auto flex gap-2">
                <button type="button" onClick={onClear} className="rounded-lg px-2.5 py-1.5 text-[0.875rem] text-white/70 hover:text-white">
                  Clear
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(true)}
                  disabled={items.length < 2}
                  className="rounded-lg bg-gold px-3.5 py-1.5 text-[0.875rem] font-[700] text-ink disabled:opacity-50"
                >
                  {items.length < 2 ? "Add one more" : `Compare ${items.length} models`}
                </button>
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {open && (
          <motion.div
            className="fixed inset-0 z-50 flex items-end justify-center bg-ink/50 p-3 sm:items-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(false)}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="compare-title"
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 40, opacity: 0 }}
              transition={{ type: "spring", stiffness: 380, damping: 34 }}
              onClick={(e) => e.stopPropagation()}
              className="max-h-[90vh] w-full max-w-4xl overflow-auto rounded-2xl bg-paper p-5 shadow-2xl sm:p-6"
            >
              <div className="flex items-start justify-between gap-4">
                <h2 id="compare-title" className="text-[1.375rem] font-[750]">
                  Side by side
                </h2>
                <button type="button" onClick={() => setOpen(false)} className="rounded-lg px-3 py-1.5 font-[600] text-slate hover:bg-canvas" autoFocus>
                  Close
                </button>
              </div>
              <p className="mt-1 text-[0.875rem] text-slate">For your current workload. The best value in each row is highlighted.</p>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[520px] border-collapse text-left text-[0.9375rem]">
                  <thead>
                    <tr>
                      <th scope="col" className="w-44 py-2" />
                      {items.map(({ m }) => (
                        <th key={m.id} scope="col" className="px-3 py-2 align-bottom">
                          <span className="flex items-center gap-2 font-[700]">
                            <span aria-hidden="true" className="size-2.5 rounded-full" style={{ background: providerColor(m.provider) }} />
                            <Link href={`/models/${m.provider}/${encodeURIComponent(m.model)}/`} className="hover:text-blue hover:underline">
                              {m.name}
                            </Link>
                          </span>
                          <span className="block pl-[1.125rem] text-[0.8125rem] font-[450] text-slate">{providerName.get(m.provider)}</span>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-rule">
                    {rowsFor(cur).map((r) => {
                      const vals = items.map(r.value);
                      const defined = vals.filter((v): v is number => v !== undefined && v > 0);
                      const best = defined.length > 1 ? (r.best === "min" ? Math.min(...defined) : Math.max(...defined)) : undefined;
                      return (
                        <tr key={r.label}>
                          <th scope="row" className="py-2.5 font-[500] text-slate">
                            {r.label}
                          </th>
                          {vals.map((v, i) => (
                            <td key={i} className="px-3 py-2.5">
                              <span className={`rounded-md px-1.5 py-0.5 font-[650] ${v !== undefined && v === best ? "bg-mint-soft text-mint" : ""}`}>{r.fmt(v)}</span>
                            </td>
                          ))}
                        </tr>
                      );
                    })}
                    {FEATS.map(([k, label]) => (
                      <tr key={k}>
                        <th scope="row" className="py-2.5 font-[500] text-slate">
                          {label}
                        </th>
                        {items.map(({ m }) => (
                          <td key={m.id} className="px-3 py-2.5">
                            {m.features[k] ? <span className="font-[650] text-mint">Yes</span> : <span className="text-slate">No</span>}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
