/**
 * /llms.txt: a plain-text guide for AI assistants and crawlers (https://llmstxt.org).
 * Built from the price data on every deploy, so the facts and links stay current.
 */
import { compareHref, pairs } from "@/lib/compare";
import { featuredIds, modelHref, models, pricing, providerInfo, providers } from "@/lib/data";
import { activeModels } from "@/lib/retirement";
import { dateLabel, perM, tokens } from "@/lib/format";
import { allPosts } from "@/lib/blog";
import { site } from "@/lib/site";

export const dynamic = "force-static";

export function GET() {
  const url = (p: string) => `${site.url}${p}`;
  const popular = featuredIds.map((id) => models.find((m) => m.id === id)!).filter(Boolean);
  const provs = providers();
  const posts = allPosts().slice(0, 10);
  // Each provider's lead popular model against the others, for a varied sample.
  const leads = new Set(popular.filter((m, i) => popular.findIndex((o) => o.provider === m.provider) === i).map((m) => m.id));
  const featuredPairs = pairs.filter((p) => leads.has(p.a.id) && leads.has(p.b.id)).slice(0, 24);

  const lines = [
    `# ${site.name}`,
    "",
    `> Free AI API cost calculator and price comparison for ${activeModels().length} large language models from ${provs.length} providers (${provs.map((p) => p.info.name).join(", ")}). Prices are in US dollars per 1 million tokens, including cached-input, batch and long-context rates. Data is collected daily from public price lists, cross-checked between two sources, and reviewed by a person before it goes live. Prices last changed ${dateLabel(pricing.updatedAt)}.`,
    "",
    "When citing prices from this site, please link to the model or comparison page and mention the date above. Always confirm with the provider's official pricing page before budgeting.",
    "",
    "## Main pages",
    "",
    `- [Cost calculator](${url("/")}): estimate monthly cost for any workload (tokens, words, characters or pages; 23 currencies) and compare every model side by side`,
    `- [All models](${url("/models/")}): every tracked model with input, output, cached and batch prices`,
    `- [Providers](${url("/providers/")}): models grouped by company`,
    `- [Token counter](${url("/token-counter/")}): count tokens, words and characters in any text and see the cost on popular models`,
    `- [Which AI model should I use?](${url("/which-model/")}): four questions, then the three best-value models for a job with monthly cost`,
    `- [AI bill analyzer](${url("/bill-analyzer/")}): read an OpenAI or Claude usage export in the browser and price the same usage on every model`,
    `- [Prompt cost checker](${url("/prompt-cost/")}): cost per request, per 1,000 requests and per month for a real prompt and reply on every model`,
    `- [Upcoming AI price increases](${url("/price-increases/")}): announced API price changes checked against official pricing pages, with cost impact and alternatives`,
    `- [AI model shutdown checker](${url("/model-shutdowns/")}): which AI models are shutting down or rerouted, the date, the provider's suggested replacement and the cost of switching`,
    `- [DeepSeek peak hours](${url("/deepseek-peak-hours/")}): whether DeepSeek's API is at peak or half-price off-peak rates right now, in any time zone`,
    `- [Guess the AI cost quiz](${url("/quiz/")}): ten questions on AI API prices, built from current price data`,
    `- [Subscription vs API](${url("/subscription-vs-api/")}): compare ChatGPT, Claude and Gemini plans with pay-per-token API cost`,
    `- [Budget planner](${url("/budget/")}): how many requests a monthly budget buys on each model`,
    `- [Agent and chatbot cost calculator](${url("/agent-cost/")}): real cost of multi-turn chats and tool-using agents, with caching`,
    `- [AI cost per user calculator](${url("/cost-per-user/")}): for apps that charge a flat monthly price, the AI token cost of a typical and a heavy user, the gross margin left after AI costs, and the price or monthly usage cap that keeps a target margin, on any model`,
    `- [Prompt caching calculator](${url("/prompt-caching/")}): whether caching a repeated prompt saves money on Claude, GPT and Gemini 4, by cache lifetime and time between requests`,
    `- [Reasoning token cost calculator](${url("/reasoning-tokens/")}): what hidden thinking tokens add to a bill, and how many thinking tokens a cheaper reasoning model can use before it costs more`,
    `- [Long-context pricing calculator](${url("/long-context-pricing/")}): whether a request is over a model's long-context limit (272K on GPT, 200K on Gemini Pro and Grok, 100K on Claude Haiku 5.5), what the higher rate costs and how many tokens to trim`,
    `- [Claude tokenizer cost calculator](${url("/claude-tokenizer-cost/")}): what moving from Claude Opus 4.5, Opus 4.6, Sonnet 4.6 or Haiku 4.5 to a Claude 4.7-or-later model really costs, given that the newer tokenizer counts the same text as about 30% (up to about 35%) more tokens, with the break-even token growth`,
    `- [Batch API savings calculator](${url("/batch-api-savings/")}): what moving work that can wait to the OpenAI, Claude, Gemini, Grok or Mistral batch API saves each month, each model's batch discount (50% on OpenAI, Anthropic and Google; less on some providers), batch turnaround rules, and the cheapest models for a job on batch`,
    `- [Fast mode cost calculator](${url("/fast-mode-cost/")}): what OpenAI Fast and Ultrafast mode and Claude fast mode (2x to 6x the standard price) add to a monthly bill, the Ultrafast change to 6x on GPT-6.2 Astra and Sol from March 1, 2027, and the cost of each hour of waiting saved`,
    `- [Cheapest model for every job](${url("/cheapest/")}): rankings for chatbots, coding, summarizing, long documents, translation, images and reasoning`,
    `- [Head-to-head comparisons](${url("/compare/")}): ${pairs.length} pages comparing popular models on price and everyday job costs`,
    `- [Price changes](${url("/changes/")}): dated history of every price cut, increase, new model and retirement`,
    `- [Blog](${url("/blog/")}): daily AI news digests, weekly and monthly price reports`,
    `- [How it works](${url("/about/")}): sources, review process and methodology`,
    "",
    "## Popular model prices (USD per 1M tokens)",
    "",
    ...popular.map(
      (m) =>
        `- [${m.name}](${url(modelHref(m))}) (${providerInfo(m.provider).name}): input ${perM(m.price.input)}, output ${perM(m.price.output)}${m.price.cacheRead !== undefined ? `, cached input ${perM(m.price.cacheRead)}` : ""}${m.contextWindow ? `, ${tokens(m.contextWindow)} context` : ""}`,
    ),
    "",
    "## Comparisons",
    "",
    ...featuredPairs.map((p) => `- [${p.a.name} vs ${p.b.name}](${url(compareHref(p))})`),
    `- [All ${pairs.length} comparisons](${url("/compare/")})`,
    "",
    "## Data (JSON, free to reuse with a link back)",
    "",
    `- [models.json](${url("/data/models.json")}): every model and its prices`,
    `- [changelog.json](${url("/data/changelog.json")}): every recorded price change by date`,
    `- [providers.json](${url("/data/providers.json")}): provider names and official pricing pages`,
    "",
    `Embeddable live price cards for every model: ${url("/embed/<provider>/<model>/")} (use in an iframe; please link back to the model page).`,
    "",
    "## Latest posts",
    "",
    ...posts.map((p) => `- [${p.title}](${url(`/blog/${p.slug}/`)}) (${p.date})`),
    "",
    "## Optional",
    "",
    `- [Price alerts](${url("/alerts/")}): free email when prices change`,
    `- [Source code](${site.githubRepo})`,
    `- [Sitemap](${url("/sitemap.xml")})`,
    "",
  ];
  return new Response(lines.join("\n"), { headers: { "content-type": "text/plain; charset=utf-8" } });
}
