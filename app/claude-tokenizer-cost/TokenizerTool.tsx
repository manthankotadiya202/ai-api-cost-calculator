"use client";

import Link from "next/link";
import { useId, useMemo, useState } from "react";
import { Field, money } from "@/components/tools/Field";
import { dateLabel, perM } from "@/lib/format";
import { TOKEN_GROWTH, tokenizerShift } from "@/lib/tokenizer-shift";
import { asModel, type ToolModel } from "@/lib/tool-models";

export type ClaudeModel = Pick<ToolModel, "id" | "name" | "href" | "price" | "longContext"> & { retires?: string };

interface Use {
  inputTokens: number;
  outputTokens: number;
  cachedPct: number;
  requestsPerDay: number;
}

const PRESETS: { label: string; use: Use }[] = [
  { label: "Chatbot", use: { inputTokens: 1_500, outputTokens: 400, cachedPct: 0, requestsPerDay: 1_000 } },
  { label: "Coding agent", use: { inputTokens: 40_000, outputTokens: 2_000, cachedPct: 80, requestsPerDay: 500 } },
  { label: "Document summaries", use: { inputTokens: 8_000, outputTokens: 600, cachedPct: 0, requestsPerDay: 300 } },
];

const LEVELS = [
  { key: "none", label: "Same token count", note: "Best case" },
  { key: "typical", label: "About 30% more tokens", note: "Anthropic's typical figure" },
  { key: "high", label: "35% more tokens", note: "Anthropic's upper figure" },
] as const;

const pct = (n: number) => `${Math.round(n * 100)}%`;

