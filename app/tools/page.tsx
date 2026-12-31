import type { Metadata } from "next";
import Link from "next/link";
import { PageTitle, SiteHeader } from "@/components/SiteHeader";
import { models } from "@/lib/data";

export const metadata: Metadata = {
  title: "Free AI Cost Tools: Calculators, Token Counter, Budget Planner",
  description: "Free tools to plan and cut AI API costs: cost calculator, token counter, subscription vs API, budget planner, agent cost calculator and cheapest-model rankings.",
  alternates: { canonical: "/tools/" },
};

const TOOLS = [
  { href: "/", emoji: "🧮", title: "AI API cost calculator", text: `Monthly cost of any workload on ${models.length} models, side by side.` },
  { href: "/which-model/", emoji: "🧭", title: "Which AI model should I use?", text: "Answer 4 quick questions and get the 3 best-value models for your job." },
  { href: "/bill-analyzer/", emoji: "🧾", title: "AI bill analyzer", text: "Drop in your OpenAI or Claude usage export and see what switching would save." },
  { href: "/prompt-cost/", emoji: "✍️", title: "Prompt cost checker", text: "Paste your real prompt and reply. Cost per request on every model." },
  { href: "/token-counter/", emoji: "🔢", title: "Token counter", text: "Paste text to count tokens and see what it costs to send." },
  { href: "/subscription-vs-api/", emoji: "⚖️", title: "Subscription vs API", text: "Is ChatGPT Plus, Claude Pro or Gemini cheaper than paying per token?" },
  { href: "/cost-per-user/", emoji: "👥", title: "AI cost per user", text: "What each user costs you in tokens, your margin, and the price or cap that protects it." },
  { href: "/budget/", emoji: "💰", title: "Budget planner", text: "How many chats, summaries or requests your monthly budget buys." },
  { href: "/agent-cost/", emoji: "🤖", title: "Agent & chatbot cost", text: "The real cost of long chats and tool-using agents, with caching." },
  { href: "/prompt-caching/", emoji: "♻️", title: "Prompt caching calculator", text: "Does caching pay off for your prompt, and which cache lifetime is cheapest?" },
  { href: "/reasoning-tokens/", emoji: "🧠", title: "Reasoning token cost", text: "What hidden thinking tokens add to your bill, and when a cheaper model costs more." },
  { href: "/batch-api-savings/", emoji: "📦", title: "Batch API savings", text: "What sending work that can wait through the batch API saves, and each provider's real discount." },
  { href: "/fast-mode-cost/", emoji: "⚡", title: "Fast mode cost", text: "What OpenAI Ultrafast or Claude fast mode adds to your bill, and what each hour saved costs." },
  { href: "/long-context-pricing/", emoji: "📏", title: "Long-context pricing", text: "Is your prompt over the 272K or 200K limit where the whole request costs more?" },
  { href: "/claude-tokenizer-cost/", emoji: "🔤", title: "Claude tokenizer cost", text: "Newer Claude models count about 30% more tokens. See if the switch really saves." },
  { href: "/cheapest/", emoji: "🏷️", title: "Cheapest model for every job", text: "Rankings for chatbots, coding, documents, translation and more." },
  { href: "/compare/", emoji: "🆚", title: "Head-to-head comparisons", text: "Two popular models compared on price and everyday jobs." },
  { href: "/price-increases/", emoji: "⏰", title: "Upcoming price increases", text: "Announced AI price changes with a countdown and cheaper alternatives." },
  { href: "/model-shutdowns/", emoji: "⏳", title: "Model shutdown checker", text: "Paste your code. See which AI models are ending, when, and what the switch costs." },
  { href: "/deepseek-peak-hours/", emoji: "🌙", title: "DeepSeek peak hours clock", text: "Is it half-price off-peak right now, in your time zone?" },
  { href: "/quiz/", emoji: "🎯", title: "Guess the AI cost quiz", text: "10 quick questions on what AI really costs. Share your score." },
  { href: "/changes/", emoji: "📈", title: "Price changes", text: "Every price cut, increase and new model, by date." },
];

export default function ToolsPage() {
  return (
    <>
      <SiteHeader>
        <PageTitle title="Free AI cost tools" intro="Everything here is free, needs no sign-up and runs in your browser. Prices update daily." />
      </SiteHeader>
      <main id="main" className="mx-auto max-w-6xl px-5 pt-8">
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {TOOLS.map((t) => (
            <li key={t.href}>
              <Link href={t.href} className="block h-full rounded-2xl border border-rule bg-paper p-5 transition-colors hover:border-blue">
                <span aria-hidden="true" className="text-[1.75rem]">
                  {t.emoji}
                </span>
                <h2 className="mt-2 text-[1.0625rem] font-[700]">{t.title}</h2>
                <p className="mt-1 text-[0.9375rem] text-slate">{t.text}</p>
              </Link>
            </li>
          ))}
        </ul>
      </main>
    </>
  );
}
