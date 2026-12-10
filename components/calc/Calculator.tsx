"use client";

import Link from "next/link";
import { AnimatePresence, LayoutGroup, MotionConfig, motion } from "motion/react";
import { useEffect, useMemo, useState } from "react";
import { costFor, type CostBreakdown, type Workload } from "@/lib/cost";
import { perM, tokens, usd } from "@/lib/format";
import { providerColor } from "@/lib/providers";
import type { Model } from "@/lib/types";
import { AnimatedUsd } from "./AnimatedUsd";
import { TokenCounter } from "./TokenCounter";
import { CompareTray } from "./CompareTray";

export interface ProviderOption {
  slug: string;
  name: string;
}

type W = { in: number; out: number; rpd: number; cache: number; batch: boolean };
type Feature = "reasoning" | "vision" | "functionCalling" | "promptCaching";
type Sort = "monthly" | "input" | "output" | "context";

const DEFAULTS: W = { in: 2000, out: 500, rpd: 1000, cache: 0, batch: false };
const PAGE = 20;

const PRESETS: { id: string; label: string; hint: string; w: Omit<W, "batch"> }[] = [
  { id: "chat", label: "Chatbot", hint: "Short question, short answer", w: { in: 1500, out: 400, rpd: 5000, cache: 0 } },
  { id: "rag", label: "Document Q&A", hint: "Answers from a long document", w: { in: 20000, out: 800, rpd: 1000, cache: 50 } },
  { id: "summary", label: "Summarizing", hint: "Long report in, summary out", w: { in: 100000, out: 2000, rpd: 100, cache: 0 } },
  { id: "agent", label: "Coding agent", hint: "Big context, long output", w: { in: 40000, out: 3000, rpd: 500, cache: 70 } },
  { id: "classify", label: "Classifying", hint: "Tiny input, one-word output", w: { in: 600, out: 50, rpd: 20000, cache: 0 } },
];

const FEATURES: { id: Feature; label: string }[] = [
  { id: "reasoning", label: "Reasoning" },
  { id: "vision", label: "Reads images" },
  { id: "functionCalling", label: "Tool calling" },
  { id: "promptCaching", label: "Prompt caching" },
];

const SORTS: { id: Sort; label: string }[] = [
  { id: "monthly", label: "Monthly cost" },
  { id: "input", label: "Input price" },
  { id: "output", label: "Output price" },
  { id: "context", label: "Biggest context" },
];

function readParams(): W {
  const p = new URLSearchParams(window.location.search);
  const n = (k: string, d: number) => {
    const v = Number(p.get(k));
    return p.has(k) && Number.isFinite(v) && v >= 0 ? v : d;
  };
  return { in: n("in", DEFAULTS.in), out: n("out", DEFAULTS.out), rpd: n("rpd", DEFAULTS.rpd), cache: Math.min(100, n("cache", 0)), batch: p.get("batch") === "1" };
}

function Field({
  id,
  label,
  help,
  value,
  onChange,
  min,
  max,
  step,
  suffix,
}: {
  id: string;
  label: string;
  help: string;
  value: number;
  onChange: (n: number) => void;
  min: number;
  max: number;
  step: number;
  suffix?: string;
}) {
  return (
    <div className="rounded-xl border border-rule bg-canvas/60 p-3.5">
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor={id} className="text-[0.875rem] font-[650]">
          {label}
        </label>
        <span className="text-[0.75rem] text-slate">{help}</span>
      </div>
      <div className="mt-1.5 flex items-baseline gap-1.5">
        <input
          id={id}
          type="number"
          inputMode="numeric"
          min={min}
          value={Number.isFinite(value) ? value : ""}
          onChange={(e) => onChange(e.target.value === "" ? 0 : Math.max(0, Number(e.target.value)))}
          className="w-full min-w-0 bg-transparent text-[1.5rem] font-[700] tracking-[-0.01em] text-ink outline-none"
        />
        {suffix && <span className="text-slate">{suffix}</span>}
      </div>
      <input
        type="range"
        aria-label={`${label} slider`}
        min={min}
        max={max}
        step={step}
        value={Math.min(value, max)}
        onChange={(e) => onChange(Number(e.target.value))}
        className="mt-1 w-full"
      />
    </div>
  );
}

