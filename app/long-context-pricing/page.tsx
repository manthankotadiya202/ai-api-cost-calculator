import type { Metadata } from "next";
import Link from "next/link";
import { ToolPage } from "@/components/tools/ToolPage";
import { perM } from "@/lib/format";
import { toolModels } from "@/lib/tool-models";
import { LongContextTool } from "./LongContextTool";

export const metadata: Metadata = {
  title: "Long-Context Pricing Calculator: The 272K and 200K Token Price Cliff",
  description:
    "Free checker for long-context pricing on GPT, Gemini, Claude Haiku and Grok. See if your prompt is over the 272K, 200K or 100K token limit, what the higher rate costs, and how many tokens to trim to get back to normal prices.",
  alternates: { canonical: "/long-context-pricing/" },
};

/** How each provider applies its long-context rates, from their own pricing pages. Checked December 22, 2026. */
const RULES = [
  {
    provider: "OpenAI",
    rule: "Short rates apply up to 272,000 input tokens, cached input included. Above that, long rates apply to all input and output tokens in that request.",
    source: { title: "OpenAI API pricing", url: "https://developers.openai.com/api/docs/pricing" },
  },
  {
    provider: "Google (Gemini)",
    rule: "If a request's input is longer than 200K tokens, all tokens in it, input and output, are charged at the long-context rates.",
    source: { title: "Google Cloud Gemini pricing", url: "https://cloud.google.com/model-garden/pricing" },
  },
  {
    provider: "Anthropic (Claude Haiku 5.5)",
    rule: "A request whose prompt is over 100,000 tokens pays the higher prices. Cache reads and cache writes count toward the prompt length, and each request is priced on its own.",
    source: { title: "Claude API pricing", url: "https://platform.claude.com/docs/en/about-claude/pricing" },
  },
];

const QA = [
  {
    q: "What is long-context pricing?",
    a: "Some models charge more per token when a request's input is very long: 272,000 tokens on OpenAI's GPT-5.4 and later, 200,000 on Gemini Pro and Grok, 100,000 on Claude Haiku 5.5. Once a request is over that limit, the higher rate applies to the whole request, not just the tokens above the limit.",
  },
  {
    q: "Does one token over the limit really raise the whole price?",
    a: "Yes. OpenAI and Google both say the long rates apply to all input and output tokens in a request that is over the limit. On GPT-6.2 Sol, a 272,000-token prompt bills input at $2 per 1M; at 272,001 tokens every input token costs $4 per 1M, so the input part of the bill roughly doubles.",
  },
  {
    q: "Do cached tokens count toward the limit?",
    a: "Yes, on OpenAI and Claude. OpenAI counts cached input toward the 272K limit, and Anthropic counts cache reads and writes toward Haiku 5.5's 100K limit. Caching makes those tokens cheaper but doesn't keep you under the line.",
  },
  {
    q: "How do I stay under the limit?",
    a: "Send less: drop old turns from long chats, summarise history, retrieve only the relevant files or pages instead of the whole codebase or document, and trim long tool outputs. If a job really needs more than the limit, compare the cost with splitting it into several smaller requests.",
  },
  {
    q: "Which models have no long-context surcharge?",
    a: "Many models charge one price at any length. Claude Opus and Sonnet 5.x, DeepSeek and most Mistral models have a single rate in our data. Use the main calculator to compare total cost, since a flat-priced model can still cost more per token.",
  },
];

export default function LongContextPage() {
  const models = toolModels()
    .filter((m) => m.longContext && m.longContext.threshold > 0)
    .sort((a, b) => Number(b.popular) - Number(a.popular) || a.providerName.localeCompare(b.providerName) || a.name.localeCompare(b.name));
  const defaultId = models.some((m) => m.id === "openai/gpt-6.2-sol") ? "openai/gpt-6.2-sol" : models[0].id;

  return (
    <ToolPage
      path="/long-context-pricing/"
      name="Long-context pricing calculator"
      title="Long-context pricing calculator"
      intro="Some AI models charge more once your prompt passes a size limit (twice the input price on GPT and Gemini Pro, five times on Claude Haiku 5.5), and the higher rate then applies to the whole request. Check which side of the line your request is on, what crossing it costs, and how much to trim."
      qa={QA}
      category="DeveloperApplication"
      related={[
        { href: "/prompt-cost/", label: "Prompt cost checker" },
        { href: "/token-counter/", label: "Token counter" },
        { href: "/agent-cost/", label: "Agent & chatbot cost calculator" },
      ]}
    >
      <LongContextTool models={models} defaultId={defaultId} />

      <section aria-labelledby="rules" className="mt-10">
        <h2 id="rules" className="text-[1.25rem] font-[700]">
          How providers apply the higher rate
        </h2>
        <p className="mt-1 max-w-[75ch] text-slate">From each provider&rsquo;s own pricing page, checked December 22, 2026.</p>
        <ul className="mt-3 grid gap-3 md:grid-cols-3">
          {RULES.map((r) => (
            <li key={r.provider} className="min-w-0 rounded-2xl border border-rule bg-paper p-4">
              <h3 className="font-[700]">{r.provider}</h3>
              <p className="mt-1 text-[0.9375rem] text-slate">{r.rule}</p>
              <p className="mt-2 text-[0.8125rem]">
                Source:{" "}
                <a href={r.source.url} rel="nofollow noopener" target="_blank" className="underline underline-offset-2">
                  {r.source.title}
                </a>
              </p>
            </li>
          ))}
        </ul>
        <p className="mt-2 max-w-[75ch] text-[0.8125rem] text-slate">Limits and rates for xAI and MiniMax models come from our daily price data. Check the provider&rsquo;s page for their exact rules.</p>
      </section>

      <section aria-labelledby="all" className="mt-10">
        <h2 id="all" className="text-[1.25rem] font-[700]">
          Every model with a long-context price
        </h2>
        <p className="mt-1 max-w-[75ch] text-slate">Per 1M tokens, standard tier. Prices update daily.</p>
        <div className="mt-3 overflow-x-auto rounded-2xl border border-rule bg-paper" tabIndex={0} role="region" aria-labelledby="all">
          <table className="w-full min-w-[640px] text-left text-[0.9375rem]">
            <thead className="bg-canvas text-[0.8125rem] text-slate">
              <tr>
                {["Model", "Limit (input tokens)", "Input: normal → long", "Output: normal → long"].map((h) => (
                  <th key={h} scope="col" className="px-4 py-2 font-[600]">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-rule">
              {models.map((m) => (
                <tr key={m.id}>
                  <th scope="row" className="px-4 py-2 font-[600]">
                    <Link href={m.href} className="hover:text-blue">
                      {m.name}
                    </Link>
                    <span className="block text-[0.75rem] font-[500] text-slate">{m.providerName}</span>
                  </th>
                  <td className="px-4 py-2 tabular-nums">{m.longContext!.threshold.toLocaleString("en-US")}</td>
                  <td className="px-4 py-2 tabular-nums">
                    {perM(m.price.input)} → <strong>{perM(m.longContext!.input)}</strong>
                  </td>
                  <td className="px-4 py-2 tabular-nums">
                    {perM(m.price.output)} → <strong>{perM(m.longContext!.output)}</strong>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </ToolPage>
  );
}
