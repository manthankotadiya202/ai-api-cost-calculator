"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Field, Toggle, money } from "@/components/tools/Field";
import { conversationCost, type ConversationSpec } from "@/lib/conversation";
import { DAYS_PER_MONTH } from "@/lib/cost";
import type { Model } from "@/lib/types";

export interface AgentModel extends Model {
  providerName: string;
  color: string;
  href: string;
}

const PRESETS: { id: string; label: string; spec: Omit<ConversationSpec, "caching">; perDay: number }[] = [
  {
    id: "support",
    label: "💬 Support chatbot",
    perDay: 300,
    spec: { systemTokens: 1500, toolTokens: 0, userTokens: 40, replyTokens: 150, turns: 6, toolCallsPerTurn: 0, toolCallTokens: 0, toolResultTokens: 0, retryRate: 0.02 },
  },
  {
    id: "rag",
    label: "📚 Chat with your documents",
    perDay: 200,
    spec: { systemTokens: 800, toolTokens: 300, userTokens: 40, replyTokens: 250, turns: 5, toolCallsPerTurn: 1, toolCallTokens: 40, toolResultTokens: 2500, retryRate: 0.02 },
  },
  {
    id: "agent",
    label: "🤖 Tool-using agent",
    perDay: 100,
    spec: { systemTokens: 2000, toolTokens: 3000, userTokens: 80, replyTokens: 300, turns: 4, toolCallsPerTurn: 5, toolCallTokens: 80, toolResultTokens: 1200, retryRate: 0.05 },
  },
  {
    id: "coding",
    label: "🧑‍💻 Coding agent",
    perDay: 40,
    spec: { systemTokens: 4000, toolTokens: 5000, userTokens: 150, replyTokens: 600, turns: 8, toolCallsPerTurn: 6, toolCallTokens: 150, toolResultTokens: 3000, retryRate: 0.05 },
  },
];

