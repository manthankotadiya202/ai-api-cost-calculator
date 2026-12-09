import Link from "next/link";
import { Calculator } from "@/components/Calculator";
import { AdSlot } from "@/components/AdSlot";
import { JsonLd } from "@/components/JsonLd";
import { models, pricing, providers } from "@/lib/data";
import { dateLabel } from "@/lib/format";
import { site } from "@/lib/site";

export default function Home() {
  const providerOptions = providers().map((p) => ({ slug: p.slug, name: p.info.name }));
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebApplication",
          name: site.name,
          url: site.url,
          applicationCategory: "DeveloperApplication",
          operatingSystem: "Any",
          offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
          description: site.description,
        }}
      />
      <div className="pb-8 pt-10 sm:pt-14">
        <h1 className="max-w-[20ch] text-[2.25rem] font-[750] leading-[1.08] tracking-[-0.025em] sm:text-[3.25rem]">
          What will your AI API usage cost each month?
        </h1>
        <p className="mt-4 max-w-[60ch] text-[1.0625rem] leading-relaxed text-slate">
          Describe one request and how often you send it. We price it on {models.length} models from {providerOptions.length}{" "}
          providers, using their published per-token rates, cached-input discounts, batch prices and long-context tiers. Prices
          last changed on {dateLabel(pricing.updatedAt)}.
        </p>
      </div>

      <Calculator models={models} providers={providerOptions} />

      <AdSlot />

      <article className="prose-page mt-16 grid gap-x-12 md:grid-cols-2">
        <section>
          <h2>How the estimate works</h2>
          <p>
            AI APIs bill per token, with separate rates for what you send (input) and what the model writes back (output).
            Output usually costs 4 to 8 times more than input, so a short prompt that produces a long answer can cost more
            than a long prompt with a short answer.
          </p>
          <p>
            Cost per request = input tokens × input price + output tokens × output price, with prices quoted per 1 million
            tokens. We multiply by your requests per day and by 30 days.
          </p>
        </section>
        <section>
          <h2>Cached input and batch prices</h2>
          <p>
            If many requests start with the same text, such as a long system prompt or a document, most providers bill the
            repeated part at a lower cached rate. Set the cached share to see the effect. Some providers also charge extra the
            first time text is written to the cache; that one-off cost is not included.
          </p>
          <p>
            Batch APIs return results within about 24 hours in exchange for roughly half price. Tick the batch option to use
            those rates where a model has them.
          </p>
        </section>
        <section>
          <h2>Long prompts can cost more</h2>
          <p>
            Some models charge a higher rate once a prompt passes a size limit, often 200,000 or 272,000 tokens. When your input
            crosses that limit the row is marked &ldquo;long-context rate&rdquo; and priced at the higher tier.
          </p>
        </section>
        <section>
          <h2>Where the prices come from</h2>
          <p>
            Prices are pulled every day from public sources and cross-checked against a second source. Every change is
            reviewed by a person before it goes live, and each one is listed on the{" "}
            <Link href="/changes/">price changes</Link> page. Read more on <Link href="/about/">how it works</Link>.
          </p>
        </section>
      </article>
    </>
  );
}
