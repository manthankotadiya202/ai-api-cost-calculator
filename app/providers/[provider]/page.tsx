import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PriceTable } from "@/components/PriceTable";
import { SiteHeader, PageTitle } from "@/components/SiteHeader";
import { models, providerInfo, providers } from "@/lib/data";
import { perM } from "@/lib/format";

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
    description: `${name} API prices for every model, from ${perM(min)} per 1M input tokens. Input, cached input and output rates in US dollars, updated daily.`,
    alternates: { canonical: `/providers/${provider}/` },
  };
}

export default async function ProviderPage({ params }: { params: Promise<Params> }) {
  const { provider } = await params;
  const list = models.filter((m) => m.provider === provider).sort((a, b) => a.price.input - b.price.input);
  if (list.length === 0) notFound();
  const info = providerInfo(provider);
  return (
    <>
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
        <PriceTable rows={list} showProvider={false} />
      </main>
    </>
  );
}
