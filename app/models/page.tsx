import type { Metadata } from "next";
import Link from "next/link";
import { PriceTable } from "@/components/PriceTable";
import { models, pricing, providers } from "@/lib/data";
import { dateLabel } from "@/lib/format";

export const metadata: Metadata = {
  title: "LLM API pricing table: every model, per 1M tokens",
  description: `Input, cached input and output prices for ${models.length} AI models from OpenAI, Anthropic, Google, xAI, DeepSeek, Mistral and more, in US dollars per 1M tokens.`,
  alternates: { canonical: "/models/" },
};

export default function ModelsPage() {
  const groups = providers();
  return (
    <div className="pt-10">
      <h1 className="text-[2.25rem] font-[750] leading-tight tracking-[-0.02em]">LLM API prices for every model</h1>
      <p className="mt-3 max-w-[64ch] text-slate">
        US dollars per 1 million tokens. {models.length} models, last changed {dateLabel(pricing.updatedAt)}. To see what a
        workload costs, use the <Link href="/" className="text-cobalt underline underline-offset-2">calculator</Link>.
      </p>
      <nav aria-label="Providers" className="mt-6 flex flex-wrap gap-x-5 gap-y-1 text-[0.9375rem]">
        {groups.map((g) => (
          <a key={g.slug} href={`#${g.slug}`} className="text-cobalt underline-offset-2 hover:underline">
            {g.info.name} ({g.count})
          </a>
        ))}
      </nav>
      {groups.map((g) => (
        <section key={g.slug} id={g.slug} className="mt-10 scroll-mt-6">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-[1.375rem] font-[650]">
              <Link href={`/providers/${g.slug}/`} className="hover:text-cobalt">
                {g.info.name}
              </Link>
            </h2>
            {g.info.pricingUrl && (
              <a href={g.info.pricingUrl} rel="nofollow noopener" target="_blank" className="text-[0.875rem] text-cobalt underline underline-offset-2">
                Official pricing page
              </a>
            )}
          </div>
          <PriceTable rows={models.filter((m) => m.provider === g.slug).sort((a, b) => a.price.input - b.price.input)} showProvider={false} />
        </section>
      ))}
    </div>
  );
}
