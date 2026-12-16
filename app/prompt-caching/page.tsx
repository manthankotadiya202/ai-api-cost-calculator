import type { Metadata } from "next";
import { ToolPage } from "@/components/tools/ToolPage";
import rules from "@/data/cache-rules.json";
import { breakEvenHitRate } from "@/lib/cache-cost";
import { dateLabel } from "@/lib/format";
import { toolModels } from "@/lib/tool-models";
import { CacheTool, type CacheGroup } from "./CacheTool";

export const metadata: Metadata = {
  title: "Prompt Caching Calculator: Is It Worth It on Claude, GPT and Gemini?",
  description:
    "Free prompt caching calculator. See whether a 5-minute, 30-minute, 1-hour or 12-hour cache saves money for your prompt, including Gemini 4's cache write fee from January 12, 2027.",
  alternates: { canonical: "/prompt-caching/" },
};

const QA = [
  {
    q: "Can prompt caching cost more than not caching?",
    a: "Yes. Saving a prompt to the cache costs 1.25 to 2.5 times the normal input price on the models here. If the prompt isn't sent again before the cache expires, you pay that extra for nothing.",
  },
  {
    q: "When does Gemini 4 start charging for cache writes?",
    a: "On January 12, 2027. From then, saving a prompt to the cache costs 1.25 times the normal input price on Gemini 4 models, and the default minimum cache lifetime is 5 minutes. Caching stays on by default, but you can turn writes off for a request. Until then there is no write surcharge. This page always uses the January 12 rules.",
  },
  {
    q: "Should I use Claude's 5-minute or 1-hour cache?",
    a: "Use the 5-minute cache when requests come less than 5 minutes apart, because each reuse restarts the clock at no extra charge. If you often pause for longer than that but less than an hour, the 1-hour cache usually wins even though saving costs 2 times the input price instead of 1.25.",
  },
  {
    q: "What does this calculator assume?",
    a: "Requests are evenly spaced, a saved prompt lasts exactly as long as the provider states, and nothing is left in the cache from an earlier session. Gemini's 5 minutes is a minimum, so real reuse there can be better than shown. Only the shared part is cached. Automatic caching can also save the new part, which adds a little to the bill. Batch discounts, priority tiers and regional surcharges are not included.",
  },
];

const times = (n: number) => `${+n.toFixed(3)}x`;

export default function PromptCachingPage() {
  const all = toolModels();
  const groups: (CacheGroup & { rule: (typeof rules.providers)[number] })[] = rules.providers.map((p) => ({
    name: p.name,
    minTokens: p.minTokens,
    options: p.options,
    models: p.models.map((id) => all.find((m) => m.id === id)).filter((m) => m !== undefined),
    rule: p,
  }));
  return (
    <ToolPage
      path="/prompt-caching/"
      name="Prompt caching calculator"
      title="Prompt caching calculator"
      intro={`Caching makes repeated prompts much cheaper, but saving to the cache costs extra. See whether it pays off for how you work, and which cache lifetime to pick. Rules checked ${dateLabel(rules.checked)}.`}
      qa={QA}
      category="DeveloperApplication"
      related={[
        { href: "/agent-cost/", label: "Agent & chatbot cost calculator" },
        { href: "/price-increases/", label: "Upcoming AI price increases" },
        { href: "/blog/cut-ai-api-costs/", label: "How to cut your AI API bill" },
      ]}
    >
      <CacheTool groups={groups.map(({ name, minTokens, options, models }) => ({ name, minTokens, options, models }))} />

      <section aria-labelledby="rules" className="mt-10">
        <h2 id="rules" className="text-[1.25rem] font-[700]">
          Cache prices and break-even points
        </h2>
        <p className="mt-1 max-w-[75ch] text-slate">
          The break-even point is the share of your cacheable tokens that must be read back from the cache before caching is cheaper than leaving it off.
        </p>
        <div className="mt-3 overflow-x-auto rounded-2xl border border-rule bg-paper" tabIndex={0} role="region" aria-labelledby="rules">
          <table className="w-full min-w-[720px] text-left text-[0.9375rem]">
            <thead className="bg-canvas text-[0.8125rem] text-slate">
              <tr>
                {["Model", "Cache", "Cost to save", "Cost to reuse", "Break-even", "Minimum prompt"].map((h) => (
                  <th key={h} scope="col" className="px-4 py-2 font-[600]">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-rule">
              {groups.flatMap((g) =>
                g.models.flatMap((m) =>
                  g.options.map((o) => {
                    const read = (m.price.cacheRead ?? m.price.input) / m.price.input;
                    return (
                      <tr key={m.id + o.label}>
                        <th scope="row" className="px-4 py-2 font-[600]">
                          {m.name}
                        </th>
                        <td className="px-4 py-2">{o.label}</td>
                        <td className="px-4 py-2 tabular-nums">{times(o.write)} input</td>
                        <td className="px-4 py-2 tabular-nums">{times(read)} input</td>
                        <td className="px-4 py-2 font-[650] tabular-nums">{Math.round(breakEvenHitRate(o.write, read) * 100)}% reused</td>
                        <td className="px-4 py-2 tabular-nums">{g.minTokens.toLocaleString("en-US")} tokens</td>
                      </tr>
                    );
                  }),
                ),
              )}
            </tbody>
          </table>
        </div>
        <ul className="mt-4 space-y-1.5 text-[0.875rem] text-slate">
          {groups.map((g) => (
            <li key={g.name}>
              <strong className="text-ink">{g.name}:</strong> {g.rule.optOut}{" "}
              {"from" in g.rule && g.rule.from ? `Write fee starts ${dateLabel(g.rule.from)}. ` : ""}
              Source:{" "}
              <a href={g.rule.source.url} rel="nofollow noopener" target="_blank" className="underline underline-offset-2">
                {g.rule.source.title}
              </a>
              .
            </li>
          ))}
          <li>A reuse restarts the clock on every cache here except OpenAI&rsquo;s 12-hour one, which is only available in the Responses API.</li>
          <li>Google Cloud&rsquo;s own price list shows no cache write price for Gemini 4 Carbon. The figures here follow the Gemini API documentation, which says the fee covers all Gemini 4 models.</li>
        </ul>
      </section>
    </ToolPage>
  );
}
