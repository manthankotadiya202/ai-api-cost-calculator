import type { Metadata } from "next";
import Link from "next/link";
import { ToolPage } from "@/components/tools/ToolPage";
import { batchDiscount, hasBatch } from "@/lib/batch-savings";
import { providerInfo } from "@/lib/data";
import { perM } from "@/lib/format";
import { toolModels, type ToolModel } from "@/lib/tool-models";
import { BatchTool } from "./BatchTool";

export const metadata: Metadata = {
  title: "Batch API Savings Calculator: OpenAI, Claude, Gemini, Grok and Mistral Batch Pricing",
  description:
    "Free batch API calculator. See what moving work that can wait to the OpenAI, Claude, Gemini, Grok or Mistral batch API saves each month, each provider's real batch discount, and the cheapest models for your job on batch.",
  alternates: { canonical: "/batch-api-savings/" },
};

/** What each provider's own docs say about its batch API. Only providers with an official page checked by hand are listed. */
const RULES: { provider: string; text: string; source: { title: string; url: string } }[] = [
  {
    provider: "openai",
    text: "Batch requests run within a 24-hour completion window. Up to 50,000 requests or a 200 MB file per batch, one model per file.",
    source: { title: "OpenAI Batch API guide", url: "https://developers.openai.com/api/docs/guides/batch" },
  },
  {
    provider: "anthropic",
    text: "Most batches finish within 1 hour; requests not done after 24 hours expire and aren't billed. Up to 100,000 requests or 256 MB per batch. Prompt caching discounts stack with batch. Fast mode isn't available.",
    source: { title: "Claude batch processing docs", url: "https://platform.claude.com/docs/en/build-with-claude/batch-processing" },
  },
  {
    provider: "google",
    text: "The target turnaround is 24 hours, usually much quicker. Input files up to 2 GB. Context caching works for batch requests at the normal caching rates.",
    source: { title: "Gemini Batch API docs", url: "https://ai.google.dev/gemini-api/docs/batch-api" },
  },
];

const QA = [
  {
    q: "What is a batch API?",
    a: "A way to send many requests at once and collect the answers later instead of waiting for each reply. Providers run batch work when they have spare capacity, so they charge less for it. OpenAI, Anthropic and Google all price batch at 50% of the standard rate.",
  },
  {
    q: "How long does a batch take?",
    a: "OpenAI gives batches a 24-hour completion window. Anthropic says most Claude batches finish within an hour and unfinished requests expire after 24 hours. Google's target for Gemini is 24 hours, and it says most batches finish much sooner. Plan for a day, and be glad when it's faster.",
  },
  {
    q: "Is every batch API half price?",
    a: "No. OpenAI, Anthropic and Google charge half the standard price on the models listed here. The table below shows each model's discount, read from the prices the site tracks: xAI's Grok batch prices, for example, are 20% below standard, not 50%. Always compare the two price columns for the model you use.",
  },
  {
    q: "What work suits batch?",
    a: "Anything nobody is waiting on: classifying or tagging large datasets, summarizing documents, running evaluations, generating product descriptions, translating a backlog, or building embeddings and training data. Live chat, coding assistants and anything a user watches should stay on the standard API.",
  },
  {
    q: "Can I combine batch with prompt caching?",
    a: "On Claude, yes: Anthropic says the caching and batch discounts stack, though cache hits in a batch are best-effort. Google says context caching works for Gemini batch requests at the normal caching rates. OpenAI's batch guide doesn't say. This calculator leaves caching out, so your real bill can be lower.",
  },
  {
    q: "Why does the calculator show no savings for a long prompt?",
    a: "Some models charge a higher rate once a prompt passes a long-context limit, such as 272K tokens on GPT-6.2 Sol. The site doesn't track batch prices for those long prompts, so they are shown at the standard long-context rate rather than guessed.",
  },
];

