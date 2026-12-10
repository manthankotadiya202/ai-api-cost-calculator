import type { Metadata } from "next";
import Link from "next/link";
import { PriceTable } from "@/components/PriceTable";
import { SiteHeader, PageTitle } from "@/components/SiteHeader";
import { models, pricing, providers } from "@/lib/data";
import { dateLabel } from "@/lib/format";
import { providerColor } from "@/lib/providers";

export const metadata: Metadata = {
  title: "LLM API Pricing Table 2026: Every Model per 1M Tokens",
  description: `Input, cached input and output prices for ${models.length} AI models from OpenAI, Anthropic, Google, xAI, DeepSeek, Mistral and more, in US dollars per 1M tokens. Updated daily.`,
  alternates: { canonical: "/models/" },
};

export default function ModelsPage() {
  const groups = providers();
  return (
    <>
      <SiteHeader>
        <PageTitle
          title="LLM API prices for every model"
          intro={
            <>
              US dollars per 1 million tokens. {models.length} models, last changed {dateLabel(pricing.updatedAt)}. To price a
              workload, use the <Link href="/" className="text-gold underline underline-offset-2">calculator</Link>.
            </>
          }
        />
        <nav aria-label="Jump to provider" className="mt-6 flex flex-wrap gap-2">
          {groups.map((g) => (
            <a key={g.slug} href={`#${g.slug}`} className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-[0.875rem] hover:bg-white/20">
              <span aria-hidden="true" className="size-2 rounded-full" style={{ background: providerColor(g.slug) }} />
              {g.info.name} <span className="text-white/60">{g.count}</span>
            </a>
          ))}
        </nav>
      </SiteHeader>
      <main id="main" className="mx-auto max-w-6xl px-5">
        {groups.map((g) => (
          <section key={g.slug} id={g.slug} className="mt-10 scroll-mt-6">
            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="flex items-center gap-2.5 text-[1.375rem] font-[700]">
                <span aria-hidden="true" className="size-3 rounded-full" style={{ background: providerColor(g.slug) }} />
                <Link href={`/providers/${g.slug}/`} className="hover:text-blue">
                  {g.info.name}
                </Link>
              </h2>
              {g.info.pricingUrl && (
                <a href={g.info.pricingUrl} rel="nofollow noopener" target="_blank" className="text-[0.875rem] font-[600] text-blue hover:underline">
                  Official pricing page ↗
                </a>
              )}
            </div>
            <PriceTable rows={models.filter((m) => m.provider === g.slug).sort((a, b) => a.price.input - b.price.input)} showProvider={false} />
          </section>
        ))}
      </main>
    </>
  );
}
