import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/JsonLd";
import { PriceTable } from "@/components/PriceTable";
import { SiteHeader, PageTitle } from "@/components/SiteHeader";
import { compareHref, pairs } from "@/lib/compare";
import { modelHref, models, providerInfo, providers } from "@/lib/data";
import { dateLabel, perM, tokens, usd } from "@/lib/format";
import { chatCost, providerChanges, providerSummary } from "@/lib/insights";
import { site } from "@/lib/site";

type Params = { provider: string };

export function generateStaticParams(): Params[] {
  return providers().map((p) => ({ provider: p.slug }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { provider } = await params;
  const name = providerInfo(provider).name;
  const list = models.filter((m) => m.provider === provider);
  const min = Math.min(...list.map((m) => m.price.input));
  return {
    title: `${name} API Pricing: All ${list.length} Models per 1M Tokens`,
    description: `${name} API prices for every model, from ${perM(min)} per 1M input tokens. Input, cached input and output rates in US dollars, which model is cheapest, and recent price changes. Updated daily.`,
    alternates: { canonical: `/providers/${provider}/` },
  };
}

const ordinal = (n: number) => `${n}${n % 10 === 1 && n % 100 !== 11 ? "st" : n % 10 === 2 && n % 100 !== 12 ? "nd" : n % 10 === 3 && n % 100 !== 13 ? "rd" : "th"}`;

export default async function ProviderPage({ params }: { params: Promise<Params> }) {
  const { provider } = await params;
  const list = models.filter((m) => m.provider === provider).sort((a, b) => a.price.input - b.price.input);
  if (list.length === 0) notFound();
  const info = providerInfo(provider);
  const s = providerSummary(provider);
  const changes = providerChanges(provider);
  const versus = pairs.filter((p) => p.a.provider === provider || p.b.provider === provider).slice(0, 12);

  const qa = s
    ? [
        {
          q: `What is the cheapest ${info.name} API model?`,
          a: `${s.cheapest.name}, at ${perM(s.cheapest.price.input)} per 1M input tokens and ${perM(s.cheapest.price.output)} per 1M output tokens. A typical chat reply (1,500 tokens in, 400 out) costs about ${usd(chatCost(s.cheapest))}.`,
        },
        {
          q: `Does ${info.name} offer prompt caching or batch discounts?`,
          a: `${s.caching} of ${s.count} ${info.name} models on this site have a cached-input price and ${s.batch} have batch prices.${s.caching === 0 && s.batch === 0 ? " Repeated text and large jobs are billed at the normal rate." : ""}`,
        },
        {
          q: `Which ${info.name} model has the largest context window?`,
          a: s.biggest.contextWindow
            ? `${s.biggest.name}, with ${tokens(s.biggest.contextWindow)} tokens, roughly ${Math.round((s.biggest.contextWindow * 0.75) / 500).toLocaleString("en-US")} pages of text in one prompt.`
            : `${info.name} does not publish context windows for these models.`,
        },
      ]
    : [];

  return (
    <>
      {qa.length > 0 && (
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: qa.map((x) => ({ "@type": "Question", name: x.q, acceptedAnswer: { "@type": "Answer", text: x.a } })),
          }}
        />
      )}
      <SiteHeader>
        <PageTitle
          title={`${info.name} API pricing`}
          intro={
            <>
              {list.length} {info.name} models, cheapest input price first. US dollars per 1 million tokens.{" "}
              {info.pricingUrl && (
                <a href={info.pricingUrl} rel="nofollow noopener" target="_blank" className="text-gold underline underline-offset-2">
                  Official {info.name} pricing ↗
                </a>
              )}
            </>
          }
        />
      </SiteHeader>
      <main id="main" className="mx-auto max-w-6xl px-5 pt-10">
        {s && (
          <section aria-labelledby="overview" className="mb-10 max-w-[75ch] space-y-3 leading-relaxed text-slate [&_strong]:text-ink">
            <h2 id="overview" className="text-[1.25rem] font-[700] text-ink">
              {info.name} pricing at a glance
            </h2>
            <p>
              <strong>
                {s.count} model{s.count === 1 ? "" : "s"}
                {s.count > 1 ? `, from ${perM(s.minInput)} to ${perM(s.maxInput)} per 1M input tokens.` : `, at ${perM(s.minInput)} per 1M input tokens.`}
              </strong>{" "}
              {s.count > 2 && `Half of them cost ${perM(s.medianInput)} or less for input. `}
              The cheapest is{" "}
              <Link href={modelHref(s.cheapest)} className="font-[600] text-blue hover:underline">{s.cheapest.name}</Link>, where a typical chat reply costs about{" "}
              {usd(chatCost(s.cheapest))}
              {s.count > 1 && (
                <>
                  ; the most expensive is{" "}
                  <Link href={modelHref(s.priciest)} className="font-[600] text-blue hover:underline">{s.priciest.name}</Link> at about {usd(chatCost(s.priciest))}
                </>
              )}
              .
            </p>
            <p>
              <strong>Against other providers.</strong> {info.name}&rsquo;s cheapest model ranks {ordinal(s.entryRank)} of {s.providerCount} providers&rsquo; cheapest
              models for a typical chat reply.
            </p>
            <p>
              <strong>Discounts and features.</strong> {s.caching} of {s.count} models {s.caching === 1 ? "has" : "have"} a cached-input price and {s.batch} {s.batch === 1 ? "has" : "have"} batch prices. {s.vision} {s.vision === 1 ? "accepts" : "accept"} images and {s.reasoning} {s.reasoning === 1 ? "is a reasoning model" : "are reasoning models"}.
              {s.biggest.contextWindow ? ` The largest context window is ${tokens(s.biggest.contextWindow)} tokens, on ${s.biggest.name}.` : ""}
            </p>
          </section>
        )}

        <PriceTable rows={list} showProvider={false} />

        <div className="mt-10 grid gap-8 lg:grid-cols-2">
          {qa.length > 0 && (
            <section aria-labelledby="qa">
              <h2 id="qa" className="text-[1.25rem] font-[700]">Questions about {info.name} pricing</h2>
              <div className="mt-3 divide-y divide-rule rounded-2xl border border-rule bg-paper">
                {qa.map((x) => (
                  <div key={x.q} className="px-5 py-4">
                    <h3 className="font-[650]">{x.q}</h3>
                    <p className="mt-1 leading-relaxed text-slate">{x.a}</p>
                  </div>
                ))}
              </div>
            </section>
          )}
          <div className="space-y-8">
            <section aria-labelledby="changes">
              <h2 id="changes" className="text-[1.25rem] font-[700]">Recent {info.name} price changes</h2>
              <div className="mt-3 rounded-2xl border border-rule bg-paper px-5 py-4">
                {changes.length === 0 ? (
                  <p className="text-slate">No {info.name} price changes since we started tracking.</p>
                ) : (
                  <ul className="space-y-1.5">
                    {changes.map((c, i) => (
                      <li key={i}>
                        <span className="text-slate">{dateLabel(c.date)}:</span> {c.text}
                      </li>
                    ))}
                  </ul>
                )}
                <Link href="/changes/" className="mt-3 inline-block text-[0.875rem] font-[600] text-blue hover:underline">
                  All price changes →
                </Link>
              </div>
            </section>
            {versus.length > 0 && (
              <section aria-labelledby="versus">
                <h2 id="versus" className="text-[1.25rem] font-[700]">{info.name} models compared</h2>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {versus.map((p) => (
                    <li key={p.slug}>
                      <Link href={compareHref(p)} className="inline-block rounded-full border border-rule bg-paper px-3 py-1.5 text-[0.875rem] hover:border-blue">
                        {p.a.name} vs {p.b.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        </div>
        <p className="mt-8 text-[0.8125rem] text-slate">
          Prices come from public sources, are cross-checked and reviewed daily. See <Link href="/about/" className="underline">how it works</Link> or price your own
          workload in the <Link href="/" className="underline">calculator</Link>. Data: {site.url.replace("https://", "")}/data/models.json.
        </p>
      </main>
    </>
  );
}
