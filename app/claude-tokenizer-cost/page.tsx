import type { Metadata } from "next";
import { ToolPage } from "@/components/tools/ToolPage";
import { modelHref } from "@/lib/data";
import { activeModels } from "@/lib/retirement";
import { TOKENIZER_SOURCES, claudeVersion, usesNewTokenizer } from "@/lib/tokenizer-shift";
import type { Model } from "@/lib/types";
import { TokenizerTool, type ClaudeModel } from "./TokenizerTool";

export const metadata: Metadata = {
  title: "Claude Tokenizer Cost Calculator: Opus 4.5 vs Opus 5.6 Real Cost",
  description:
    "Claude 4.7 and later count the same text as up to about 35% more tokens. See what that does to your bill when you move from Opus 4.5, Opus 4.6, Sonnet 4.6 or Haiku 4.5 to a newer Claude model, and the break-even point.",
  alternates: { canonical: "/claude-tokenizer-cost/" },
};

const QA = [
  {
    q: "Do newer Claude models use more tokens?",
    a: "Yes, for the same text. Anthropic says Claude 4.7 and later models use an updated tokenizer, so the same text takes about 30% more tokens, and up to about 35% more depending on the content. Code, prose and other languages each change by a different amount.",
  },
  {
    q: "Is Claude Opus 5.6 cheaper than Opus 4.5?",
    a: "Per token, yes: our data lists Opus 5.6 at $4 per 1M input tokens and $20 output, against $5 and $25 for Opus 4.5. That is 20% less per token, so it stays cheaper only while your text grows by less than 25%. At Anthropic's typical figure of about 30% more tokens, the same work costs roughly 4% more on Opus 5.6.",
  },
  {
    q: "Which Claude models use the new tokenizer?",
    a: "Claude 4.7 and later: Opus 4.7 and 4.8, the Opus, Sonnet and Haiku 5.x models, Fable and Mythos. Opus 4.5 and 4.6, Sonnet 4.5 and 4.6, Haiku 4.5 and older models use the earlier one.",
  },
  {
    q: "Why does this matter now?",
    a: "Claude Opus 4.5 shuts down on January 22, 2027, and Anthropic recommends Opus 5.6 or 5.5 instead. Comparing price lists alone makes the move look like a 20% saving. Counting the extra tokens shows what it will really do to your bill.",
  },
  {
    q: "How do I measure my own token growth?",
    a: "Send a few of your real prompts to Anthropic's token counting endpoint with the old model and the new one, and compare the totals. Then enter the old counts here: the break-even line tells you how much growth the new model can absorb before it costs more.",
  },
];

const pick = (m: Model, retires?: string): ClaudeModel => ({ id: m.id, name: m.name, href: modelHref(m), price: m.price, longContext: m.longContext, retires });

/** Newest first: the higher version wins, then Opus before Sonnet before Haiku. */
const order = (a: Model, b: Model) => {
  const [x, y] = [claudeVersion(a.model)!, claudeVersion(b.model)!];
  return y[0] - x[0] || y[1] - x[1] || a.name.localeCompare(b.name);
};

export default function ClaudeTokenizerPage() {
  const claude = activeModels().filter((m) => m.provider === "anthropic" && m.price.input > 0 && usesNewTokenizer(m.model) !== undefined);
  const olds = claude
    .filter((m) => !usesNewTokenizer(m.model))
    .sort(order)
    .map((m) => pick(m, m.deprecationDate));
  // Fable and Mythos are limited-access models, so the list sticks to the ones anyone can call.
  const news = claude
    .filter((m) => usesNewTokenizer(m.model) && /^claude-(opus|sonnet|haiku)-/.test(m.model))
    .sort(order)
    .map((m) => pick(m));
  const has = (list: ClaudeModel[], id: string) => list.some((m) => m.id === id);
  const defaultOld = has(olds, "anthropic/claude-opus-4-5") ? "anthropic/claude-opus-4-5" : olds[0].id;
  const defaultNew = has(news, "anthropic/claude-opus-5-6") ? "anthropic/claude-opus-5-6" : news[0].id;

  return (
    <ToolPage
      path="/claude-tokenizer-cost/"
      name="Claude tokenizer cost calculator"
      title="Claude tokenizer cost calculator"
      intro="Newer Claude models cost less per token, but count the same text as about 30% more tokens. Pick the model you use now and the one you're moving to, and see what the switch really does to your monthly bill."
      qa={QA}
      category="DeveloperApplication"
      related={[
        { href: "/model-shutdowns/", label: "Model shutdown checker" },
        { href: "/token-counter/", label: "Token counter" },
        { href: "/compare/", label: "Model comparisons" },
      ]}
    >
      <TokenizerTool olds={olds} news={news} defaultOld={defaultOld} defaultNew={defaultNew} />

      <section aria-labelledby="src" className="mt-10">
        <h2 id="src" className="text-[1.25rem] font-[700]">
          What Anthropic says
        </h2>
        <ul className="mt-3 grid gap-3 md:grid-cols-3">
          <li className="min-w-0 rounded-2xl border border-rule bg-paper p-4">
            <h3 className="font-[700]">About 30% more</h3>
            <p className="mt-1 text-[0.9375rem] text-slate">The same text takes about 30% more tokens on Claude 4.7 and later, so compare on cost per finished task, not per token.</p>
          </li>
          <li className="min-w-0 rounded-2xl border border-rule bg-paper p-4">
            <h3 className="font-[700]">Up to about 35% more</h3>
            <p className="mt-1 text-[0.9375rem] text-slate">Opus 5.6&rsquo;s migration guide says the same text can take up to about 35% more tokens, so add headroom to max_tokens, compaction triggers and cost estimates.</p>
          </li>
          <li className="min-w-0 rounded-2xl border border-rule bg-paper p-4">
            <h3 className="font-[700]">Depends on the content</h3>
            <p className="mt-1 text-[0.9375rem] text-slate">Anthropic gives a range of roughly 1.0× to 1.35× the old count, depending on the type of content.</p>
          </li>
        </ul>
        <p className="mt-3 text-[0.8125rem] text-slate">
          Sources, checked December 28, 2026:{" "}
          {TOKENIZER_SOURCES.map((s, i) => (
            <span key={s.url}>
              {i > 0 && " · "}
              <a href={s.url} rel="nofollow noopener" target="_blank" className="underline underline-offset-2">
                {s.title}
              </a>
            </span>
          ))}
          . Model prices come from our daily price data.
        </p>
      </section>
    </ToolPage>
  );
}
