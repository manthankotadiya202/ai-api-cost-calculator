"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { estimateTokens } from "@/lib/cost";

export interface PricedModel {
  id: string;
  name: string;
  provider: string;
  providerName: string;
  color: string;
  href: string;
  input: number;
  output: number;
}

type Encoder = { encode: (t: string) => number[] };
let encoderPromise: Promise<Encoder> | null = null;
function loadEncoder(): Promise<Encoder> {
  // OpenAI's o200k tokenizer (GPT-4o and newer), loaded only when someone types.
  encoderPromise ??= Promise.all([import("js-tiktoken/lite"), import("js-tiktoken/ranks/o200k_base")]).then(
    ([{ Tiktoken }, ranks]) => new Tiktoken(ranks.default),
  );
  return encoderPromise;
}

const fmt = (n: number) => n.toLocaleString("en-US");
function money(n: number): string {
  if (n === 0) return "$0";
  if (n < 0.0001) return "<$0.0001";
  return `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: n < 0.01 ? 4 : n < 1 ? 3 : 2 })}`;
}

export function TokenCounterTool({ models }: { models: PricedModel[] }) {
  const [text, setText] = useState("");
  const [reply, setReply] = useState(0);
  const [exact, setExact] = useState<number | null>(null);
  const [counting, setCounting] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (timer.current) clearTimeout(timer.current);
    if (!text) {
      setExact(null);
      return;
    }
    setCounting(true);
    timer.current = setTimeout(async () => {
      try {
        const enc = await loadEncoder();
        setExact(enc.encode(text).length);
      } catch {
        setExact(null);
      } finally {
        setCounting(false);
      }
    }, 250);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [text]);

  const chars = text.length;
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  const tokens = exact ?? estimateTokens(text);
  const rows = models
    .map((m) => ({ m, cost: (tokens / 1e6) * m.input + (reply / 1e6) * m.output }))
    .sort((a, b) => a.cost - b.cost);

  return (
    <div className="grid gap-6 lg:grid-cols-[1.15fr_1fr]">
      <section aria-labelledby="text-title" className="rounded-2xl border border-rule bg-paper p-5">
        <div className="flex items-baseline justify-between gap-3">
          <h2 id="text-title" className="text-[1.125rem] font-[700]">
            Your text
          </h2>
          {text && (
            <button type="button" onClick={() => setText("")} className="text-[0.875rem] font-[600] text-blue hover:underline">
              Clear
            </button>
          )}
        </div>
        <label htmlFor="tc-text" className="mt-1 block text-[0.875rem] text-slate">
          Paste a prompt, document or chat. It is counted in your browser and never sent anywhere.
        </label>
        <textarea
          id="tc-text"
          rows={12}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste or type here…"
          className="mt-2 w-full resize-y rounded-xl border border-rule bg-canvas p-3 text-[0.9375rem] leading-relaxed"
        />
        <dl className="mt-3 grid grid-cols-3 gap-3" aria-live="polite">
          <div className="rounded-xl bg-blue-soft p-3">
            <dt className="text-[0.8125rem] font-[600] text-slate">Tokens</dt>
            <dd className="text-[1.5rem] font-[800] tabular-nums tracking-[-0.02em]">{fmt(tokens)}</dd>
            <dd className="text-[0.75rem] text-slate">{!text ? " " : counting && exact === null ? "counting…" : exact !== null ? "exact for OpenAI" : "estimate"}</dd>
          </div>
          <div className="rounded-xl bg-canvas p-3">
            <dt className="text-[0.8125rem] font-[600] text-slate">Words</dt>
            <dd className="text-[1.5rem] font-[800] tabular-nums tracking-[-0.02em]">{fmt(words)}</dd>
          </div>
          <div className="rounded-xl bg-canvas p-3">
            <dt className="text-[0.8125rem] font-[600] text-slate">Characters</dt>
            <dd className="text-[1.5rem] font-[800] tabular-nums tracking-[-0.02em]">{fmt(chars)}</dd>
          </div>
        </dl>
        <p className="mt-2 text-[0.8125rem] text-slate">
          Exact counts use OpenAI&apos;s current tokenizer. Claude, Gemini and other models split text differently and often count 10–30% more tokens.
        </p>
      </section>

      <section aria-labelledby="cost-title" className="rounded-2xl border border-rule bg-paper p-5">
        <h2 id="cost-title" className="text-[1.125rem] font-[700]">
          What it costs to send
        </h2>
        <label className="mt-2 flex flex-wrap items-center gap-2 text-[0.9375rem]">
          Expected reply length
          <input
            type="number"
            min={0}
            step={50}
            value={reply}
            onChange={(e) => setReply(Math.max(0, Number(e.target.value) || 0))}
            className="w-28 rounded-lg border border-rule bg-canvas px-2.5 py-1.5 tabular-nums"
          />
          <span className="text-slate">tokens</span>
        </label>
        <div className="mt-3 overflow-hidden rounded-xl border border-rule">
          <table className="w-full text-left text-[0.9375rem]">
            <thead className="bg-canvas text-[0.8125rem] text-slate">
              <tr>
                <th scope="col" className="px-3 py-2 font-[600]">Model</th>
                <th scope="col" className="px-3 py-2 text-right font-[600]">Once</th>
                <th scope="col" className="px-3 py-2 text-right font-[600]">× 1,000</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rule">
              {rows.map(({ m, cost }) => (
                <tr key={m.id}>
                  <th scope="row" className="px-3 py-2 font-[550]">
                    <Link href={m.href} className="inline-flex items-center gap-2 hover:text-blue">
                      <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full" style={{ background: m.color }} />
                      {m.name}
                    </Link>
                  </th>
                  <td className="px-3 py-2 text-right tabular-nums">{money(cost)}</td>
                  <td className="px-3 py-2 text-right tabular-nums text-slate">{money(cost * 1000)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Link
          href={`/?in=${Math.max(tokens, 1)}&out=${Math.max(reply, 1)}&rpd=1000`}
          className="mt-4 inline-block rounded-xl bg-blue px-4 py-2.5 font-[650] text-white hover:brightness-110"
        >
          Price a full workload with this →
        </Link>
      </section>
    </div>
  );
}
