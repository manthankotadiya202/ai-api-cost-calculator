"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Field, Toggle, money } from "@/components/tools/Field";
import { costFor } from "@/lib/cost";
import { countTokens } from "@/lib/tokenizer";
import { asModel, type ToolModel } from "@/lib/tool-models";

const EXAMPLE = {
  system:
    "You are a friendly support assistant for an online plant shop. Answer in 2–4 short sentences. Use the store policies below. If you don't know, say so and offer to connect the customer with a person.\n\nShipping: free over $50, otherwise $6.95. Orders ship in 1–2 business days.\nReturns: 30 days for unused items; plants have a 14-day health guarantee.\nCare questions: give simple watering and light advice for common houseplants.",
  user: "Hi! My monstera's leaves are turning yellow and I bought it 10 days ago. Can I return it?",
  reply:
    "Sorry to hear that! Since you bought it 10 days ago, it's covered by our 14-day plant health guarantee, so you can request a replacement or refund from your order page. Yellow leaves often mean too much water: let the top few centimetres of soil dry out between waterings and keep it in bright, indirect light.",
};

function useTokens(text: string) {
  const [n, setN] = useState(0);
  useEffect(() => {
    let live = true;
    const t = setTimeout(async () => {
      const c = await countTokens(text);
      if (live) setN(c);
    }, 200);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [text]);
  return n;
}

function Box({ id, label, hint, value, onChange, rows, tokens }: { id: string; label: string; hint: string; value: string; onChange: (v: string) => void; rows: number; tokens: number }) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="font-[650]">
          {label}
        </label>
        <span className="text-[0.8125rem] tabular-nums text-slate">{tokens.toLocaleString("en-US")} tokens</span>
      </div>
      <p className="text-[0.8125rem] text-slate">{hint}</p>
      <textarea
        id={id}
        rows={rows}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1.5 w-full rounded-xl border border-rule bg-canvas p-3 text-[0.9375rem] leading-relaxed outline-none focus:border-blue"
      />
    </div>
  );
}

export function PromptCostTool({ models }: { models: ToolModel[] }) {
  const [system, setSystem] = useState(EXAMPLE.system);
  const [user, setUser] = useState(EXAMPLE.user);
  const [reply, setReply] = useState(EXAMPLE.reply);
  const [perDay, setPerDay] = useState(1_000);
  const [cache, setCache] = useState(true);
  const [popular, setPopular] = useState(true);
  const [q, setQ] = useState("");

  const sysT = useTokens(system);
  const userT = useTokens(user);
  const replyT = useTokens(reply);

  const rows = useMemo(() => {
    const input = sysT + userT;
    const share = cache && input > 0 ? sysT / input : 0;
    const needle = q.trim().toLowerCase();
    return models
      .filter((m) => (needle ? `${m.name} ${m.providerName}`.toLowerCase().includes(needle) : popular ? m.popular : true))
      .map((m) => {
        const c = costFor(asModel(m), { inputTokens: input, outputTokens: replyT, cachedShare: m.price.cacheRead !== undefined ? share : 0, batch: false, requestsPerDay: perDay });
        return { m, per: c.perRequest, per1k: c.perRequest * 1000, month: c.perMonth, cached: m.price.cacheRead !== undefined };
      })
      .sort((a, b) => a.per - b.per);
  }, [models, sysT, userT, replyT, perDay, cache, popular, q]);

  const best = rows[0];
  const worst = rows[rows.length - 1];

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.15fr]">
      <section aria-labelledby="your-prompt" className="space-y-4 rounded-2xl border border-rule bg-paper p-5">
        <div className="flex items-baseline justify-between gap-3">
          <h2 id="your-prompt" className="text-[1.125rem] font-[700]">
            Your prompt
          </h2>
          <button
            type="button"
            onClick={() => {
              setSystem("");
              setUser("");
              setReply("");
            }}
            className="text-[0.875rem] font-[600] text-blue hover:underline"
          >
            Clear example
          </button>
        </div>
        <Box id="pc-system" label="Instructions (system prompt)" hint="Sent with every request. This is the part prompt caching discounts." value={system} onChange={setSystem} rows={6} tokens={sysT} />
        <Box id="pc-user" label="A typical user message" hint="Include any document or context you add per request." value={user} onChange={setUser} rows={3} tokens={userT} />
        <Box id="pc-reply" label="A typical reply" hint="Paste a real answer, or write one about the length you expect." value={reply} onChange={setReply} rows={4} tokens={replyT} />
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Requests per day" value={perDay} onChange={setPerDay} step={100} />
          <Toggle label="Cache the instructions" hint="Bill the repeated system prompt at the cached rate, where a model offers one." checked={cache} onChange={setCache} />
        </div>
        <p className="text-[0.8125rem] text-slate">
          Counted in your browser with OpenAI&rsquo;s tokenizer; nothing is sent anywhere. Other providers count a little differently, so treat their numbers as close
          estimates.
        </p>
      </section>

      <section aria-labelledby="pc-results" className="rounded-2xl border border-rule bg-paper p-5">
        <h2 id="pc-results" className="text-[1.125rem] font-[700]">
          What it costs
        </h2>
        {best && (
          <p className="mt-1 text-slate" aria-live="polite">
            {(sysT + userT).toLocaleString("en-US")} tokens in, {replyT.toLocaleString("en-US")} out.{" "}
            {best !== worst && worst.per > 0 && (
              <>
                Cheapest here: <strong className="text-ink">{best.m.name}</strong> at {money(best.per1k)} per 1,000 requests,{" "}
                {Math.max(1, Math.round(worst.per / Math.max(best.per, 1e-12))).toLocaleString("en-US")}× less than {worst.m.name}.
              </>
            )}
          </p>
        )}
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search any model…"
            aria-label="Search models"
            className="min-w-0 flex-1 rounded-full border border-rule bg-canvas px-4 py-2 text-[0.9375rem] outline-none focus:border-blue"
          />
          <label className="flex items-center gap-2 text-[0.875rem] font-[600]">
            <input type="checkbox" checked={popular} onChange={(e) => setPopular(e.target.checked)} className="size-4 accent-blue" />
            Popular models only
          </label>
        </div>
        <div className="mt-3 max-h-[640px] overflow-auto">
          <table className="w-full text-[0.9375rem]">
            <thead className="sticky top-0 bg-paper text-left text-[0.8125rem] text-slate">
              <tr>
                <th className="py-2 pr-2 font-[600]">Model</th>
                <th className="py-2 pr-2 text-right font-[600]">Per request</th>
                <th className="py-2 pr-2 text-right font-[600]">Per 1,000</th>
                <th className="py-2 text-right font-[600]">Per month</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={r.m.id} className={`border-t border-rule ${i === 0 ? "bg-mint-soft" : ""}`}>
                  <td className="py-2 pr-2">
                    <Link href={r.m.href} className="font-[600] hover:underline">
                      {r.m.name}
                    </Link>
                    <span className="block text-[0.75rem] text-slate">
                      {r.m.providerName}
                      {cache && sysT > 0 && !r.cached ? " · no caching price" : ""}
                    </span>
                  </td>
                  <td className="py-2 pr-2 text-right tabular-nums">{money(r.per)}</td>
                  <td className="py-2 pr-2 text-right tabular-nums">{money(r.per1k)}</td>
                  <td className="py-2 text-right font-[650] tabular-nums">{money(r.month)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length === 0 && <p className="py-6 text-center text-slate">No model matches that search.</p>}
        </div>
      </section>
    </div>
  );
}
