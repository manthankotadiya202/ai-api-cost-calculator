import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { PageTitle, SiteHeader } from "@/components/SiteHeader";
import { models, providerInfo } from "@/lib/data";
import { featuredIds } from "@/lib/data";
import { dateLabel } from "@/lib/format";
import { site } from "@/lib/site";
import subs from "@/data/subscriptions.json";
import { SubscriptionTool, type ProviderPlans } from "./SubscriptionTool";

export const metadata: Metadata = {
  title: "ChatGPT Plus vs API, Claude Pro vs API: Which Is Cheaper?",
  description:
    "Free calculator: compare ChatGPT, Claude and Gemini subscriptions with paying for the API by usage. See your monthly API cost and the break-even point.",
  alternates: { canonical: "/subscription-vs-api/" },
};

const QA = [
  {
    q: "Is the API cheaper than ChatGPT Plus or Claude Pro?",
    a: "For light and medium use, usually yes: a few chats a day often costs a few dollars a month on the API. Heavy daily use with long conversations can cost more than a $20 plan, because every message resends the whole chat history.",
  },
  {
    q: "Does a ChatGPT or Claude subscription include API access?",
    a: "No. Chat subscriptions and the API are billed separately. You pay for API usage per token on top of any plan.",
  },
  {
    q: "Why do long chats cost more on the API?",
    a: "Each new message sends the full conversation so far as input. A 20-message chat sends the first message 20 times. Prompt caching makes the repeated part much cheaper.",
  },
];

export default function SubscriptionVsApiPage() {
  const byId = new Map(models.map((m) => [m.id, m]));
  const providers: ProviderPlans[] = subs.providers.map((p) => {
    const list = models.filter((m) => m.provider === p.provider);
    const featured = featuredIds.filter((id) => id.startsWith(`${p.provider}/`)).map((id) => byId.get(id)!).filter(Boolean);
    const rest = list.filter((m) => !featured.includes(m)).sort((a, b) => a.name.localeCompare(b.name));
    return {
      provider: p.provider,
      app: p.app,
      providerName: providerInfo(p.provider).name,
      defaultModel: byId.has(p.defaultModel) ? p.defaultModel : (featured[0] ?? list[0]).id,
      plans: p.plans,
      models: [...featured, ...rest],
    };
  });
  const sources = subs.providers.flatMap((p) => p.sources);

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            { "@type": "WebApplication", name: "Subscription vs API cost calculator", url: `${site.url}/subscription-vs-api/`, applicationCategory: "FinanceApplication", operatingSystem: "Any", offers: { "@type": "Offer", price: "0", priceCurrency: "USD" } },
            { "@type": "FAQPage", mainEntity: QA.map((x) => ({ "@type": "Question", name: x.q, acceptedAnswer: { "@type": "Answer", text: x.a } })) },
          ],
        }}
      />
      <SiteHeader>
        <PageTitle
          title="Subscription vs API: which is cheaper?"
          intro="Compare ChatGPT, Claude and Gemini plans with paying for the API by what you use. Enter how you chat and see your monthly cost both ways."
        />
      </SiteHeader>
      <main id="main" className="mx-auto max-w-6xl px-5 pt-8">
        <SubscriptionTool providers={providers} />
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
          <p className="mt-4 text-[0.8125rem] text-slate">
            Plan prices checked {dateLabel(subs.checked)}:{" "}
            {sources.map((s, i) => (
              <span key={s}>
                <a href={s} rel="noopener" target="_blank" className="underline underline-offset-2">
                  {new URL(s).hostname}
                </a>
                {i < sources.length - 1 ? ", " : "."}
              </span>
            ))}{" "}
            API prices come from our <Link href="/models/" className="underline underline-offset-2">model pages</Link>.
          </p>
        </section>
      </main>
    </>
  );
}