function Chip({ on, onClick, children, color }: { on: boolean; onClick: () => void; children: React.ReactNode; color?: string }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[0.875rem] font-[550] transition-colors ${
        on ? "border-ink bg-ink text-white" : "border-rule bg-paper text-ink hover:border-slate"
      }`}
    >
      {color && <span aria-hidden="true" className="size-2.5 rounded-full" style={{ background: color }} />}
      {children}
    </button>
  );
}

function FeatureTags({ m }: { m: Model }) {
  const tags = [
    m.features.reasoning && "Reasoning",
    m.features.vision && "Images",
    m.features.functionCalling && "Tools",
    m.features.promptCaching && "Caching",
  ].filter(Boolean) as string[];
  return (
    <span className="flex flex-wrap gap-1">
      {tags.map((t) => (
        <span key={t} className="rounded-md bg-canvas px-1.5 py-px text-[0.6875rem] font-[550] text-slate">
          {t}
        </span>
      ))}
    </span>
  );
}

function Breakdown({ m, c, providerName, onCompare, comparing, compareFull }: {
  m: Model;
  c: CostBreakdown;
  providerName: string;
  onCompare: () => void;
  comparing: boolean;
  compareFull: boolean;
}) {
  const items: [string, string][] = [
    ["Input, per request", usd(c.input)],
    ["Cached input, per request", usd(c.cachedInput)],
    ["Output, per request", usd(c.output)],
    ["Per day", usd(c.perDay)],
    ["Per month", usd(c.perMonth)],
    ["Per year", usd(c.perMonth * 12)],
  ];
  const rates: [string, string][] = [
    ["Input", perM(m.price.input)],
    ["Cached input", perM(m.price.cacheRead)],
    ["Output", perM(m.price.output)],
    ["Batch input", perM(m.price.batchInput)],
    ["Context window", m.contextWindow ? `${tokens(m.contextWindow)} tokens` : "—"],
    ["Max output", m.maxOutput ? `${tokens(m.maxOutput)} tokens` : "—"],
  ];
  return (
    <div className="grid gap-5 border-t border-rule bg-canvas/50 px-4 py-4 sm:grid-cols-2 sm:px-5">
      <div>
        <p className="text-[0.8125rem] font-[650] text-slate">Your cost on {m.name}</p>
        <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1.5 text-[0.9375rem]">
          {items.map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="text-slate">{k}</dt>
              <dd className="text-right font-[600]">{v}</dd>
            </div>
          ))}
        </dl>
        {c.longContext && <p className="mt-2 text-[0.8125rem] text-amber">Your prompt is past this model&apos;s long-context limit, so the higher rate applies.</p>}
        {c.batchApplied && <p className="mt-2 text-[0.8125rem] text-mint">Batch prices applied.</p>}
      </div>
      <div>
        <p className="text-[0.8125rem] font-[650] text-slate">{providerName} rates per 1M tokens</p>
        <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1.5 text-[0.9375rem]">
          {rates.map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="text-slate">{k}</dt>
              <dd className="text-right font-[600]">{v}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-3 flex flex-wrap gap-2">
          <Link href={`/models/${m.provider}/${encodeURIComponent(m.model)}/`} className="rounded-lg bg-ink px-3 py-1.5 text-[0.875rem] font-[600] text-white hover:bg-navy-2">
            Full pricing details
          </Link>
          <button
            type="button"
            onClick={onCompare}
            disabled={!comparing && compareFull}
            className="rounded-lg border border-ink px-3 py-1.5 text-[0.875rem] font-[600] text-ink hover:bg-paper disabled:opacity-40"
          >
            {comparing ? "Remove from compare" : compareFull ? "Compare is full (3)" : "Add to compare"}
          </button>
        </div>
      </div>
    </div>
  );
}

export function Calculator({ models, providers, featured }: { models: Model[]; providers: ProviderOption[]; featured: string[] }) {
  const [w, setW] = useState<W>(DEFAULTS);
  const [ready, setReady] = useState(false);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [feats, setFeats] = useState<Set<Feature>>(new Set());
  const [popularOnly, setPopularOnly] = useState(false);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<Sort>("monthly");
  const [limit, setLimit] = useState(PAGE);
  const [open, setOpen] = useState<string | null>(null);
  const [compare, setCompare] = useState<string[]>([]);

  useEffect(() => {
    setW(readParams());
    setReady(true);
  }, []);

  // Keep the workload in the address bar so it can be shared as a link.
  useEffect(() => {
    if (!ready) return;
    const p = new URLSearchParams();
    if (w.in !== DEFAULTS.in) p.set("in", String(w.in));
    if (w.out !== DEFAULTS.out) p.set("out", String(w.out));
    if (w.rpd !== DEFAULTS.rpd) p.set("rpd", String(w.rpd));
    if (w.cache) p.set("cache", String(w.cache));
    if (w.batch) p.set("batch", "1");
    const qs = p.toString();
    window.history.replaceState(null, "", qs ? `?${qs}` : window.location.pathname);
  }, [w, ready]);

  const set = (patch: Partial<W>) => setW((s) => ({ ...s, ...patch }));
  const activePreset = PRESETS.find((p) => p.w.in === w.in && p.w.out === w.out && p.w.rpd === w.rpd && p.w.cache === w.cache)?.id;

  const workload: Workload = { inputTokens: w.in, outputTokens: w.out, requestsPerDay: w.rpd, cachedShare: w.cache / 100, batch: w.batch };
  const providerName = useMemo(() => new Map(providers.map((p) => [p.slug, p.name])), [providers]);
  const featuredSet = useMemo(() => new Set(featured), [featured]);

  // Every model that can take this prompt, priced for this workload.
  const priced = useMemo(
    () =>
      models
        .filter((m) => !m.contextWindow || m.contextWindow >= w.in)
        .map((m) => ({ m, c: costFor(m, workload) })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [models, w],
  );

  const byMonthly = (a: { c: CostBreakdown }, b: { c: CostBreakdown }) => a.c.perMonth - b.c.perMonth;
  const highlights = useMemo(() => {
    const sorted = [...priced].sort(byMonthly);
    return [
      { title: "Cheapest overall", tone: "mint", pick: sorted[0] },
      { title: "Cheapest popular model", tone: "gold", pick: sorted.find((r) => featuredSet.has(r.m.id)) },
      { title: "Cheapest with reasoning", tone: "violet", pick: sorted.find((r) => r.m.features.reasoning) },
    ];
  }, [priced, featuredSet]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = priced
      .filter(({ m }) => picked.size === 0 || picked.has(m.provider))
      .filter(({ m }) => [...feats].every((f) => m.features[f]))
      .filter(({ m }) => !popularOnly || featuredSet.has(m.id))
      .filter(({ m }) => !q || m.name.toLowerCase().includes(q) || m.model.includes(q) || (providerName.get(m.provider) ?? "").toLowerCase().includes(q));
    const cmp: Record<Sort, (a: (typeof list)[0], b: (typeof list)[0]) => number> = {
      monthly: byMonthly,
      input: (a, b) => a.m.price.input - b.m.price.input,
      output: (a, b) => a.m.price.output - b.m.price.output,
      context: (a, b) => (b.m.contextWindow ?? 0) - (a.m.contextWindow ?? 0),
    };
    return list.sort((a, b) => cmp[sort](a, b) || a.m.name.localeCompare(b.m.name));
  }, [priced, picked, feats, popularOnly, query, sort, featuredSet, providerName]);

  const shown = rows.slice(0, limit);
  const positive = rows.map((r) => r.c.perMonth).filter((v) => v > 0);
  const lo = Math.log10(Math.min(...positive, 1e12));
  const hi = Math.log10(Math.max(...positive, 1e-12));
  const bar = (v: number) => (v <= 0 || hi <= lo ? 4 : 4 + 96 * ((Math.log10(v) - lo) / (hi - lo)));
  const cheapestId = [...priced].sort(byMonthly)[0]?.m.id;
  const hidden = models.length - priced.length;
  const filtersOn = picked.size > 0 || feats.size > 0 || popularOnly || query !== "";

  function toggle<T>(s: Set<T>, v: T): Set<T> {
    const n = new Set(s);
    if (n.has(v)) n.delete(v);
    else n.add(v);
    return n;
  }

  function toggleCompare(id: string) {
    setCompare((c) => (c.includes(id) ? c.filter((x) => x !== id) : c.length >= 3 ? c : [...c, id]));
  }

  const toneClass: Record<string, string> = {
    mint: "bg-mint-soft text-mint",
    gold: "bg-gold-soft text-amber",
    violet: "bg-violet-soft text-[#6D3FE0]",
  };

  return (
    <MotionConfig reducedMotion="user">
      {/* Workload card, overlapping the navy hero */}
      <section aria-labelledby="workload-title" className="relative -mt-28 rounded-2xl border border-rule bg-paper p-5 shadow-[0_20px_50px_-20px_rgba(27,31,75,0.35)] sm:-mt-32 sm:p-7">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 id="workload-title" className="text-[1.25rem] font-[700]">
            1. Describe your usage
          </h2>
          <p className="text-[0.875rem] text-slate">Pick a common use, or type your own numbers.</p>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap" role="group" aria-label="Common uses">
          {PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              aria-pressed={activePreset === p.id}
              onClick={() => set(p.w)}
              title={p.hint}
              className={`rounded-xl border px-3.5 py-2 text-left transition-colors ${
                activePreset === p.id ? "border-blue bg-blue-soft" : "border-rule bg-paper hover:border-blue"
              }`}
            >
              <span className="block text-[0.9375rem] font-[650]">{p.label}</span>
              <span className="block text-[0.75rem] text-slate">{p.hint}</span>
            </button>
          ))}
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Field id="f-in" label="Input tokens" help="per request" value={w.in} onChange={(n) => set({ in: n })} min={0} max={200000} step={500} />
          <Field id="f-out" label="Output tokens" help="per request" value={w.out} onChange={(n) => set({ out: n })} min={0} max={20000} step={50} />
          <Field id="f-rpd" label="Requests" help="per day" value={w.rpd} onChange={(n) => set({ rpd: n })} min={0} max={100000} step={100} />
          <Field id="f-cache" label="Cached input" help="repeated text" value={w.cache} onChange={(n) => set({ cache: Math.min(100, n) })} min={0} max={100} step={5} suffix="%" />
        </div>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <TokenCounter onUse={(n) => set({ in: n })} />
          <label className="inline-flex shrink-0 cursor-pointer items-center gap-2.5 text-[0.9375rem]">
            <span className="relative inline-flex">
              <input type="checkbox" className="peer sr-only" checked={w.batch} onChange={(e) => set({ batch: e.target.checked })} />
              <span className="h-6 w-11 rounded-full bg-rule transition-colors peer-checked:bg-blue peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-blue" />
              <span className="absolute left-0.5 top-0.5 size-5 rounded-full bg-white shadow transition-transform peer-checked:translate-x-5" />
            </span>
            <span>
              <span className="block font-[600]">Batch prices</span>
              <span className="block text-[0.8125rem] text-slate">Results within 24h, about half price</span>
            </span>
          </label>
        </div>
      </section>

      {/* Three quick answers */}
      <section aria-label="Quick answers" className="mt-6 grid gap-3 md:grid-cols-3">
        {highlights.map(({ title, tone, pick }) => (
          <div key={title} className="rounded-2xl border border-rule bg-paper p-4">
            <p className={`inline-block rounded-full px-2.5 py-0.5 text-[0.75rem] font-[650] ${toneClass[tone]}`}>{title}</p>
            {pick ? (
              <>
                <p className="mt-2 flex items-center gap-2 text-[1.0625rem] font-[650]">
                  <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full" style={{ background: providerColor(pick.m.provider) }} />
                  <Link href={`/models/${pick.m.provider}/${encodeURIComponent(pick.m.model)}/`} className="truncate hover:text-blue hover:underline">
                    {pick.m.name}
                  </Link>
                </p>
                <p className="mt-0.5 text-[1.75rem] font-[750] leading-tight tracking-[-0.02em]">
                  <AnimatedUsd value={pick.c.perMonth} />
                  <span className="text-[0.9375rem] font-[500] text-slate"> / month</span>
                </p>
                <p className="text-[0.8125rem] text-slate">{providerName.get(pick.m.provider)}</p>
              </>
            ) : (
              <p className="mt-2 text-slate">No model fits this prompt size.</p>
            )}
          </div>
        ))}
      </section>

      {/* Filters + results */}
      <section aria-labelledby="results-title" className="mt-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="results-title" className="text-[1.25rem] font-[700]">
              2. Compare every model
            </h2>
            <p className="mt-1 text-[0.875rem] text-slate">
              {rows.length} of {priced.length} models. Click a row for the full breakdown.
              {hidden > 0 && ` ${hidden} more can't take a prompt this long.`}
            </p>
          </div>
          <div className="flex w-full flex-wrap gap-2 sm:w-auto">
            <label className="min-w-0 flex-1 sm:w-56 sm:flex-none">
              <span className="sr-only">Search models</span>
              <input
                type="search"
                placeholder="Search models or providers"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setLimit(PAGE);
                }}
                className="w-full rounded-xl border border-rule bg-paper px-3 py-2 text-[0.9375rem] placeholder:text-slate/70"
              />
            </label>
            <label className="flex items-center gap-2 text-[0.875rem] text-slate">
              Sort by
              <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="rounded-xl border border-rule bg-paper px-2.5 py-2 text-[0.9375rem] text-ink">
                {SORTS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        <div className="mt-4 space-y-2.5">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Providers">
            {providers.map((p) => (
              <Chip key={p.slug} on={picked.has(p.slug)} color={providerColor(p.slug)} onClick={() => { setPicked((s) => toggle(s, p.slug)); setLimit(PAGE); }}>
                {p.name}
              </Chip>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Must support">
            <Chip on={popularOnly} onClick={() => { setPopularOnly((v) => !v); setLimit(PAGE); }}>
              ★ Popular only
            </Chip>
            {FEATURES.map((f) => (
              <Chip key={f.id} on={feats.has(f.id)} onClick={() => { setFeats((s) => toggle(s, f.id)); setLimit(PAGE); }}>
                {f.label}
              </Chip>
            ))}
            {filtersOn && (
              <button
                type="button"
                onClick={() => {
                  setPicked(new Set());
                  setFeats(new Set());
                  setPopularOnly(false);
                  setQuery("");
                }}
                className="px-2 text-[0.875rem] font-[600] text-blue hover:underline"
              >
                Clear filters
              </button>
            )}
          </div>
        </div>

        {rows.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-rule bg-paper p-8 text-center">
            <p className="font-[650]">No model matches these filters.</p>
            <p className="mt-1 text-slate">Remove a filter or try another search.</p>
          </div>
        ) : (
          <LayoutGroup>
            <ol className="mt-5 overflow-hidden rounded-2xl border border-rule bg-paper">
              {shown.map(({ m, c }) => {
                const isOpen = open === m.id;
                const color = providerColor(m.provider);
                return (
                  <motion.li
                    key={m.id}
                    layout={shown.length <= 40 ? "position" : false}
                    transition={{ type: "spring", stiffness: 500, damping: 40 }}
                    className="border-b border-rule last:border-b-0"
                  >
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpen(isOpen ? null : m.id)}
                      className={`grid w-full grid-cols-[1fr_auto] items-center gap-x-5 gap-y-2 px-4 py-3 text-left transition-colors hover:bg-canvas/70 sm:grid-cols-[minmax(0,17rem)_1fr_10.5rem_1.25rem] sm:px-5 ${isOpen ? "bg-canvas/70" : ""}`}
                    >
                      <span className="min-w-0">
                        <span className="flex items-center gap-2">
                          <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full" style={{ background: color }} />
                          <span className="truncate font-[650]">{m.name}</span>
                          {featuredSet.has(m.id) && <span className="shrink-0 text-[0.75rem] text-amber" title="Popular model">★</span>}
                        </span>
                        <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 pl-[1.125rem] text-[0.8125rem] text-slate">
                          {providerName.get(m.provider)}
                          <FeatureTags m={m} />
                        </span>
                      </span>
                      <span className="order-3 col-span-2 sm:order-none sm:col-span-1" aria-hidden="true">
                        <span className="block h-2.5 rounded-full bg-canvas">
                          <motion.span
                            className="block h-2.5 rounded-full"
                            style={{ background: m.id === cheapestId ? "var(--color-mint)" : color }}
                            initial={false}
                            animate={{ width: `${bar(c.perMonth)}%` }}
                            transition={{ duration: 0.5, ease: "easeOut" }}
                          />
                        </span>
                      </span>
                      <span className="text-right">
                        <span className="block text-[1.0625rem] font-[700]">
                          <AnimatedUsd value={c.perMonth} />
                          <span className="text-[0.8125rem] font-[500] text-slate">/mo</span>
                        </span>
                        <span className="block text-[0.8125rem] text-slate">
                          {m.id === cheapestId && <span className="mr-1.5 rounded-md bg-mint-soft px-1.5 py-px font-[600] text-mint">Cheapest</span>}
                          {c.longContext && <span className="mr-1.5 rounded-md bg-amber-soft px-1.5 py-px text-amber">long prompt rate</span>}
                          {usd(c.perRequest)}/req
                        </span>
                      </span>
                      <span aria-hidden="true" className={`hidden text-slate transition-transform sm:block ${isOpen ? "rotate-90" : ""}`}>›</span>
                    </button>
                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.25, ease: "easeOut" }}
                          className="overflow-hidden"
                        >
                          <Breakdown
                            m={m}
                            c={c}
                            providerName={providerName.get(m.provider) ?? m.provider}
                            comparing={compare.includes(m.id)}
                            compareFull={compare.length >= 3}
                            onCompare={() => toggleCompare(m.id)}
                          />
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.li>
                );
              })}
            </ol>
          </LayoutGroup>
        )}
        {rows.length > limit && (
          <button
            type="button"
            onClick={() => setLimit(rows.length)}
            className="mt-4 w-full rounded-xl border border-ink bg-paper px-4 py-2.5 font-[650] hover:bg-canvas sm:w-auto"
          >
            Show all {rows.length} models
          </button>
        )}
      </section>

      <CompareTray
        items={compare
          .map((id) => priced.find((r) => r.m.id === id))
          .filter((x): x is { m: Model; c: CostBreakdown } => Boolean(x))}
        providerName={providerName}
        onRemove={(id) => setCompare((c) => c.filter((x) => x !== id))}
        onClear={() => setCompare([])}
      />
    </MotionConfig>
  );
}
