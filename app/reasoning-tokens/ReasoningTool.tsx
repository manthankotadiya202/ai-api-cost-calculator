"use client";

import Link from "next/link";
import { useId, useMemo, useState } from "react";
import { Field, money } from "@/components/tools/Field";
import { perM } from "@/lib/format";
import { breakEvenThinking, reasoningCost, type ReasoningCost } from "@/lib/reasoning-cost";
import { asModel, type ToolModel } from "@/lib/tool-models";

interface Shared {
  inputTokens: number;
  answerTokens: number;
  requestsPerMonth: number;
}

const PRESETS: { label: string; shared: Shared; thinking: [number, number] }[] = [
  { label: "Coding question", shared: { inputTokens: 6_000, answerTokens: 800, requestsPerMonth: 3_000 }, thinking: [3_000, 12_000] },
  { label: "Support reply", shared: { inputTokens: 2_500, answerTokens: 300, requestsPerMonth: 20_000 }, thinking: [800, 4_000] },
  { label: "Math or logic task", shared: { inputTokens: 500, answerTokens: 400, requestsPerMonth: 1_000 }, thinking: [8_000, 30_000] },
];

const tokens = (n: number) => (n === Infinity ? "any number of" : Math.round(n).toLocaleString("en-US"));
const pct = (n: number) => `${Math.round(n * 100)}%`;

function ModelPick({ label, models, value, onChange }: { label: string; models: ToolModel[]; value: string; onChange: (id: string) => void }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="block text-[0.875rem] font-[650]">
        {label}
      </label>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className="mt-1 w-full rounded-xl border border-rule bg-canvas px-3 py-2 font-[550]">
        {models.map((m) => (
          <option key={m.id} value={m.id}>
            {m.name} ({m.providerName})
          </option>
        ))}
      </select>
    </div>
  );
}

function Result({ tag, m, c, thinkingTokens }: { tag: string; m: ToolModel; c: ReasoningCost; thinkingTokens: number }) {
  const parts = [
    { label: "Input", v: c.input, cls: "bg-blue" },
    { label: "Visible answer", v: c.answer, cls: "bg-mint" },
    { label: "Thinking", v: c.thinking, cls: "bg-gold" },
  ];
  return (
    <li className="rounded-xl border border-rule p-4">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <Link href={m.href} className="inline-flex min-w-0 items-center gap-2 font-[650] hover:text-blue">
          <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full" style={{ background: m.color }} />
          <span className="text-slate">{tag}</span> <span className="truncate">{m.name}</span>
        </Link>
        <span className="text-[0.8125rem] text-slate tabular-nums">{perM(c.outputPrice)} per 1M output{c.longContext ? " (long-context rate)" : ""}</span>
      </div>
      <p className="mt-2 text-[1.75rem] font-[800] tabular-nums tracking-[-0.03em]">
        {money(c.perMonth)}
        <span className="text-[0.9375rem] font-[600] text-slate"> a month</span>
      </p>
      <p className="text-[0.875rem] text-slate">
        {money(c.perRequest)} per request · thinking is <strong className="text-ink">{pct(c.thinkingShare)}</strong> of the bill
        {thinkingTokens > 0 && ` (${tokens(thinkingTokens)} tokens)`}
      </p>
      <div className="mt-3 flex h-3 overflow-hidden rounded-full bg-canvas" aria-hidden="true">
        {parts.map((p) => (
          <span key={p.label} className={p.cls} style={{ width: `${c.perRequest > 0 ? (p.v / c.perRequest) * 100 : 0}%` }} />
        ))}
      </div>
      <dl className="mt-2 grid grid-cols-3 gap-2 text-[0.8125rem]">
        {parts.map((p) => (
          <div key={p.label}>
            <dt className="flex items-center gap-1.5 text-slate">
              <span aria-hidden="true" className={`size-2 shrink-0 rounded-full ${p.cls}`} />
              {p.label}
            </dt>
            <dd className="font-[650] tabular-nums">{money(p.v)}</dd>
          </div>
        ))}
      </dl>
    </li>
  );
}

