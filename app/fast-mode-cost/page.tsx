import type { Metadata } from "next";
import Link from "next/link";
import { ToolPage } from "@/components/tools/ToolPage";
import speedData from "@/data/speed-tiers.json";
import { dateLabel, perM } from "@/lib/format";
import { today } from "@/lib/price-watch";
import { multiplierOn } from "@/lib/speed-tiers";
import { toolModels } from "@/lib/tool-models";
import { FastModeTool, type SpeedModel, type TierInfo } from "./FastModeTool";

export const metadata: Metadata = {
  title: "Fast Mode Cost Calculator: OpenAI Ultrafast and Claude Fast Mode Pricing",
  description:
    "Free calculator for paid speed tiers. See what OpenAI Fast and Ultrafast mode and Claude fast mode add to your monthly bill, what Ultrafast costs after it goes to 6x on March 1, 2027, and what each hour of waiting saved costs you.",
  alternates: { canonical: "/fast-mode-cost/" },
};

const TIERS = speedData.tiers as Record<string, TierInfo>;

const QA = [
  {
    q: "What is fast mode?",
    a: "A paid speed setting. You send the same request with one extra parameter (service_tier on OpenAI, speed on Claude) and the reply comes back faster, but every token costs a multiple of the standard price. Anthropic says Claude fast mode runs the same model with a faster setup, so answers are no smarter or weaker.",
  },
  {
    q: "How much more does fast mode cost?",
    a: "Claude fast mode is 2x the standard price on Opus 5.5, 5.6 and 5, Fable 5.2 and Mythos 5.2. OpenAI Fast mode is 2x on GPT-6.3 Astra, GPT-6.2 Astra and Sol, GPT-6.1 Sol and GPT-6 Astra. OpenAI Ultrafast is 6x on GPT-6.1 Sol, and 3x on GPT-6.2 Astra and Sol until February 28, 2027.",
  },
  {
    q: "What changes for Ultrafast on March 1, 2027?",
    a: "OpenAI's promotional Ultrafast price for GPT-6.2 Astra and GPT-6.2 Sol ends on February 28, 2027 (Pacific time). From March 1, Ultrafast costs 6x the standard rate for these models, twice what it costs now. On GPT-6.2 Sol that is $12 input and $60 output per 1M tokens instead of $6 and $30.",
  },
  {
    q: "How much faster is it?",
    a: "Anthropic says Claude fast mode gives up to 2.5x higher output tokens per second, and that the time to the first token doesn't change. OpenAI doesn't publish a speed-up figure for Fast or Ultrafast and says gains vary by model, input length and output length, so measure your own replies before you decide.",
  },
  {
    q: "Does prompt caching still work in fast mode?",
    a: "Yes. OpenAI says cached input discounts still apply to Fast mode requests, and Anthropic applies its caching multipliers on top of fast mode prices. On Claude, standard and fast requests don't share a cache, so falling back from fast to standard speed starts with a cache miss.",
  },
  {
    q: "Can I use fast mode with the Batch API?",
    a: "No. Claude fast mode isn't available with the Batch API, and batch jobs are the opposite trade: half price for slower results. OpenAI also asks you not to run large batch or ETL jobs in Fast mode. If nobody is waiting for the answer, standard or batch pricing is the cheaper choice.",
  },
  {
    q: "When is paying for speed worth it?",
    a: "When a person or a paid process is waiting on the reply: a developer watching a coding agent, a live chat, a voice app. Use the hourly figure above. If an hour of waiting saved costs less than that hour is worth to you, fast mode pays. For background work, it rarely does.",
  },
];

