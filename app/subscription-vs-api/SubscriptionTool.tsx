"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Field, Toggle, money } from "@/components/tools/Field";
import { conversationCost, wordsToTokens } from "@/lib/conversation";
import { DAYS_PER_MONTH } from "@/lib/cost";
import type { Model } from "@/lib/types";

export interface ProviderPlans {
  provider: string;
  app: string;
  providerName: string;
  defaultModel: string;
  plans: { name: string; price: number }[];
  models: Model[];
}

export function SubscriptionTool({ providers }: { providers: ProviderPlans[] }) {
  const [p, setP] = useState(0);
  const prov = providers[p];
  const [modelId, setModelId] = useState(prov.defaultModel);
  const [chats, setChats] = useState(5);
  const [messages, setMessages] = useState(6);
  const [youWords, setYouWords] = useState(60);
  const [replyWords, setReplyWords] = useState(300);
  const [caching, setCaching] = useState(true);

  const model = prov.models.find((m) => m.id === modelId) ?? prov.models[0];

  const { monthly, perChat } = useMemo(() => {
    const c = conversationCost(model, {
      systemTokens: 400,
      toolTokens: 0,
      userTokens: wordsToTokens(youWords),
      replyTokens: wordsToTokens(replyWords),
      turns: messages,
      toolCallsPerTurn: 0,
      toolCallTokens: 0,
      toolResultTokens: 0,
      retryRate: 0,
      caching,
    });
    return { perChat: c.total, monthly: c.total * chats * DAYS_PER_MONTH };
  }, [model, youWords, replyWords, messages, chats, caching]);

  const cheapestPlan = prov.plans.find((pl) => pl.price >= 15) ?? prov.plans[0];
  const breakEven = perChat > 0 ? cheapestPlan.price / (perChat * DAYS_PER_MONTH) : Infinity;

  function pick(i: number) {
    setP(i);
    setModelId(providers[i].defaultModel);
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.05fr]">
      <section aria-labelledby="usage" className="rounded-2xl border border-rule bg-paper p-5">
        <h2 id="usage" className="text-[1.125rem] font-[700]">
          1. How you use it
        </h2>
        <div role="tablist" aria-label="App" className="mt-3 flex flex-wrap gap-2">
          {providers.map((x, i) => (
            <button
              key={x.provider}
              role="tab"
              aria-selected={i === p}
              onClick={() => pick(i)}
              className={`rounded-full border px-3.5 py-1.5 text-[0.9375rem] font-[650] ${i === p ? "border-ink bg-ink text-white" : "border-rule bg-paper hover:border-slate"}`}
            >
              {x.app}
            </button>
          ))}
        </div>
        <label className="mt-4 block text-[0.875rem] font-[650]">
          Model you would use on the API
          <select value={model.id} onChange={(e) => setModelId(e.target.value)} className="mt-1 w-full rounded-xl border border-rule bg-canvas px-3 py-2 font-[550]">
            {prov.models.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </label>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <Field label="Chats a day" value={chats} onChange={setChats} step={1} />
          <Field label="Messages per chat" hint="Back-and-forth turns" value={messages} onChange={setMessages} min={1} />
          <Field label="Words you type" hint="Per message" value={youWords} onChange={setYouWords} step={10} />
          <Field label="Words in each reply" value={replyWords} onChange={setReplyWords} step={50} />
        </div>
        <div className="mt-3">
          <Toggle label="Use prompt caching" hint="Most API chat apps cache the conversation, which cuts the cost of resending it." checked={caching} onChange={setCaching} />
        </div>
      </section>

      <section aria-labelledby="verdict" className="rounded-2xl border border-rule bg-paper p-5" aria-live="polite">
        <h2 id="verdict" className="text-[1.125rem] font-[700]">
          2. Subscription or API?
        </h2>
        <div className="mt-3 rounded-xl bg-navy p-4 text-white">
          <p className="text-[0.875rem] text-white/70">Same usage on the {model.name} API</p>
          <p className="text-[2.25rem] font-[800] tabular-nums tracking-[-0.03em]">
            {money(monthly)}
            <span className="text-[1rem] font-[600] text-white/70"> a month</span>
          </p>
          <p className="text-[0.875rem] text-white/75">
            {money(perChat)} per chat. The API stays cheaper than {cheapestPlan.name} up to about{" "}
            <strong className="text-gold">{Number.isFinite(breakEven) ? `${Math.max(0, Math.floor(breakEven)).toLocaleString("en-US")} chats a day` : "any amount of use"}</strong>.
          </p>
        </div>
        <table className="mt-4 w-full text-left text-[0.9375rem]">
          <thead className="text-[0.8125rem] text-slate">
            <tr className="border-b border-rule">
              <th scope="col" className="py-2 font-[600]">{prov.app} plan</th>
              <th scope="col" className="py-2 text-right font-[600]">Price</th>
              <th scope="col" className="py-2 text-right font-[600]">Cheaper for you</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-rule">
            {prov.plans.map((pl) => {
              const api = monthly < pl.price;
              const diff = Math.abs(pl.price - monthly);
              return (
                <tr key={pl.name}>
                  <th scope="row" className="py-2.5 font-[600]">{pl.name}</th>
                  <td className="py-2.5 text-right tabular-nums">{money(pl.price)}/mo</td>
                  <td className={`py-2.5 text-right font-[650] ${api ? "text-mint" : "text-blue"}`}>
                    {api ? `API, saves ${money(diff)}` : `Plan, saves ${money(diff)}`}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <ul className="mt-4 list-disc space-y-1 pl-5 text-[0.8125rem] text-slate">
          <li>Plans include the app, voice, image tools and file uploads, but have usage limits. The API has no limits but you need an app or code to use it.</li>
          <li>Paid chat plans do not include API usage; API calls are billed separately.</li>
          <li>Prices are US monthly list prices. The estimate assumes a short 300-word instruction prompt per chat.</li>
        </ul>
        <Link href="/" className="mt-3 inline-block font-[600] text-blue hover:underline">
          Price a full workload in the calculator →
        </Link>
      </section>
    </div>
  );
}