export default function BatchApiSavingsPage() {
  const all = toolModels().filter(hasBatch);
  const models = [...all.filter((m) => m.popular), ...all.filter((m) => !m.popular)];
  const defaultId = models.some((m) => m.id === "openai/gpt-6.2-sol") ? "openai/gpt-6.2-sol" : models[0].id;

  const byProvider = new Map<string, ToolModel[]>();
  for (const m of all) byProvider.set(m.provider, [...(byProvider.get(m.provider) ?? []), m]);
  const summary = [...byProvider.entries()].map(([provider, list]) => {
    const offs = list.map((m) => batchDiscount(m)!.input);
    return { provider, name: list[0].providerName, count: list.length, min: Math.min(...offs), max: Math.max(...offs), rule: RULES.find((r) => r.provider === provider) };
  });
  const pct = (n: number) => `${Math.round(n * 100)}%`;
  const table = [...all].sort((a, b) => a.providerName.localeCompare(b.providerName) || Number(b.popular) - Number(a.popular) || a.name.localeCompare(b.name));

  return (
    <ToolPage
      path="/batch-api-savings/"
      name="Batch API savings calculator"
      title="Batch API savings calculator"
      intro="Work that can wait a few hours costs less through a provider's batch API, often half price. Enter your job to see what batch saves each month, each provider's real discount, and the cheapest models for the job on batch."
      qa={QA}
      category="DeveloperApplication"
      related={[
        { href: "/", label: "AI API cost calculator" },
        { href: "/prompt-caching/", label: "Prompt caching calculator" },
        { href: "/budget/", label: "Budget planner" },
      ]}
    >
      <BatchTool models={models} defaultId={defaultId} />

      <section aria-labelledby="by-provider" className="mt-10">
        <h2 id="by-provider" className="text-[1.25rem] font-[700]">
          Batch discounts by provider
        </h2>
        <p className="mt-1 max-w-[75ch] text-slate">Discounts are worked out from the standard and batch prices the site tracks, which update daily. DeepSeek, Cohere, Moonshot, Z.ai and MiniMax have no batch prices here.</p>
        <ul className="mt-3 grid gap-3 md:grid-cols-2">
          {summary.map((s) => (
            <li key={s.provider} className="rounded-2xl border border-rule bg-paper p-4">
              <p className="font-[700]">
                {s.name}:{" "}
                <span className="text-blue">
                  {s.min === s.max ? pct(s.min) : `${pct(s.min)} to ${pct(s.max)}`} off
                </span>
              </p>
              <p className="text-[0.8125rem] text-slate">
                {s.count} model{s.count === 1 ? "" : "s"} with batch prices
              </p>
              {s.rule ? (
                <p className="mt-2 text-[0.9375rem]">
                  {s.rule.text}{" "}
                  <a href={s.rule.source.url} rel="nofollow noopener" target="_blank" className="underline underline-offset-2">
                    Source
                  </a>
                </p>
              ) : (
                providerInfo(s.provider).pricingUrl && (
                  <p className="mt-2 text-[0.9375rem]">
                    Check turnaround and limits on{" "}
                    <a href={providerInfo(s.provider).pricingUrl} rel="nofollow noopener" target="_blank" className="underline underline-offset-2">
                      {s.name}&rsquo;s pricing page
                    </a>
                    .
                  </p>
                )
              )}
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="all" className="mt-10">
        <h2 id="all" className="text-[1.25rem] font-[700]">
          Every model with a batch price
        </h2>
        <p className="mt-1 max-w-[75ch] text-slate">Input / output per 1M tokens, prompts under any long-context limit.</p>
        <div className="mt-3 max-h-[36rem] overflow-auto rounded-2xl border border-rule bg-paper" tabIndex={0} role="region" aria-labelledby="all">
          <table className="w-full min-w-[560px] text-left text-[0.9375rem]">
            <thead className="sticky top-0 bg-canvas text-[0.8125rem] text-slate">
              <tr>
                {["Model", "Standard", "Batch", "Discount"].map((h) => (
                  <th key={h} scope="col" className="px-4 py-2 font-[600]">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-rule">
              {table.map((m) => {
                const d = batchDiscount(m)!;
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
                    <td className="px-4 py-2 tabular-nums">
                      {perM(m.price.batchInput!)} / {perM(m.price.batchOutput!)}
                    </td>
                    <td className="px-4 py-2 tabular-nums">{Math.abs(d.input - d.output) < 0.005 ? pct(d.input) : `${pct(d.input)} / ${pct(d.output)}`}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </ToolPage>
  );
}
