import type { Metadata } from "next";
import { JsonLd } from "@/components/JsonLd";
import { PageTitle, SiteHeader } from "@/components/SiteHeader";
import { featuredIds, isIndexable, modelHref, models, providerInfo } from "@/lib/data";
import { providerColor } from "@/lib/providers";
import { site } from "@/lib/site";
import { BudgetTool, type BudgetModel } from "./BudgetTool";

export const metadata: Metadata = {
  title: "AI API Budget Planner: How Much AI Does Your Budget Buy?",
  description:
    "Free AI budget calculator. Enter a monthly budget and see how many chats, summaries, emails or requests it buys on GPT, Claude, Gemini, DeepSeek and more.",
  alternates: { canonical: "/budget/" },
};

const QA = [
  {
    q: "How many AI requests can I make for $50 a month?",
    a: "It depends on the model and the size of each request. A short chatbot reply on a budget model costs a tiny fraction of a cent, so $50 can buy hundreds of thousands of requests; a long document on a flagship model can cost several cents each.",
  },
  {
    q: "How do I make an AI budget go further?",
    a: "Pick the smallest model that does the job well, keep prompts short, cache text you send every time (instructions, FAQs), and use batch pricing for work that can wait a few hours.",
  },
];

export default function BudgetPage() {
  const list: BudgetModel[] = models
    .filter((m) => isIndexable(m) && (m.price.input > 0 || m.price.output > 0))
    .map((m) => ({
      id: m.id,
      name: m.name,
      providerName: providerInfo(m.provider).name,
      color: providerColor(m.provider),
      href: modelHref(m),
      popular: featuredIds.includes(m.id),
      price: m.price,
      longContext: m.longContext,
    }));
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            { "@type": "WebApplication", name: "AI API budget planner", url: `${site.url}/budget/`, applicationCategory: "FinanceApplication", operatingSystem: "Any", offers: { "@type": "Offer", price: "0", priceCurrency: "USD" } },
            { "@type": "FAQPage", mainEntity: QA.map((x) => ({ "@type": "Question", name: x.q, acceptedAnswer: { "@type": "Answer", text: x.a } })) },
          ],
        }}
      />
      <SiteHeader>
        <PageTitle title="AI budget planner" intro="Start from what you can spend. See how many chats, summaries or requests a month each AI model gives you for that budget." />
      </SiteHeader>
      <main id="main" className="mx-auto max-w-6xl px-5 pt-8">
        <BudgetTool models={list} />
        <section aria-labelledby="qa" className="mt-12 max-w-3xl">
          <h2 id="qa" className="text-[1.25rem] font-[700]">
            Questions
          </h2>
          <div className="mt-3 divide-y divide-rule rounded-2xl border border-rule bg-paper">
            {QA.map((x) => (
              <div key={x.q} className="px-5 py-4">
                <h3 className="font-[650]">{x.q}</h3>
                <p className="mt-1 leading-relaxed text-slate">{x.a}</p>
              </div>
            ))}
          </div>
        </section>
      </main>
    </>
  );
}
