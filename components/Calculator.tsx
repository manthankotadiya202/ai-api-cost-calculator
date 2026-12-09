"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { costFor, estimateTokens, type Workload } from "@/lib/cost";
import { perM, usd } from "@/lib/format";
import type { Model } from "@/lib/types";

interface ProviderOption {
  slug: string;
  name: string;
}

const DEFAULTS = { in: 2000, out: 500, rpd: 1000, cache: 0, batch: false };
const PAGE = 25;

function readParams() {
  if (typeof window === "undefined") return DEFAULTS;
  const p = new URLSearchParams(window.location.search);
  const n = (k: string, d: number) => {
    const v = Number(p.get(k));
    return p.has(k) && Number.isFinite(v) && v >= 0 ? v : d;
  };
  return { in: n("in", DEFAULTS.in), out: n("out", DEFAULTS.out), rpd: n("rpd", DEFAULTS.rpd), cache: Math.min(100, n("cache", 0)), batch: p.get("batch") === "1" };
}

function NumberBlank({
  value,
  onChange,
  label,
  width,
  max,
}: {
  value: number;
  onChange: (n: number) => void;
  label: string;
  width: string;
  max?: number;
}) {
  return (
    <input
      type="number"
      inputMode="numeric"
      min={0}
      max={max}
      aria-label={label}
      className="blank"
      style={{ width }}
      value={Number.isFinite(value) ? value : ""}
      onChange={(e) => {
        const v = e.target.value === "" ? 0 : Number(e.target.value);
        onChange(max !== undefined ? Math.min(max, v) : v);
      }}
    />
  );
}

export function Calculator({ models, providers }: { models: Model[]; providers: ProviderOption[] }) {
  const [state, setState] = useState(DEFAULTS);
  const [hydrated, setHydrated] = useState(false);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(PAGE);

  useEffect(() => {
    setState(readParams());
    setHydrated(true);
  }, []);

  // Keep the URL in sync so a workload can be shared as a link.
  useEffect(() => {
    if (!hydrated) return;
    const p = new URLSearchParams();
    if (state.in !== DEFAULTS.in) p.set("in", String(state.in));
    if (state.out !== DEFAULTS.out) p.set("out", String(state.out));
    if (state.rpd !== DEFAULTS.rpd) p.set("rpd", String(state.rpd));
    if (state.cache) p.set("cache", String(state.cache));
    if (state.batch) p.set("batch", "1");
    const qs = p.toString();
    window.history.replaceState(null, "", qs ? `?${qs}` : window.location.pathname);
  }, [state, hydrated]);

  const set = (patch: Partial<typeof DEFAULTS>) => setState((s) => ({ ...s, ...patch }));

  const workload: Workload = {
    inputTokens: state.in,
    outputTokens: state.out,
    requestsPerDay: state.rpd,
    cachedShare: state.cache / 100,
    batch: state.batch,
  };

  const providerName = useMemo(() => new Map(providers.map((p) => [p.slug, p.name])), [providers]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return models
      .filter((m) => picked.size === 0 || picked.has(m.provider))
      .filter((m) => !q || m.name.toLowerCase().includes(q) || m.model.includes(q))
      .filter((m) => !m.contextWindow || m.contextWindow >= state.in)
      .map((m) => ({ m, c: costFor(m, workload) }))
      .sort((a, b) => a.c.perMonth - b.c.perMonth || a.m.name.localeCompare(b.m.name));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [models, picked, query, state]);

  const shown = rows.slice(0, limit);
  const positive = rows.map((r) => r.c.perMonth).filter((v) => v > 0);
  const lo = Math.log10(Math.min(...positive, 1e9));
  const hi = Math.log10(Math.max(...positive, 1e-9));
  const barWidth = (v: number) => {
    if (v <= 0 || hi <= lo) return 6;
    return 6 + 94 * ((Math.log10(v) - lo) / (hi - lo));
  };
  const tooBig = models.length - models.filter((m) => !m.contextWindow || m.contextWindow >= state.in).length;

  function toggle(slug: string) {
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(slug)) next.delete(slug);
      else next.add(slug);
      return next;
    });
    setLimit(PAGE);
  }

  return (
    <div>
      <section aria-label="Your workload" className="rounded-[6px] border border-rule bg-paper px-5 py-6 sm:px-8 sm:py-8">
        <p className="max-w-[34ch] text-[1.5rem] leading-[1.75] tracking-[-0.01em] sm:max-w-none sm:text-[1.75rem]">
          Each request sends{" "}
          <NumberBlank label="Input tokens per request" width="5.2ch" value={state.in} onChange={(n) => set({ in: n })} /> tokens
          and gets back <NumberBlank label="Output tokens per request" width="4.6ch" value={state.out} onChange={(n) => set({ out: n })} />{" "}
          tokens, <NumberBlank label="Requests per day" width="5.8ch" value={state.rpd} onChange={(n) => set({ rpd: n })} /> times a
          day. <NumberBlank label="Percent of input served from cache" width="2.8ch" max={100} value={state.cache} onChange={(n) => set({ cache: n })} />% of the
          input is cached.
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-x-8 gap-y-3 text-[0.9375rem] text-slate">
          <label className="inline-flex cursor-pointer items-center gap-2">
            <input type="checkbox" className="size-4 accent-cobalt" checked={state.batch} onChange={(e) => set({ batch: e.target.checked })} />
            Use batch API prices (results within 24 hours)
          </label>
          <TokenCounter onUse={(n) => set({ in: n })} />
        </div>
      </section>

      <section aria-label="Results" className="mt-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-[1.25rem] font-[650]">Monthly cost, cheapest first</h2>
            <p className="mt-1 text-[0.875rem] text-slate">
              {rows.length} models, 30-day month. Bars use a log scale.
              {tooBig > 0 && ` ${tooBig} hidden because the prompt is larger than their context window.`}
            </p>
          </div>
          <label className="w-full sm:w-64">
            <span className="sr-only">Search models</span>
            <input
              type="search"
              placeholder="Search models"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setLimit(PAGE);
              }}
              className="w-full rounded-[4px] border border-rule bg-paper px-3 py-2 text-[0.9375rem] placeholder:text-slate/70"
            />
          </label>
        </div>

        <fieldset className="mt-4">
          <legend className="sr-only">Filter by provider</legend>
          <div className="flex flex-wrap gap-2">
            {providers.map((p) => {
              const on = picked.has(p.slug);
              return (
                <button
                  key={p.slug}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggle(p.slug)}
                  className={`rounded-full border px-3 py-1 text-[0.875rem] transition-colors ${
                    on ? "border-cobalt bg-cobalt text-white" : "border-rule bg-paper text-ink hover:border-cobalt"
                  }`}
                >
                  {p.name}
                </button>
              );
            })}
            {picked.size > 0 && (
              <button type="button" onClick={() => setPicked(new Set())} className="px-2 text-[0.875rem] text-cobalt underline underline-offset-2">
                Show all providers
              </button>
            )}
          </div>
        </fieldset>

        {rows.length === 0 ? (
          <p className="mt-8 rounded-[6px] border border-dashed border-rule bg-paper p-6 text-slate">
            No model matches. Clear the search or pick another provider.
          </p>
        ) : (
          <ol className="mt-5 divide-y divide-rule border-y border-rule bg-paper">
            {shown.map(({ m, c }, i) => (
              <li key={m.id} className="grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-2 px-4 py-3 sm:grid-cols-[17rem_1fr_14rem] sm:px-5">
                <div className="min-w-0">
                  <Link href={`/models/${m.provider}/${encodeURIComponent(m.model)}/`} className="font-[600] hover:text-cobalt hover:underline">
                    {m.name}
                  </Link>
                  <p className="text-[0.8125rem] text-slate">
                    {providerName.get(m.provider)}, {perM(m.price.input)} in / {perM(m.price.output)} out
                  </p>
                </div>
                <div className="order-3 col-span-2 sm:order-none sm:col-span-1" aria-hidden="true">
                  <div className="h-2.5 rounded-full bg-fog">
                    <div
                      className={`h-2.5 rounded-full ${i === 0 ? "bg-mint" : "bg-cobalt"}`}
                      style={{ width: `${barWidth(c.perMonth)}%` }}
                    />
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-[1.0625rem] font-[650]">
                    {usd(c.perMonth)}
                    <span className="text-[0.8125rem] font-normal text-slate">/mo</span>
                  </p>
                  <p className="text-[0.8125rem] text-slate">
                    {i === 0 && <span className="mr-1.5 rounded bg-mint-soft px-1.5 py-px text-mint">Cheapest</span>}
                    {c.longContext && <span className="mr-1.5 text-amber">long-context rate</span>}
                    {usd(c.perRequest)} per request
                  </p>
                </div>
              </li>
            ))}
          </ol>
        )}
        {rows.length > limit && (
          <button
            type="button"
            onClick={() => setLimit(rows.length)}
            className="mt-4 rounded-[4px] border border-cobalt px-4 py-2 text-[0.9375rem] font-[600] text-cobalt hover:bg-cobalt-soft"
          >
            Show all {rows.length} models
          </button>
        )}
      </section>
    </div>
  );
}