export function ReasoningTool({ models, defaults }: { models: ToolModel[]; defaults: [string, string] }) {
  const [shared, setShared] = useState<Shared>(PRESETS[0].shared);
  const [ids, setIds] = useState<[string, string]>(defaults);
  const [thinking, setThinking] = useState<[number, number]>(PRESETS[0].thinking);
  const set = (k: keyof Shared) => (v: number) => setShared((s) => ({ ...s, [k]: v }));

  const r = useMemo(() => {
    const pick = (id: string) => models.find((m) => m.id === id) ?? models[0];
    const a = pick(ids[0]);
    const b = pick(ids[1]);
    const ca = reasoningCost(asModel(a), { ...shared, thinkingTokens: thinking[0] });
    const cb = reasoningCost(asModel(b), { ...shared, thinkingTokens: thinking[1] });
    return {
      a,
      b,
      ca,
      cb,
      // How much each model could think and still match the other's cost per request.
      aMax: breakEvenThinking(asModel(a), shared, cb.perRequest),
      bMax: breakEvenThinking(asModel(b), shared, ca.perRequest),
    };
  }, [models, ids, shared, thinking]);

  const cheaper = r.ca.perRequest <= r.cb.perRequest ? "A" : "B";
  const diff = Math.abs(r.ca.perMonth - r.cb.perMonth);
  const ratio = Math.min(r.ca.perRequest, r.cb.perRequest) > 0 ? Math.max(r.ca.perRequest, r.cb.perRequest) / Math.min(r.ca.perRequest, r.cb.perRequest) : 1;
  const listA = r.a.price.output < r.b.price.output;
  const listB = r.b.price.output < r.a.price.output;
  const reversed = (listA && cheaper === "B") || (listB && cheaper === "A");
  const same = r.ca.perRequest === r.cb.perRequest;

  const breakEven = (tag: string, name: string, max: number | null, other: string) =>
    max === null
      ? `Even with no thinking at all, ${tag.replace("Model", "model")} (${name}) costs more than ${other}.`
      : `${tag} (${name}) can think up to ${tokens(max)} tokens per request and still cost no more than ${other}.`;

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[0.85fr_1.15fr]">
      <section aria-labelledby="r-in" className="min-w-0 rounded-2xl border border-rule bg-paper p-5">
        <h2 id="r-in" className="text-[1.125rem] font-[700]">
          1. One request
        </h2>
        <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Examples">
          {PRESETS.map((p) => {
            const on = p.thinking[0] === thinking[0] && p.thinking[1] === thinking[1] && (Object.keys(p.shared) as (keyof Shared)[]).every((k) => p.shared[k] === shared[k]);
            return (
              <button
                key={p.label}
                type="button"
                aria-pressed={on}
                onClick={() => {
                  setShared(p.shared);
                  setThinking(p.thinking);
                }}
                className={`rounded-full border px-3 py-1.5 text-[0.8125rem] font-[650] ${on ? "border-blue bg-blue-soft text-blue" : "border-rule bg-canvas hover:border-blue"}`}
              >
                {p.label}
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-[0.75rem] text-slate">Examples only. For real numbers, copy the token counts from your own API responses (see below).</p>
        <div className="mt-3 grid gap-3 sm:grid-cols-3 lg:grid-cols-1">
          <Field label="Input" hint="Prompt, instructions and context" suffix="tokens" value={shared.inputTokens} onChange={set("inputTokens")} max={2_000_000} step={100} />
          <Field label="Visible answer" hint="Output tokens minus thinking tokens" suffix="tokens" value={shared.answerTokens} onChange={set("answerTokens")} max={500_000} step={50} />
          <Field label="Requests" suffix="a month" value={shared.requestsPerMonth} onChange={set("requestsPerMonth")} max={100_000_000} step={100} />
        </div>

        <h2 className="mt-6 text-[1.125rem] font-[700]">2. Two models and how much each one thinks</h2>
        <div className="mt-3 space-y-4">
          {(["A", "B"] as const).map((tag, i) => (
            <div key={tag} className="space-y-2 rounded-xl border border-rule p-3">
              <ModelPick label={`Model ${tag}`} models={models} value={ids[i]} onChange={(id) => setIds((s) => (i === 0 ? [id, s[1]] : [s[0], id]))} />
              <Field
                label={`Thinking tokens, model ${tag}`}
                hint="Hidden reasoning per request"
                suffix="tokens"
                value={thinking[i]}
                onChange={(v) => setThinking((s) => (i === 0 ? [v, s[1]] : [s[0], v]))}
                max={2_000_000}
                step={500}
              />
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="r-out" className="min-w-0 rounded-2xl border border-rule bg-paper p-5">
        <h2 id="r-out" className="text-[1.125rem] font-[700]">
          3. What you really pay
        </h2>
        <div className="mt-3 rounded-xl bg-navy p-4 text-white" aria-live="polite">
          {same ? (
            <p className="text-[1.125rem] font-[700]">Both cost the same: {money(r.ca.perMonth)} a month.</p>
          ) : (
            <>
              <p className="text-[1.125rem] font-[700]">
                {`Model ${cheaper} (${cheaper === "A" ? r.a.name : r.b.name}) is cheaper by ${money(diff)} a month.`}
                {ratio >= 1.05 && <span className="text-gold"> The other costs {ratio.toFixed(1)}× as much.</span>}
              </p>
              {reversed && (
                <p className="mt-1 text-[0.9375rem] text-white/85">
                  That&rsquo;s the opposite of what the price list suggests: model {cheaper === "A" ? "B" : "A"} has the lower output price, but its extra thinking costs more than it saves.
                </p>
              )}
            </>
          )}
        </div>
        <ul className="mt-4 space-y-3">
          <Result tag="A" m={r.a} c={r.ca} thinkingTokens={thinking[0]} />
          <Result tag="B" m={r.b} c={r.cb} thinkingTokens={thinking[1]} />
        </ul>
        <div className="mt-4 rounded-xl bg-gold-soft p-4 text-[0.9375rem]">
          <h3 className="font-[700]">Break-even thinking</h3>
          <ul className="mt-1 space-y-1">
            <li>{breakEven("Model A", r.a.name, r.aMax, `model B does with ${tokens(thinking[1])} thinking tokens`)}</li>
            <li>{breakEven("Model B", r.b.name, r.bMax, `model A does with ${tokens(thinking[0])} thinking tokens`)}</li>
          </ul>
        </div>
        <p className="mt-3 text-[0.8125rem] text-slate">
          Standard prices, no prompt caching or batch discount. Thinking is billed at each model&rsquo;s output price, including the long-context rate when your input is above the model&rsquo;s threshold.
        </p>
      </section>
    </div>
  );
}
