"use client";

import Link from "next/link";
import { useEffect, useId, useMemo, useState } from "react";
import { Field, money } from "@/components/tools/Field";
import { costFor } from "@/lib/cost";
import { dateLabel } from "@/lib/format";
import { daysUntil, findModels, shutdownState, sortShutdowns, type Shutdown } from "@/lib/shutdowns";
import { asModel, type ToolModel } from "@/lib/tool-models";

export type PricedModel = Pick<ToolModel, "name" | "price" | "longContext"> & {
  href?: string;
  /** An announced price change, so the comparison doesn't hide it. */
  change?: { date: string; price: ToolModel["price"] };
};

const EXAMPLES = [
  { label: "GPT-4o app", text: 'const reply = await openai.chat.completions.create({\n  model: "gpt-4o-mini",\n  messages,\n});' },
  { label: "Settings file", text: "CHAT_MODEL=gpt-4.1\nCODE_MODEL=codestral-latest\nWRITER_MODEL=claude-opus-4-5" },
  { label: "Gemini models", text: "gemini-2.5-pro\ngemini-3.7-flash\ngemini-4-carbon" },
];

const STATE = {
  upcoming: { border: "border-amber/60", text: "text-amber" },
  stopped: { border: "border-amber", text: "text-amber" },
  rerouted: { border: "border-blue", text: "text-blue" },
};