export function AgentTool({ models }: { models: AgentModel[] }) {
  const [preset, setPreset] = useState(PRESETS[2].id);
  const [spec, setSpec] = useState(PRESETS[2].spec);
  const [perDay, setPerDay] = useState(PRESETS[2].perDay);
  const [caching, setCaching] = useState(true);
  const [modelId, setModelId] = useState(models[0]?.id);
  const set = (k: keyof typeof spec) => (v: number) => {
    setPreset("custom");
    setSpec((s) => ({ ...s, [k]: v }));
  };
  const load = (id: string) => {
    const p = PRESETS.find((x) => x.id === id);
    setPreset(id);
    if (p) {
      setSpec(p.spec);
      setPerDay(p.perDay);
    }
  };

  const rows = useMemo(
    () =>
      models
        .map((m) => {
          const c = conversationCost(m, { ...spec, caching });
          return { m, c, month: c.total * perDay * DAYS_PER_MONTH };
        })
        .sort((a, b) => a.month - b.month),
    [models, spec, caching, perDay],
  );
  const sel = rows.find((r) => r.m.id === modelId) ?? rows[0];
  const c = sel.c;
  const multiple = c.naive > 0 ? c.total / c.naive : 1;
  const parts = [
    { label: "New input", v: c.input, cls: "bg-blue" },
    { label: "Cached input", v: c.cached, cls: "bg-sky-300" },
    { label: "Output", v: c.output, cls: "bg-gold" },
  ];

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.05fr]">
      <section aria-labelledby="a-in" className="rounded-2xl border border-rule bg-paper p-5">
        <h2 id="a-in" className="text-[1.125rem] font-[700]">
          1. Describe the chat or agent
        </h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              aria-pressed={preset === p.id}
              onClick={() => load(p.id)}
              className={`rounded-full border px-3 py-1.5 text-[0.875rem] font-[600] ${preset === p.id ? "border-ink bg-ink text-white" : "border-rule bg-paper hover:border-slate"}`}
            >
              {p.label}
            </button>
          ))}
        </div>
        <p className="mt-4 text-[0.8125rem] font-[650] uppercase tracking-wide text-slate">Each conversation (tokens)</p>
        <div className="mt-2 grid grid-cols-2 gap-3">
          <Field label="Instructions" hint="System prompt, every call" value={spec.systemTokens} onChange={set("systemTokens")} step={100} />
          <Field label="Tool definitions" hint="Schemas, every call" value={spec.toolTokens} onChange={set("toolTokens")} step={100} />
          <Field label="User message" value={spec.userTokens} onChange={set("userTokens")} step={10} />
          <Field label="Final reply" value={spec.replyTokens} onChange={set("replyTokens")} step={50} />
          <Field label="Turns" hint="Messages from the user" value={spec.turns} onChange={set("turns")} min={1} />
          <Field label="Tool calls per turn" value={spec.toolCallsPerTurn} onChange={set("toolCallsPerTurn")} />
          <Field label="Tool call size" hint="What the model writes" value={spec.toolCallTokens} onChange={set("toolCallTokens")} step={10} />
          <Field label="Tool result size" hint="What comes back" value={spec.toolResultTokens} onChange={set("toolResultTokens")} step={100} />
          <Field label="Retries" hint="Share of calls that fail" value={Math.round(spec.retryRate * 100)} onChange={(v) => set("retryRate")(v / 100)} max={100} suffix="%" />
          <Field label="Conversations a day" value={perDay} onChange={setPerDay} step={10} />
        </div>
        <div className="mt-3">
          <Toggle label="Prompt caching" hint="Repeated context (instructions, tools, history) read from cache" checked={caching} onChange={setCaching} />
        </div>
      </section>

      <section aria-labelledby="a-out" className="rounded-2xl border border-rule bg-paper p-5" aria-live="polite">
        <h2 id="a-out" className="text-[1.125rem] font-[700]">
          2. What it really costs
        </h2>
        <label className="mt-3 block text-[0.875rem] font-[650]">
          Model
          <select value={sel.m.id} onChange={(e) => setModelId(e.target.value)} className="mt-1 w-full rounded-xl border border-rule bg-canvas px-3 py-2 font-[550]">
            {models.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name} ({m.providerName})
              </option>
            ))}
          </select>
        </label>
        <div className="mt-3 rounded-xl bg-navy p-4 text-white">
          <p className="text-[2.25rem] font-[800] tabular-nums tracking-[-0.03em]">
            {money(sel.month)}
            <span className="text-[1rem] font-[600] text-white/70"> a month</span>
          </p>
          <p className="text-[0.9375rem] text-white/80">
            {money(c.total)} per conversation · {Math.round(c.calls)} model calls ·{" "}
            <strong className="text-gold">{multiple.toFixed(1)}×</strong> a naive one-request-per-message estimate
          </p>
        </div>
        <div className="mt-4" aria-label="Where the money goes">
          <div className="flex h-3 overflow-hidden rounded-full bg-canvas">
            {parts.map((p) => (
              <span key={p.label} className={p.cls} style={{ width: `${c.total > 0 ? (p.v / c.total) * 100 : 0}%` }} />
            ))}
          </div>
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[0.8125rem]">
            {parts.map((p) => (
              <li key={p.label} className="inline-flex items-center gap-1.5">
                <span aria-hidden="true" className={`size-2.5 rounded-full ${p.cls}`} />
                {p.label} {money(p.v)} ({c.total > 0 ? Math.round((p.v / c.total) * 100) : 0}%)
              </li>
            ))}
          </ul>
          <p className="mt-1 text-[0.75rem] text-slate">
            {Math.round(c.freshTokens + c.cachedTokens).toLocaleString("en-US")} input tokens ({Math.round(c.cachedTokens).toLocaleString("en-US")} cached) and{" "}
            {Math.round(c.outputTokens).toLocaleString("en-US")} output tokens per conversation.
          </p>
        </div>
        <h3 className="mt-5 text-[0.9375rem] font-[700]">Same workload on every popular model</h3>
        <div className="mt-2 max-h-[340px] overflow-auto rounded-xl border border-rule">
          <table className="w-full text-left text-[0.9375rem]">
            <tbody className="divide-y divide-rule">
              {rows.map((r) => (
                <tr key={r.m.id} className={r.m.id === sel.m.id ? "bg-blue-soft" : ""}>
                  <th scope="row" className="px-3 py-2 font-[550]">
                    <button type="button" onClick={() => setModelId(r.m.id)} className="inline-flex items-center gap-2 text-left hover:text-blue">
                      <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full" style={{ background: r.m.color }} />
                      {r.m.name}
                    </button>
                  </th>
                  <td className="px-3 py-2 text-right tabular-nums">{money(r.month)}/mo</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-[0.8125rem] text-slate">
          Uses standard prices; long-context surcharges and reasoning tokens are not included, so real bills can be higher.{" "}
          <Link href={`${sel.m.href}`} className="underline underline-offset-2">
            {sel.m.name} prices
          </Link>
        </p>
      </section>
    </div>
  );
}