export default function FastModeCostPage() {
  const on = today();
  const byId = new Map(toolModels().map((m) => [m.id, m]));
  const models: SpeedModel[] = speedData.models
    .filter((s) => byId.has(s.id))
    .map((s) => ({ ...byId.get(s.id)!, tiers: s.tiers, note: (s as { note?: string }).note, source: s.source }));
  const defaultId = models.some((m) => m.id === "anthropic/claude-opus-5-5") ? "anthropic/claude-opus-5-5" : models[0].id;
  const checked = dateLabel(speedData.checked);
  const sourceList = Object.values(TIERS)
    .flatMap((t) => t.sources)
    .filter((s, i, all) => all.findIndex((x) => x.url === s.url) === i);

  return (
    <ToolPage
      path="/fast-mode-cost/"
      name="Fast mode cost calculator"
      title="Fast mode cost calculator"
      intro="OpenAI and Anthropic sell faster replies for 2 to 6 times the normal token price. See what Fast mode, Ultrafast mode or Claude fast mode adds to your bill, what Ultrafast will cost after March 1, 2027, and what you pay for each hour of waiting saved."
      qa={QA}
      category="DeveloperApplication"
      related={[
        { href: "/", label: "AI API cost calculator" },
        { href: "/agent-cost/", label: "Agent & chatbot cost calculator" },
        { href: "/prompt-caching/", label: "Prompt caching calculator" },
      ]}
    >
      <FastModeTool models={models} tiers={TIERS} defaultId={defaultId} on={on} />

      <section aria-labelledby="all" className="mt-10">
        <h2 id="all" className="text-[1.25rem] font-[700]">
          Every model with a paid speed tier
        </h2>
        <p className="mt-1 max-w-[75ch] text-slate">Input / output per 1M tokens, prompts under any long-context limit. Speed tier multipliers checked {checked}; standard prices update daily.</p>
        <div className="mt-3 overflow-x-auto rounded-2xl border border-rule bg-paper" tabIndex={0} role="region" aria-labelledby="all">
          <table className="w-full min-w-[640px] text-left text-[0.9375rem]">
            <thead className="bg-canvas text-[0.8125rem] text-slate">
              <tr>
                {["Model", "Standard", "Fast mode", "Ultrafast mode"].map((h) => (
                  <th key={h} scope="col" className="px-4 py-2 font-[600]">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-rule">
              {models.map((m) => {
                const cell = (kind: "fast" | "ultrafast") => {
                  const t = m.tiers.find((x) => x.tier.endsWith(`-${kind}`));
                  if (!t) return <span className="text-slate">Not offered</span>;
                  const k = multiplierOn(t, on);
                  const ch = t.change && on < t.change.date ? t.change : undefined;
                  return (
                    <>
                      <span className="tabular-nums">
                        {perM(m.price.input * k)} / {perM(m.price.output * k)}
                      </span>{" "}
                      <span className="text-[0.8125rem] text-slate">({k}×)</span>
                      {ch && (
                        <span className="block text-[0.8125rem] text-slate">
                          From {dateLabel(ch.date)}: {perM(m.price.input * ch.multiplier)} / {perM(m.price.output * ch.multiplier)} ({ch.multiplier}×)
                        </span>
                      )}
                    </>
                  );
                };
                return (
                  <tr key={m.id}>
                    <th scope="row" className="px-4 py-2 font-[600]">
                      <Link href={m.href} className="hover:text-blue">
                        {m.name}
                      </Link>
                      <span className="block text-[0.75rem] font-[500] text-slate">{m.providerName}</span>
                    </th>
                    <td className="px-4 py-2 tabular-nums">
                      {perM(m.price.input)} / {perM(m.price.output)}
                    </td>
                    <td className="px-4 py-2">{cell("fast")}</td>
                    <td className="px-4 py-2">{cell("ultrafast")}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-2 max-w-[75ch] text-[0.8125rem] text-slate">
          Multipliers apply to input, cached input and output alike. Claude Opus 5.6 fast mode is offered on Claude Models on Google Cloud only; Claude Opus 5 fast mode is a research preview.
        </p>
      </section>

      <section aria-labelledby="src" className="mt-10">
        <h2 id="src" className="text-[1.25rem] font-[700]">
          Sources
        </h2>
        <p className="mt-1 max-w-[75ch] text-slate">Every multiplier and date on this page comes from the provider&rsquo;s own documentation, checked {checked}.</p>
        <ul className="mt-3 grid gap-2 text-[0.9375rem] sm:grid-cols-2">
          {sourceList.map((s) => (
            <li key={s.url}>
              <a href={s.url} rel="nofollow noopener" target="_blank" className="underline underline-offset-2">
                {s.title}
              </a>
            </li>
          ))}
        </ul>
      </section>
    </ToolPage>
  );
}