function TokenCounter({ onUse }: { onUse: (n: number) => void }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [exact, setExact] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const estimate = estimateTokens(text);

  async function countExact() {
    setLoading(true);
    try {
      const [{ Tiktoken }, ranks] = await Promise.all([import("js-tiktoken/lite"), import("js-tiktoken/ranks/o200k_base")]);
      const enc = new Tiktoken(ranks.default);
      setExact(enc.encode(text).length);
    } finally {
      setLoading(false);
    }
  }

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="text-cobalt underline underline-offset-2">
        Count tokens in a prompt
      </button>
    );
  }

  return (
    <div className="w-full">
      <label className="block text-ink" htmlFor="prompt-text">
        Paste a typical prompt. It stays in your browser.
      </label>
      <textarea
        id="prompt-text"
        rows={5}
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          setExact(null);
        }}
        className="mt-2 w-full rounded-[4px] border border-rule bg-fog/50 p-3 text-[0.9375rem] text-ink"
      />
      <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-2">
        <span>
          About <strong className="text-ink">{(exact ?? estimate).toLocaleString()}</strong> tokens
          {exact !== null ? " (exact for current OpenAI models)" : " (estimate: 4 characters per token)"}
        </span>
        <button type="button" disabled={!text || loading} onClick={countExact} className="text-cobalt underline underline-offset-2 disabled:opacity-50">
          {loading ? "Counting…" : "Count exactly with the OpenAI tokenizer"}
        </button>
        <button
          type="button"
          disabled={!text}
          onClick={() => onUse(exact ?? estimate)}
          className="rounded-[4px] bg-cobalt px-3 py-1.5 font-[600] text-white disabled:opacity-50"
        >
          Use as input tokens
        </button>
      </div>
      <p className="mt-2 text-[0.8125rem]">Claude and Gemini split text differently and often count 10–30% more tokens.</p>
    </div>
  );
}