export function ShutdownChecker({
  list,
  platforms,
  prices,
  otherDates,
  builtOn,
}: {
  list: Shutdown[];
  platforms: Record<string, string>;
  prices: Record<string, PricedModel>;
  otherDates: Record<string, string>;
  builtOn: string;
}) {
  const id = useId();
  const [text, setText] = useState(EXAMPLES[0].text);
  const [w, setW] = useState({ inputTokens: 1_500, outputTokens: 400, requestsPerDay: 1_000 });
  // Start from the build date so the first render matches the server, then use the real one.
  const [today, setToday] = useState(builtOn);
  useEffect(() => setToday(new Date().toISOString().slice(0, 10)), []);

  const { matches, unlisted } = useMemo(() => {
    const r = findModels(text, list);
    return { matches: sortShutdowns(r.matches, today), unlisted: r.unlisted };
  }, [text, list, today]);

  const monthly = (m: Pick<PricedModel, "price" | "longContext">) => costFor(asModel(m), { ...w, cachedShare: 0, batch: false }).perMonth;
  const priceChange = (m: PricedModel) =>
    m.change && m.change.date > today ? (
      <span className="block text-[0.8125rem] text-amber">
        Price changes on {dateLabel(m.change.date)}: {money(monthly({ price: m.change.price, longContext: m.longContext }))} a month from then
      </span>
    ) : null;
  const set = (k: keyof typeof w) => (v: number) => setW((s) => ({ ...s, [k]: v }));
  const going = (model: string) => list.find((s) => s.ids.includes(model));

  const headline = (s: Shutdown) => {
    const state = shutdownState(s, today);
    if (state === "rerouted") return s.date ? `Answered by another model since ${dateLabel(s.date)}` : "Answered by another model now";
    if (state === "stopped") return `Shut down on ${dateLabel(s.date!)}`;
    const d = daysUntil(s.date!, today);
    return `${s.effect === "reroutes" ? "Switches to another model" : "Shuts down"} on ${dateLabel(s.date!)} (${d} ${d === 1 ? "day" : "days"} left)`;
  };

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[0.9fr_1.1fr]">
      <section aria-labelledby="s-in" className="rounded-2xl border border-rule bg-paper p-5">
        <h2 id="s-in" className="text-[1.125rem] font-[700]">
          1. Paste your code or model names
        </h2>
        <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Examples">
          {EXAMPLES.map((e) => (
            <button
              key={e.label}
              type="button"
              aria-pressed={text === e.text}
              onClick={() => setText(e.text)}
              className={`rounded-full border px-3 py-1.5 text-[0.8125rem] font-[650] ${text === e.text ? "border-blue bg-blue-soft text-blue" : "border-rule bg-canvas hover:border-blue"}`}
            >
              {e.label}
            </button>
          ))}
          {text && (
            <button type="button" onClick={() => setText("")} className="rounded-full border border-rule bg-canvas px-3 py-1.5 text-[0.8125rem] font-[650] hover:border-blue">
              Clear
            </button>
          )}
        </div>
        <label htmlFor={id} className="mt-3 block text-[0.875rem] font-[650]">
          Code, settings or model names
        </label>
        <textarea
          id={id}
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={8}
          spellCheck={false}
          autoCapitalize="none"
          className="mt-1.5 w-full rounded-xl border border-rule bg-canvas p-3 font-mono text-[0.875rem]"
          placeholder="gpt-4o, claude-opus-4-5, gemini-3.7-flash"
        />
        <p className="text-[0.8125rem] text-slate">Checked in your browser. Nothing is uploaded.</p>
        <h3 className="mt-5 font-[700]">Your usage, for the cost comparison</h3>
        <div className="mt-2 grid gap-3 sm:grid-cols-3 lg:grid-cols-1">
          <Field label="Input per request" suffix="tokens" value={w.inputTokens} onChange={set("inputTokens")} max={1_000_000} step={100} />
          <Field label="Reply per request" suffix="tokens" value={w.outputTokens} onChange={set("outputTokens")} max={128_000} step={50} />
          <Field label="Requests" suffix="a day" value={w.requestsPerDay} onChange={set("requestsPerDay")} max={10_000_000} step={100} />
        </div>
      </section>

      <section aria-labelledby="s-out" className="rounded-2xl border border-rule bg-paper p-5">
        <h2 id="s-out" className="text-[1.125rem] font-[700]">
          2. What&rsquo;s affected
        </h2>
        <p className="mt-1 font-[650]" aria-live="polite">
          {matches.length > 0
            ? `${matches.length} ${matches.length === 1 ? "notice" : "notices"} found for your models.`
            : unlisted.length > 0
              ? "None of these models are on our shutdown list."
              : "No model names found yet. Use the exact API name, such as gpt-4o."}
        </p>
        <ul className="mt-3 space-y-3">
          {matches.map((s) => {
            const style = STATE[shutdownState(s, today)];
            const old = s.ids.map((i) => prices[i]).find(Boolean);
            const before = old && monthly(old);
            return (
              <li key={s.source + s.name} className={`rounded-xl border p-4 ${style.border}`}>
                <p className="text-[0.8125rem] text-slate">{platforms[s.source]}</p>
                <h3 className="text-[1.0625rem] font-[700]">{s.name}</h3>
                <p className={`font-[650] ${style.text}`}>{headline(s)}</p>
                {s.note && <p className="text-[0.875rem] text-slate">{s.note}</p>}
                {old && before !== undefined && (
                  <p className="mt-2 text-[0.9375rem]">
                    Your usage on {old.name}: <strong className="tabular-nums">{money(before)}</strong> a month
                    {priceChange(old)}
                  </p>
                )}
                {s.to.length > 0 ? (
                  <ul className="mt-2 divide-y divide-rule rounded-lg bg-canvas px-3">
                    {s.to.map((t) => {
                      const m = prices[t];
                      const after = m && monthly(m);
                      const diff = after !== undefined && before !== undefined ? after - before : undefined;
                      const also = going(t);
                      return (
                        <li key={t} className="flex flex-wrap items-baseline justify-between gap-x-3 py-2">
                          <span className="min-w-0">
                            <span className="text-[0.8125rem] text-slate">{shutdownState(s, today) === "rerouted" ? "Now answered by " : "Suggested: "}</span>
                            {m?.href ? (
                              <Link href={m.href} className="break-all font-mono text-[0.875rem] font-[650] text-blue hover:underline">
                                {t}
                              </Link>
                            ) : (
                              <span className="break-all font-mono text-[0.875rem] font-[650]">{t}</span>
                            )}
                            {m && priceChange(m)}
                            {also && <span className="block text-[0.8125rem] text-slate">Also on this list. Consider a newer model.</span>}
                          </span>
                          {after !== undefined && (
                            <span className="text-[0.9375rem] tabular-nums">
                              <strong>{money(after)}</strong> a month
                              {diff !== undefined && Math.abs(diff) >= 0.005 && (
                                <span className={`ml-1.5 text-[0.8125rem] font-[650] ${diff > 0 ? "text-amber" : "text-mint"}`}>
                                  {money(Math.abs(diff))} {diff > 0 ? "more" : "less"}
                                </span>
                              )}
                            </span>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <p className="mt-2 text-[0.875rem]">
                    The provider names no exact replacement.{" "}
                    <Link href="/which-model/" className="font-[650] text-blue hover:underline">
                      Find one that fits
                    </Link>
                  </p>
                )}
              </li>
            );
          })}
        </ul>
        {unlisted.length > 0 && (
          <div className="mt-4 rounded-xl border border-rule p-4">
            <h3 className="font-[700]">Not on our shutdown list</h3>
            <ul className="mt-1 space-y-1 text-[0.9375rem]">
              {unlisted.map((u) => (
                <li key={u} className="break-all">
                  <span className="font-mono text-[0.875rem]">{u}</span>
                  {otherDates[u] && <span className="text-amber"> (our price data shows an end date of {dateLabel(otherDates[u])})</span>}
                </li>
              ))}
            </ul>
            <p className="mt-2 text-[0.8125rem] text-slate">That isn&rsquo;t a guarantee. Very old versions, misspelled names and cloud platforms such as Azure and Bedrock may not be covered here.</p>
          </div>
        )}
        {matches.length > 0 && (
          <p className="mt-4 text-[0.8125rem] text-slate">
            Costs are 30 days at today&rsquo;s standard prices, with the same token counts on both models. Newer reasoning models can write extra hidden tokens that are billed as output, so test with your own prompts.
          </p>
        )}
      </section>
    </div>
  );
}
