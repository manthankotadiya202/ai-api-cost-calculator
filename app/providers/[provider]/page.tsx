import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PriceTable } from "@/components/PriceTable";
import { models, providerInfo, providers } from "@/lib/data";

type Params = { provider: string };

export function generateStaticParams(): Params[] {
  return providers().map((p) => ({ provider: p.slug }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { provider } = await params;
  const name = providerInfo(provider).name;
  return {
    title: `${name} API pricing: all models per 1M tokens`,
    description: `Input, cached input and output prices for every ${name} model, in US dollars per 1M tokens.`,
    alternates: { canonical: `/providers/${provider}/` },
  };
}

export default async function ProviderPage({ params }: { params: Promise<Params> }) {
  const { provider } = await params;
  const list = models.filter((m) => m.provider === provider).sort((a, b) => a.price.input - b.price.input);
  if (list.length === 0) notFound();
  const info = providerInfo(provider);
  return (
    <div className="pt-10">
      <h1 className="text-[2.25rem] font-[750] leading-tight tracking-[-0.02em]">{info.name} API pricing</h1>
      <p className="mt-3 max-w-[64ch] text-slate">
        {list.length} {info.name} models, cheapest input price first. Prices in US dollars per 1 million tokens.{" "}
        {info.pricingUrl && (
          <a href={info.pricingUrl} rel="nofollow noopener" target="_blank" className="text-cobalt underline underline-offset-2">
            Official {info.name} pricing
          </a>
        )}
      </p>
      <div className="mt-8">
        <PriceTable rows={list} showProvider={false} />
      </div>
    </div>
  );
}
