import type { Metadata } from "next";
import { JsonLd } from "@/components/JsonLd";
import { PageTitle, SiteHeader } from "@/components/SiteHeader";
import { featuredIds, modelHref, models, providerInfo } from "@/lib/data";
import { providerColor } from "@/lib/providers";
import { site } from "@/lib/site";
import { AgentTool, type AgentModel } from "./AgentTool";

export const metadata: Metadata = {
  title: "AI Agent & Chatbot Cost Calculator: The Real Cost of Long Chats",
  description:
    "Free calculator for the real cost of AI chatbots and agents: growing chat history, tool definitions, tool calls, retries and prompt caching, on GPT, Claude, Gemini and more.",
  alternates: { canonical: "/agent-cost/" },
};

const QA = [
  {
    q: "Why do AI agents cost so much more than expected?",
    a: "Every turn resends the whole conversation, and every tool call is another model call that resends it again, along with the tool definitions. A 4-turn agent with 5 tool calls per turn makes 24 model calls, not 4.",
  },
  {
    q: "How much does prompt caching save on agents?",
    a: "A lot. Most of each call is text the model has already seen (instructions, tool schemas, history). With caching, that part is billed at a small fraction of the input price, often cutting agent bills by half or more.",
  },
  {
    q: "What is not included in this estimate?",
    a: "Reasoning or thinking tokens, long-context surcharges above a model's threshold, and fees for tools such as web search. Treat the result as a floor and test with real traffic.",
  },
];

export default function AgentCostPage() {
  const list: AgentModel[] = featuredIds
    .map((id) => models.find((m) => m.id === id))
    .filter((m): m is NonNullable<typeof m> => Boolean(m))
    .map((m) => ({ ...m, providerName: providerInfo(m.provider).name, color: providerColor(m.provider), href: modelHref(m) }));
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            { "@type": "WebApplication", name: "AI agent and chatbot cost calculator", url: `${site.url}/agent-cost/`, applicationCategory: "DeveloperApplication", operatingSystem: "Any", offers: { "@type": "Offer", price: "0", priceCurrency: "USD" } },
            { "@type": "FAQPage", mainEntity: QA.map((x) => ({ "@type": "Question", name: x.q, acceptedAnswer: { "@type": "Answer", text: x.a } })) },
          ],
        }}
      />
      <SiteHeader>
        <PageTitle
          title="AI agent & chatbot cost calculator"
          intro="Chats and agents resend the whole conversation on every call, so they cost far more than one request per message. See the real number, and how much caching saves."
        />
      </SiteHeader>
      <main id="main" className="mx-auto max-w-6xl px-5 pt-8">
        <AgentTool models={list} />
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
