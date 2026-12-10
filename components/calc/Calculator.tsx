"use client";

import Link from "next/link";
import { AnimatePresence, LayoutGroup, MotionConfig, motion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { costFor, type CostBreakdown, type Workload } from "@/lib/cost";
import { perM, tokens } from "@/lib/format";
import { CURRENCIES, currencyName, fxDate, guessCurrency, isCurrency, money, type Currency } from "@/lib/money";
import { providerColor } from "@/lib/providers";
import { SCENARIOS, wordsToTokens, type Scenario } from "@/lib/scenarios";
import { UNITS, fromTokens, toTokens, tokensPer, type Unit } from "@/lib/units";
import type { Model } from "@/lib/types";
import { AnimatedUsd } from "./AnimatedUsd";
import { CompareTray } from "./CompareTray";
import { Scenarios } from "./Scenarios";
import { ShareButton } from "./ShareButton";
import { TokenCounter } from "./TokenCounter";
import { YourModel } from "./YourModel";

export interface ProviderOption {
  slug: string;
  name: string;
}

type W = { in: number; out: number; rpd: number; cache: number; batch: boolean };
type Feature = "reasoning" | "vision" | "functionCalling" | "promptCaching";
type Sort = "monthly" | "input" | "output" | "context";
type Priced = { m: Model; c: CostBreakdown };

const DEFAULTS: W = { in: 2000, out: 500, rpd: 1000, cache: 0, batch: false };
const PAGE = 20;
const CUR_KEY = "act-currency";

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

function scenarioWorkload(s: Scenario): W {
  return { in: wordsToTokens(s.inWords), out: wordsToTokens(s.outWords), rpd: s.perDay, cache: s.cachedPct, batch: Boolean(s.batch) };
}

function Field({
  id,
  label,
  help,
  value,
  onChange,
  max,
  step,
  suffix,
}: {
  id: string;
  label: string;
  help: string;
  value: number;
  onChange: (n: number) => void;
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
          inputMode="decimal"
          min={0}
          value={Number.isFinite(value) ? value : ""}
          onChange={(e) => onChange(e.target.value === "" ? 0 : Math.max(0, Number(e.target.value)))}
          className="w-full min-w-0 bg-transparent text-[1.5rem] font-[700] tracking-[-0.01em] text-ink outline-none"
        />
        {suffix && <span className="shrink-0 text-[0.875rem] text-slate">{suffix}</span>}
      </div>
      <input
        type="range"
        aria-label={`${label} slider`}
        min={0}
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

function Breakdown({
  m,
  c,
  cur,
  providerName,
  onCompare,
  comparing,
  compareFull,
  onPick,
}: {
  m: Model;
  c: CostBreakdown;
  cur: Currency;
  providerName: string;
  onCompare: () => void;
  comparing: boolean;
  compareFull: boolean;
  onPick: () => void;
}) {
  const items: [string, string][] = [
    ["Input, per request", money(c.input, cur)],
    ["Cached input, per request", money(c.cachedInput, cur)],
    ["Output, per request", money(c.output, cur)],
    ["Per day", money(c.perDay, cur)],
    ["Per month", money(c.perMonth, cur)],
    ["Per year", money(c.perMonth * 12, cur)],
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
        {c.longContext && <p className="mt-2 text-[0.8125rem] text-amber">Your prompt is past this model&apos;s long-prompt limit, so the higher rate applies.</p>}
        {c.batchApplied && <p className="mt-2 text-[0.8125rem] text-mint">Batch prices applied.</p>}
      </div>
      <div>
        <p className="text-[0.8125rem] font-[650] text-slate">{providerName} rates per 1M tokens (USD)</p>
        <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1.5 text-[0.9375rem]">
          {rates.map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="text-slate">{k}</dt>
              <dd className="text-right font-[600]">{v}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" onClick={onPick} className="rounded-lg bg-blue px-3 py-1.5 text-[0.875rem] font-[600] text-white hover:brightness-110">
            Set as my model
          </button>
          <button
            type="button"
            onClick={onCompare}
            disabled={!comparing && compareFull}
            className="rounded-lg border border-ink px-3 py-1.5 text-[0.875rem] font-[600] text-ink hover:bg-paper disabled:opacity-40"
          >
            {comparing ? "Remove from compare" : compareFull ? "Compare is full (3)" : "Add to compare"}
          </button>
          <Link href={`/models/${m.provider}/${encodeURIComponent(m.model)}/`} className="px-1 py-1.5 text-[0.875rem] font-[600] text-blue hover:underline">
            Full details
          </Link>
        </div>
      </div>
    </div>
  );
}

export function Calculator({ models, providers, featured }: { models: Model[]; providers: ProviderOption[]; featured: string[] }) {
  const [w, setW] = useState<W>(DEFAULTS);
  const [unit, setUnit] = useState<Unit>("tokens");
  const [cur, setCur] = useState<Currency>("USD");
  const [mine, setMine] = useState<string>(featured[0] ?? models[0]?.id ?? "");
  const [ready, setReady] = useState(false);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [feats, setFeats] = useState<Set<Feature>>(new Set());
  const [popularOnly, setPopularOnly] = useState(false);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<Sort>("monthly");
  const [view, setView] = useState<"list" | "table">("list");
  const [limit, setLimit] = useState(PAGE);
  const [open, setOpen] = useState<string | null>(null);
  const [compare, setCompare] = useState<string[]>([]);
  const topRef = useRef<HTMLElement>(null);
  const mineRef = useRef<HTMLElement>(null);

  // Read a shared link, then remember choices in the address bar.
  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    const n = (k: string, d: number) => {
      const v = Number(p.get(k));
      return p.has(k) && Number.isFinite(v) && v >= 0 ? v : d;
    };
    setW({ in: n("in", DEFAULTS.in), out: n("out", DEFAULTS.out), rpd: n("rpd", DEFAULTS.rpd), cache: Math.min(100, n("cache", 0)), batch: p.get("batch") === "1" });
    const u = p.get("u");
    if (u && UNITS.some((x) => x.id === u)) setUnit(u as Unit);
    const m = p.get("m");
    if (m && models.some((x) => x.id === m)) setMine(m);
    const known = new Set(models.map((x) => x.id));
    const cmp = (p.get("cmp") ?? "").split(",").filter((id, i, a) => known.has(id) && a.indexOf(id) === i).slice(0, 3);
    if (cmp.length) setCompare(cmp);
    let c: string | null = p.get("cur");
    if (!isCurrency(c)) {
      try {
        c = window.localStorage.getItem(CUR_KEY);
      } catch {
        c = null;
      }
    }
    setCur(isCurrency(c) ? c : guessCurrency(navigator.language));
    setReady(true);
  }, [models]);

  useEffect(() => {
    if (!ready) return;
    const p = new URLSearchParams();
    if (w.in !== DEFAULTS.in) p.set("in", String(w.in));
    if (w.out !== DEFAULTS.out) p.set("out", String(w.out));
    if (w.rpd !== DEFAULTS.rpd) p.set("rpd", String(w.rpd));
    if (w.cache) p.set("cache", String(w.cache));
    if (w.batch) p.set("batch", "1");
    if (unit !== "tokens") p.set("u", unit);
    if (mine !== featured[0]) p.set("m", mine);
    if (cur !== "USD") p.set("cur", cur);
    if (compare.length) p.set("cmp", compare.join(","));
    // Keep commas readable in shared links; model ids never contain other reserved characters.
    const qs = p.toString().replace(/%2C/g, ",").replace(/%2F/g, "/");
    window.history.replaceState(null, "", qs ? `?${qs}` : window.location.pathname);
  }, [w, unit, mine, cur, compare, ready, featured]);

  function chooseCurrency(c: Currency) {
    setCur(c);
    try {
      window.localStorage.setItem(CUR_KEY, c);
    } catch {
      // Storage can be blocked; the choice still applies to this visit.
    }
  }

  const set = (patch: Partial<W>) => setW((s) => ({ ...s, ...patch }));
  const activeScenario = SCENARIOS.find((s) => {
    const sw = scenarioWorkload(s);
    return sw.in === w.in && sw.out === w.out && sw.rpd === w.rpd && sw.cache === w.cache && sw.batch === w.batch;
  });
  const oneOff = Boolean(activeScenario?.oneOff);

  function loadScenario(s: Scenario) {
    setW(scenarioWorkload(s));
    setUnit("words");
    topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  const workload: Workload = { inputTokens: w.in, outputTokens: w.out, requestsPerDay: w.rpd, cachedShare: w.cache / 100, batch: w.batch };
  const providerName = useMemo(() => new Map(providers.map((p) => [p.slug, p.name])), [providers]);
  const featuredSet = useMemo(() => new Set(featured), [featured]);
  const popularModels = useMemo(() => featured.map((id) => models.find((m) => m.id === id)).filter((m): m is Model => Boolean(m)), [featured, models]);

  const priced: Priced[] = useMemo(
    () => models.filter((m) => !m.contextWindow || m.contextWindow >= w.in).map((m) => ({ m, c: costFor(m, workload) })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [models, w],
  );

  const byMonthly = (a: Priced, b: Priced) => a.c.perMonth - b.c.perMonth;
  const highlights = useMemo(() => {
    const sorted = [...priced].sort(byMonthly);
    return [
      { title: "Cheapest overall", tone: "bg-mint-soft text-mint", pick: sorted[0] },
      { title: "Cheapest popular model", tone: "bg-gold-soft text-amber", pick: sorted.find((r) => featuredSet.has(r.m.id)) },
      { title: "Cheapest with reasoning", tone: "bg-violet-soft text-[#6D3FE0]", pick: sorted.find((r) => r.m.features.reasoning) },
    ];
  }, [priced, featuredSet]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = priced
      .filter(({ m }) => picked.size === 0 || picked.has(m.provider))
      .filter(({ m }) => [...feats].every((f) => m.features[f]))
      .filter(({ m }) => !popularOnly || featuredSet.has(m.id))
      .filter(({ m }) => !q || m.name.toLowerCase().includes(q) || m.model.includes(q) || (providerName.get(m.provider) ?? "").toLowerCase().includes(q));
    const cmp: Record<Sort, (a: Priced, b: Priced) => number> = {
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
  const unitInfo = UNITS.find((u) => u.id === unit)!;
  const scale = tokensPer(unit);
  const unitSuffix = unit === "tokens" ? undefined : unitInfo.label.toLowerCase();

  function toggle<T>(s: Set<T>, v: T): Set<T> {
    const n = new Set(s);
    if (n.has(v)) n.delete(v);
    else n.add(v);
    return n;
  }

  function toggleCompare(id: string) {
    setCompare((c) => (c.includes(id) ? c.filter((x) => x !== id) : c.length >= 3 ? c : [...c, id]));
  }

  function pickModel(id: string) {
    setMine(id);
    mineRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  const periodLabel = oneOff ? " total" : "/mo";

  return (
    <MotionConfig reducedMotion="user">
      {/* 1. Workload */}
      <section
        ref={topRef}
        aria-labelledby="workload-title"
        className="relative -mt-28 scroll-mt-4 rounded-2xl border border-rule bg-paper p-5 shadow-[0_20px_50px_-20px_rgba(27,31,75,0.35)] sm:-mt-32 sm:p-7"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="workload-title" className="text-[1.25rem] font-[700]">
            1. Describe your usage
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <div role="radiogroup" aria-label="Measure text in" className="inline-flex rounded-xl border border-rule bg-canvas p-0.5">
              {UNITS.map((u) => (
                <button
                  key={u.id}
                  type="button"
                  role="radio"
                  aria-checked={unit === u.id}
                  title={u.hint}
                  onClick={() => setUnit(u.id)}
                  className={`rounded-[10px] px-2.5 py-1 text-[0.8125rem] font-[600] transition-colors ${unit === u.id ? "bg-ink text-white" : "text-slate hover:text-ink"}`}
                >
                  {u.label}
                </button>
              ))}
            </div>
            <label className="sr-only" htmlFor="currency">
              Currency
            </label>
            <select
              id="currency"
              value={cur}
              onChange={(e) => chooseCurrency(e.target.value as Currency)}
              title={`Exchange rates from ${fxDate}`}
              className="rounded-xl border border-rule bg-canvas px-2.5 py-1.5 text-[0.8125rem] font-[600]"
            >
              {CURRENCIES.map((c) => (
                <option key={c} value={c}>
                  {c}: {currencyName(c)}
                </option>
              ))}
            </select>
          </div>
        </div>

        <p className="mt-3 text-[0.875rem] text-slate">Start from an everyday example, or type your own numbers below.</p>
        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6" role="group" aria-label="Examples">
          {SCENARIOS.map((s) => (
            <button
              key={s.id}
              type="button"
              aria-pressed={activeScenario?.id === s.id}
              onClick={() => loadScenario(s)}
              className={`rounded-xl border px-3 py-2 text-left transition-colors ${
                activeScenario?.id === s.id ? "border-blue bg-blue-soft" : "border-rule bg-paper hover:border-blue"
              }`}
            >
              <span className="block text-[0.875rem] font-[650] leading-snug">
                <span aria-hidden="true">{s.emoji} </span>
                {s.title}
              </span>
              <span className="mt-0.5 block text-[0.75rem] text-slate">{s.who}</span>
            </button>
          ))}
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Field
            id="f-in"
            label="Input size"
            help="sent per request"
            value={fromTokens(w.in, unit)}
            onChange={(n) => set({ in: toTokens(n, unit) })}
            max={Math.round(200000 / scale)}
            step={unit === "pages" ? 1 : Math.max(1, Math.round(500 / scale))}
            suffix={unitSuffix}
          />
          <Field
            id="f-out"
            label="Output size"
            help="written per request"
            value={fromTokens(w.out, unit)}
            onChange={(n) => set({ out: toTokens(n, unit) })}
            max={Math.round(20000 / scale)}
            step={unit === "pages" ? 1 : Math.max(1, Math.round(50 / scale))}
            suffix={unitSuffix}
          />
          <Field id="f-rpd" label="Requests" help="per day" value={w.rpd} onChange={(n) => set({ rpd: Math.round(n) })} max={100000} step={100} />
          <Field id="f-cache" label="Cached input" help="repeated text" value={w.cache} onChange={(n) => set({ cache: Math.min(100, n) })} max={100} step={5} suffix="%" />
        </div>
        {unit !== "tokens" && (
          <p className="mt-2 text-[0.8125rem] text-slate">
            {unitInfo.hint}. That&apos;s {w.in.toLocaleString("en-US")} tokens in and {w.out.toLocaleString("en-US")} tokens out per request.
          </p>
        )}
        {oneOff && <p className="mt-2 rounded-lg bg-gold-soft px-3 py-2 text-[0.875rem] text-amber">This is a one-off job, so the costs below are the total for the whole job.</p>}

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

      {/* 2. Your model + quick answers */}
      <section ref={mineRef} aria-labelledby="mine-title" className="mt-8 scroll-mt-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="mine-title" className="text-[1.25rem] font-[700]">
            2. See your cost
          </h2>
          <ShareButton title="My AI API cost estimate" text={`What ${models.find((x) => x.id === mine)?.name ?? "this model"} would cost for my workload, compared with every other model:`} />
        </div>
        <div className="mt-3 grid gap-4 lg:grid-cols-[1.7fr_1fr]">
          <YourModel
            all={models}
            priced={priced}
            selectedId={mine}
            onSelect={setMine}
            cur={cur}
            inTokens={w.in}
            outTokens={w.out}
            requestsPerDay={w.rpd}
            oneOff={oneOff}
            providerName={providerName}
            featured={featured}
            onCompare={toggleCompare}
            comparing={compare.includes(mine)}
          />
          <div className="grid gap-3">
            {highlights.map(({ title, tone, pick }) => (
              <div key={title} className="rounded-2xl border border-rule bg-paper p-4">
                <p className={`inline-block rounded-full px-2.5 py-0.5 text-[0.75rem] font-[650] ${tone}`}>{title}</p>
                {pick ? (
                  <div className="mt-2 flex items-end justify-between gap-3">
                    <div className="min-w-0">
                      <button type="button" onClick={() => setMine(pick.m.id)} className="flex max-w-full items-center gap-2 text-left font-[650] hover:text-blue hover:underline" title="Set as my model">
                        <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full" style={{ background: providerColor(pick.m.provider) }} />
                        <span className="truncate">{pick.m.name}</span>
                      </button>
                      <p className="pl-[1.125rem] text-[0.8125rem] text-slate">{providerName.get(pick.m.provider)}</p>
                    </div>
                    <p className="shrink-0 text-[1.375rem] font-[750] tracking-[-0.02em]">
                      <AnimatedUsd value={oneOff ? pick.c.perRequest : pick.c.perMonth} cur={cur} />
                      <span className="text-[0.8125rem] font-[500] text-slate">{periodLabel}</span>
                    </p>
                  </div>
                ) : (
                  <p className="mt-2 text-slate">No model fits this prompt size.</p>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Compare all */}
      <section aria-labelledby="results-title" className="mt-12">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="results-title" className="text-[1.25rem] font-[700]">
              3. Compare every model
            </h2>
            <p className="mt-1 text-[0.875rem] text-slate">
              {rows.length} of {priced.length} models.{view === "list" ? " Click a row for the full breakdown." : " Click a column heading to sort."}
              {hidden > 0 && ` ${hidden} more can't take a prompt this long.`}
            </p>
          </div>
          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            <div role="radiogroup" aria-label="View" className="inline-flex rounded-xl border border-rule bg-paper p-0.5">
              {(["list", "table"] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  role="radio"
                  aria-checked={view === v}
                  onClick={() => setView(v)}
                  className={`rounded-[10px] px-3 py-1.5 text-[0.875rem] font-[600] capitalize ${view === v ? "bg-ink text-white" : "text-slate hover:text-ink"}`}
                >
                  {v}
                </button>
              ))}
            </div>
            <label className="min-w-0 flex-1 sm:w-52 sm:flex-none">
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
              <span className="sr-only">Sort by</span>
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
              <Chip
                key={p.slug}
                on={picked.has(p.slug)}
                color={providerColor(p.slug)}
                onClick={() => {
                  setPicked((s) => toggle(s, p.slug));
                  setLimit(PAGE);
                }}
              >
                {p.name}
              </Chip>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Must support">
            <Chip
              on={popularOnly}
              onClick={() => {
                setPopularOnly((v) => !v);
                setLimit(PAGE);
              }}
            >
              ★ Popular only
            </Chip>
            {FEATURES.map((f) => (
              <Chip
                key={f.id}
                on={feats.has(f.id)}
                onClick={() => {
                  setFeats((s) => toggle(s, f.id));
                  setLimit(PAGE);
                }}
              >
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
        ) : view === "table" ? (
          <div className="mt-5 overflow-x-auto rounded-2xl border border-rule bg-paper">
            <table className="w-full min-w-[760px] border-collapse text-left text-[0.9375rem]">
              <caption className="sr-only">Cost of your workload on each model. Click a column heading to sort.</caption>
              <thead className="bg-canvas/70 text-[0.8125rem] text-slate">
                <tr>
                  <th scope="col" className="px-4 py-3 font-[600]">
                    Model
                  </th>
                  {(
                    [
                      ["monthly", oneOff ? "Total" : "Per month"],
                      [null, "Per day"],
                      [null, "Per request"],
                      ["input", "Input /1M"],
                      ["output", "Output /1M"],
                      ["context", "Context"],
                    ] as [Sort | null, string][]
                  ).map(([key, label]) => (
                    <th
                      key={label}
                      scope="col"
                      aria-sort={key && sort === key ? (key === "context" ? "descending" : "ascending") : undefined}
                      className="px-4 py-3 text-right font-[600]"
                    >
                      {key ? (
                        <button type="button" onClick={() => setSort(key)} className={`hover:text-ink ${sort === key ? "text-ink underline underline-offset-4" : ""}`}>
                          {label}
                        </button>
                      ) : (
                        label
                      )}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-rule">
                {shown.map(({ m, c }) => (
                  <tr key={m.id} className={`hover:bg-canvas/60 ${m.id === mine ? "bg-blue-soft/50" : ""}`}>
                    <th scope="row" className="px-4 py-2.5 font-[600]">
                      <button type="button" onClick={() => pickModel(m.id)} className="flex items-center gap-2 text-left hover:text-blue" title="Set as my model">
                        <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full" style={{ background: providerColor(m.provider) }} />
                        {m.name}
                        {m.id === cheapestId && <span className="rounded-md bg-mint-soft px-1.5 text-[0.6875rem] text-mint">Cheapest</span>}
                      </button>
                      <span className="block pl-[1.125rem] text-[0.75rem] font-[450] text-slate">{providerName.get(m.provider)}</span>
                    </th>
                    <td className="px-4 py-2.5 text-right font-[700]">{money(oneOff ? c.perRequest : c.perMonth, cur)}</td>
                    <td className="px-4 py-2.5 text-right">{money(c.perDay, cur)}</td>
                    <td className="px-4 py-2.5 text-right">{money(c.perRequest, cur)}</td>
                    <td className="px-4 py-2.5 text-right text-slate">{perM(m.price.input)}</td>
                    <td className="px-4 py-2.5 text-right text-slate">{perM(m.price.output)}</td>
                    <td className="px-4 py-2.5 text-right text-slate">{tokens(m.contextWindow)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <LayoutGroup>
            <ol className="mt-5 overflow-hidden rounded-2xl border border-rule bg-paper">
              {shown.map(({ m, c }) => {
                const isOpen = open === m.id;
                const color = providerColor(m.provider);
                return (
                  <motion.li key={m.id} layout={shown.length <= 40 ? "position" : false} transition={{ type: "spring", stiffness: 500, damping: 40 }} className="border-b border-rule last:border-b-0">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpen(isOpen ? null : m.id)}
                      className={`grid w-full grid-cols-[1fr_auto] items-center gap-x-5 gap-y-2 px-4 py-3 text-left transition-colors hover:bg-canvas/70 sm:grid-cols-[minmax(0,17rem)_1fr_10.5rem_1.25rem] sm:px-5 ${isOpen ? "bg-canvas/70" : ""} ${m.id === mine ? "shadow-[inset_3px_0_0_var(--color-blue)]" : ""}`}
                    >
                      <span className="min-w-0">
                        <span className="flex items-center gap-2">
                          <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full" style={{ background: color }} />
                          <span className="truncate font-[650]">{m.name}</span>
                          {featuredSet.has(m.id) && (
                            <span className="shrink-0 text-[0.75rem] text-amber" title="Popular model">
                              ★
                            </span>
                          )}
                          {m.id === mine && <span className="shrink-0 rounded-md bg-blue-soft px-1.5 text-[0.6875rem] font-[650] text-blue">Your model</span>}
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
                          <AnimatedUsd value={oneOff ? c.perRequest : c.perMonth} cur={cur} />
                          <span className="text-[0.8125rem] font-[500] text-slate">{periodLabel}</span>
                        </span>
                        <span className="block text-[0.8125rem] text-slate">
                          {m.id === cheapestId && <span className="mr-1.5 rounded-md bg-mint-soft px-1.5 py-px font-[600] text-mint">Cheapest</span>}
                          {c.longContext && <span className="mr-1.5 rounded-md bg-amber-soft px-1.5 py-px text-amber">long prompt rate</span>}
                          {!oneOff && `${money(c.perRequest, cur)}/req`}
                        </span>
                      </span>
                      <span aria-hidden="true" className={`hidden text-slate transition-transform sm:block ${isOpen ? "rotate-90" : ""}`}>
                        ›
                      </span>
                    </button>
                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.25, ease: "easeOut" }} className="overflow-hidden">
                          <Breakdown
                            m={m}
                            c={c}
                            cur={cur}
                            providerName={providerName.get(m.provider) ?? m.provider}
                            comparing={compare.includes(m.id)}
                            compareFull={compare.length >= 3}
                            onCompare={() => toggleCompare(m.id)}
                            onPick={() => pickModel(m.id)}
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
          <button type="button" onClick={() => setLimit(rows.length)} className="mt-4 w-full rounded-xl border border-ink bg-paper px-4 py-2.5 font-[650] hover:bg-canvas sm:w-auto">
            Show all {rows.length} models
          </button>
        )}
        <p className="mt-3 text-[0.8125rem] text-slate">
          Rates are in US dollars per 1 million tokens. Other currencies use {fxDate} exchange rates from the European Central Bank.
        </p>
      </section>

      <Scenarios popular={popularModels} cur={cur} onLoad={loadScenario} />

      <CompareTray
        items={compare.map((id) => priced.find((r) => r.m.id === id)).filter((x): x is Priced => Boolean(x))}
        providerName={providerName}
        cur={cur}
        onRemove={(id) => setCompare((c) => c.filter((x) => x !== id))}
        onClear={() => setCompare([])}
      />
    </MotionConfig>
  );
}