export function TokenizerTool({ olds, news, defaultOld, defaultNew }: { olds: ClaudeModel[]; news: ClaudeModel[]; defaultOld: string; defaultNew: string }) {
  const oldSel = useId();
  const newSel = useId();
  const [oldId, setOldId] = useState(defaultOld);
  const [newId, setNewId] = useState(defaultNew);
  const [use, setUse] = useState<Use>(PRESETS[0].use);
  const set = (k: keyof Use) => (v: number) => setUse((s) => ({ ...s, [k]: v }));

  const o = olds.find((m) => m.id === oldId) ?? olds[0];
  const n = news.find((m) => m.id === newId) ?? news[0];
  const r = useMemo(
    () => tokenizerShift(asModel(o), asModel(n), { inputTokens: use.inputTokens, outputTokens: use.outputTokens, cachedShare: use.cachedPct / 100, requestsPerDay: use.requestsPerDay }),
    [o, n, use],
  );

  const be = r.breakEvenGrowth;
  const verdict =
    r.oldMonthly <= 0
      ? "Enter your usage to compare."
      : be === 0
        ? `${n.name} costs more than ${o.name} even before the extra tokens.`
        : be === Infinity || be > TOKEN_GROWTH.high - 1
          ? `${n.name} stays cheaper even at 35% more tokens.`
          : be > TOKEN_GROWTH.typical - 1
            ? `${n.name} stays cheaper at about 30% more tokens, but not by much. Above ${pct(be)} more tokens it costs more.`
            : `At about 30% more tokens, ${n.name} costs more than ${o.name}. It only saves money if your text grows by less than ${pct(be)}.`;
  const good = r.oldMonthly > 0 && (be === Infinity || be > TOKEN_GROWTH.typical - 1);

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[0.9fr_1.1fr]">
      <section aria-labelledby="tk-in" className="min-w-0 rounded-2xl border border-rule bg-paper p-5">
        <h2 id="tk-in" className="text-[1.125rem] font-[700]">
          1. Your models and usage
        </h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor={oldSel} className="block text-[0.875rem] font-[650]">
              Model you use now
            </label>
            <select id={oldSel} value={o.id} onChange={(e) => setOldId(e.target.value)} className="mt-1 w-full rounded-xl border border-rule bg-canvas px-3 py-2 font-[550]">
              {olds.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor={newSel} className="block text-[0.875rem] font-[650]">
              Model you&rsquo;re moving to
            </label>
            <select id={newSel} value={n.id} onChange={(e) => setNewId(e.target.value)} className="mt-1 w-full rounded-xl border border-rule bg-canvas px-3 py-2 font-[550]">
              {news.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>
        </div>
        {o.retires && (
          <p className="mt-2 text-[0.8125rem] font-[650] text-amber">
            {o.name} shuts down on {dateLabel(o.retires)}.{" "}
            <Link href="/model-shutdowns/" className="underline underline-offset-2">
              Check your other models
            </Link>
          </p>
        )}
        <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Examples">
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
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <Field label="Input per request" hint={`As counted on ${o.name}`} suffix="tokens" value={use.inputTokens} onChange={set("inputTokens")} max={1_000_000} step={100} />
          <Field label="Output per request" hint="Reply plus thinking" suffix="tokens" value={use.outputTokens} onChange={set("outputTokens")} max={128_000} step={50} />
          <Field label="Cached input" hint="Share read from the cache" suffix="%" value={use.cachedPct} onChange={set("cachedPct")} max={100} step={5} />
          <Field label="Requests" suffix="a day" value={use.requestsPerDay} onChange={set("requestsPerDay")} max={10_000_000} step={100} />
        </div>
        <dl className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-canvas p-3 text-[0.8125rem]">
          {[o, n].map((m) => (
            <div key={m.id} className="min-w-0">
              <dt className="text-slate">
                <Link href={m.href} className="underline underline-offset-2">
                  {m.name}
                </Link>
              </dt>
              <dd className="font-[650] tabular-nums">
                {perM(m.price.input)} in · {perM(m.price.output)} out
              </dd>
            </div>
          ))}
        </dl>
        <p className="mt-2 text-[0.75rem] text-slate">Prices per 1M tokens, standard tier. Prices update daily.</p>
      </section>

      <section aria-labelledby="tk-out" className="min-w-0 rounded-2xl border border-rule bg-paper p-5">
        <h2 id="tk-out" className="text-[1.125rem] font-[700]">
          2. What the switch really costs
        </h2>
        <div aria-live="polite">
          <div className={`mt-3 rounded-xl p-4 ${good ? "bg-mint-soft" : "bg-navy text-white"}`}>
            <p className="text-[1.125rem] font-[700]">{verdict}</p>
            {r.oldMonthly > 0 && (
              <p className={`mt-1 text-[0.9375rem] ${good ? "text-slate" : "text-white/85"}`}>
                {o.name} costs you <strong className={good ? "text-ink" : "text-gold"}>{money(r.oldMonthly)}</strong> a month today. At about 30% more tokens, {n.name} costs{" "}
                <strong className={good ? "text-ink" : "text-gold"}>{money(r.newMonthly.typical)}</strong>.
              </p>
            )}
          </div>
          <ul className="mt-3 divide-y divide-rule rounded-xl border border-rule">
            {LEVELS.map((l) => {
              const d = r.diff[l.key];
              return (
                <li key={l.key} className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 px-4 py-3">
                  <span className="min-w-0">
                    <span className="block font-[650]">{l.label}</span>
                    <span className="block text-[0.8125rem] text-slate">{l.note}</span>
                  </span>
                  <span className="text-[0.9375rem] tabular-nums">
                    <strong>{money(r.newMonthly[l.key])}</strong> a month
                    {r.oldMonthly > 0 && Math.abs(d) >= 0.005 && (
                      <span className={`ml-1.5 text-[0.8125rem] font-[650] ${d > 0 ? "text-amber" : "text-mint"}`}>
                        {money(Math.abs(d))} {d > 0 ? "more" : "less"}
                      </span>
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
          {r.oldMonthly > 0 && be > 0 && be !== Infinity && (
            <p className="mt-3 text-[0.9375rem]">
              Break-even: {n.name} is cheaper as long as your text takes less than <strong>{pct(be)}</strong> more tokens than on {o.name}.
            </p>
          )}
        </div>
        <p className="mt-4 text-[0.8125rem] text-slate">
          The extra tokens are applied to input and output alike, since both are text counted by the same tokenizer. Costs are 30 days at standard prices, with long-context rates where a model has them. Newer models may also write longer or shorter replies, so test with your own prompts and the{" "}
          <a href="https://platform.claude.com/docs/en/build-with-claude/token-counting" rel="nofollow noopener" target="_blank" className="underline underline-offset-2">
            token counting API
          </a>
          .
        </p>
      </section>
    </div>
  );
}
