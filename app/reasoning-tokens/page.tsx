import type { Metadata } from "next";
import Link from "next/link";
import { ToolPage } from "@/components/tools/ToolPage";
import { perM, usd } from "@/lib/format";
import { toolModels } from "@/lib/tool-models";
import { ReasoningTool } from "./ReasoningTool";

export const metadata: Metadata = {
  title: "Reasoning Token Cost Calculator: What Thinking Tokens Really Cost",
  description:
    "Free calculator for hidden reasoning and thinking tokens on GPT, Claude, Gemini, DeepSeek and more. See how much of your bill is thinking, and how many thinking tokens a cheaper model can use before it costs more.",
  alternates: { canonical: "/reasoning-tokens/" },
};

/** Official statements on how thinking tokens are billed and where to read the count. Checked December 21, 2026. */
const USAGE = [
  {
    provider: "OpenAI",
    billing: "Reasoning tokens are not visible through the API but are billed as output tokens.",
    field: "usage.output_tokens_details.reasoning_tokens",
    source: { title: "OpenAI reasoning models guide", url: "https://developers.openai.com/api/docs/guides/reasoning" },
  },
  {
    provider: "Anthropic (Claude)",
    billing: "Thinking is billed as output, even when the response shows only a summary or hides it. usage.output_tokens already includes the full thinking.",
    field: "usage.output_tokens_details.thinking_tokens",
    source: { title: "Claude thinking pricing", url: "https://platform.claude.com/docs/en/build-with-claude/thinking/pricing" },
  },
  {
    provider: "Google (Gemini)",
    billing: "Response pricing is the sum of output tokens and thinking tokens.",
    field: "usage.total_thought_tokens (Interactions API)",
    source: { title: "Gemini thinking guide", url: "https://aistudio.google.com/docs/thinking" },
  },
];

const QA = [
  {
    q: "Are reasoning or thinking tokens billed?",
    a: "Yes. OpenAI, Anthropic and Google all charge for them like output tokens, even though you don't see most of them. A model that thinks for 5,000 tokens before writing a 500-token answer bills 5,500 output tokens.",
  },
  {
    q: "Why can a model with cheaper prices cost more?",
    a: "Models think for very different lengths on the same task. If a model with half the output price thinks three times as long, it costs more per request. Compare the cost of whole requests with the thinking counts from your own tests, not the price per token.",
  },
  {
    q: "How do I find how many thinking tokens I used?",
    a: "Every API response includes a usage object. On OpenAI it's output_tokens_details.reasoning_tokens, on Claude output_tokens_details.thinking_tokens. Run a few typical requests on each model and average the counts.",
  },
  {
    q: "How can I cut thinking costs?",
    a: "Use a lower reasoning effort or a thinking budget for easy requests, route simple requests to a model without reasoning, and send only hard tasks to the heavy thinkers. Then measure the cost per correct answer, not per request.",
  },
  {
    q: "What does this calculator leave out?",
    a: "Prompt caching, batch discounts and priority tiers. On Claude, thinking from earlier turns that stays in the conversation is also billed again as input on the next turn. Use the agent cost calculator for long conversations.",
  },
];

const PICKS: [string, string] = ["anthropic/claude-sonnet-5-5", "deepseek/deepseek-flash"];

export default function ReasoningTokensPage() {
  const reasoning = toolModels()
    .filter((m) => m.features.reasoning && m.price.output > 0)
    .sort((a, b) => Number(b.popular) - Number(a.popular) || a.providerName.localeCompare(b.providerName) || a.name.localeCompare(b.name));
  const has = (id: string) => reasoning.some((m) => m.id === id);
  const defaults: [string, string] = [has(PICKS[0]) ? PICKS[0] : reasoning[0].id, has(PICKS[1]) ? PICKS[1] : reasoning[1].id];
  const popular = reasoning.filter((m) => m.popular).sort((a, b) => a.price.output - b.price.output);

  return (
    <ToolPage
      path="/reasoning-tokens/"
      name="Reasoning token cost calculator"
      title="Reasoning token cost calculator"
      intro="Reasoning models think before they answer, and you pay for every hidden thinking token at the output price. See how much of your bill is thinking, and whether a model with cheaper prices still costs less once you count it."
      qa={QA}
      category="DeveloperApplication"
      related={[
        { href: "/prompt-cost/", label: "Prompt cost checker" },
        { href: "/agent-cost/", label: "Agent & chatbot cost calculator" },
        { href: "/which-model/", label: "Which AI model should I use?" },
      ]}
    >
      <ReasoningTool models={reasoning} defaults={defaults} />

      <section aria-labelledby="usage" className="mt-10">
        <h2 id="usage" className="text-[1.25rem] font-[700]">
          Where to find your thinking token count
        </h2>
        <p className="mt-1 max-w-[75ch] text-slate">Every API response reports how many thinking tokens it used. Copy that number into the calculator above.</p>
        <ul className="mt-3 grid gap-3 md:grid-cols-3">
          {USAGE.map((u) => (
            <li key={u.provider} className="min-w-0 rounded-2xl border border-rule bg-paper p-4">
              <h3 className="font-[700]">{u.provider}</h3>
              <p className="mt-1 text-[0.9375rem] text-slate">{u.billing}</p>
              <p className="mt-2 text-[0.8125rem] font-[650]">Usage field</p>
              <code className="block break-all rounded-lg bg-canvas px-2 py-1 text-[0.8125rem]">{u.field}</code>
              <p className="mt-2 text-[0.8125rem]">
                Source:{" "}
                <a href={u.source.url} rel="nofollow noopener" target="_blank" className="underline underline-offset-2">
                  {u.source.title}
                </a>
              </p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="per10k" className="mt-10">
        <h2 id="per10k" className="text-[1.25rem] font-[700]">
          What 10,000 thinking tokens cost on popular models
        </h2>
        <p className="mt-1 max-w-[75ch] text-slate">At each model&rsquo;s standard output price, the rate thinking is billed at. Prices update daily.</p>
        <div className="mt-3 overflow-x-auto rounded-2xl border border-rule bg-paper" tabIndex={0} role="region" aria-labelledby="per10k">
          <table className="w-full min-w-[520px] text-left text-[0.9375rem]">
            <thead className="bg-canvas text-[0.8125rem] text-slate">
              <tr>
                {["Model", "Output price per 1M", "10,000 thinking tokens", "Per 1,000 requests"].map((h) => (
                  <th key={h} scope="col" className="px-4 py-2 font-[600]">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-rule">
              {popular.map((m) => (
                <tr key={m.id}>
                  <th scope="row" className="px-4 py-2 font-[600]">
                    <Link href={m.href} className="hover:text-blue">
                      {m.name}
                    </Link>
                  </th>
                  <td className="px-4 py-2 tabular-nums">{perM(m.price.output)}</td>
                  <td className="px-4 py-2 tabular-nums">{usd((10_000 / 1e6) * m.price.output)}</td>
                  <td className="px-4 py-2 font-[650] tabular-nums">{usd((10_000 / 1e6) * m.price.output * 1_000)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </ToolPage>
  );
}
