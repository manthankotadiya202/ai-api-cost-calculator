import Link from "next/link";
import { Calculator } from "@/components/calc/Calculator";
import { AdSlot } from "@/components/AdSlot";
import { AlertSignup } from "@/components/AlertSignup";
import { JsonLd } from "@/components/JsonLd";
import { SiteHeader } from "@/components/SiteHeader";
import { CoinMark } from "@/components/Logo";
import { CostPerToken } from "@/components/CostPerToken";
import { featuredIds, modelHref, models, pricing, providers } from "@/lib/data";
import { dateLabel, perM } from "@/lib/format";
import { providerColor } from "@/lib/providers";
import { site } from "@/lib/site";
import { tiny, tokenCostSummary } from "@/lib/token-cost";
import { activeModels } from "@/lib/retirement";

const FAQ = [
  {
    q: "How is AI API cost calculated?",
    a: "AI APIs bill per token, with one price for the text you send (input) and a higher price for the text the model writes (output). Cost per request = input tokens × input price + output tokens × output price, with prices quoted per 1 million tokens. Multiply by requests per day and 30 days for a monthly estimate.",
  },
  {
    q: "What is a token?",
    a: "A token is a piece of text the model reads or writes. In English, one token is about 4 characters or three quarters of a word, so a 100-word paragraph is about 130 tokens and a typed page of 500 words is about 670 tokens. Languages such as German, Hindi, Japanese or Arabic usually need more tokens for the same text, so budget 20–100% extra. Use the Words, Characters or Pages switch in the calculator if you don't want to think in tokens.",
  },
  {
    q: "How can I lower my AI API bill?",
    a: "Four things make the biggest difference: pick the smallest model that does the job well, keep prompts short and reuse the same opening text so it is served from the cache, cap the length of answers since output is the expensive part, and send work that can wait through the batch API at about half price.",
  },
  {
    q: "What is cached input and how much does it save?",
    a: "When many requests start with the same text, such as a long system prompt or a document, most providers bill the repeated part at a much lower cached rate, often 75–90% less. Set the cached input percentage in the calculator to see the saving.",
  },
  {
    q: "What are batch API prices?",
    a: "Batch APIs process requests within about 24 hours instead of instantly, in exchange for roughly half price. They suit jobs that do not need an immediate answer, such as classifying or summarizing large datasets.",
  },
  {
    q: "Why do output tokens cost more than input tokens?",
    a: "Generating text takes more computing work than reading it, so providers charge 4 to 8 times more for output. A short prompt that produces a long answer can cost more than a long prompt with a short answer.",
  },
  {
    q: "How often are the prices updated?",
    a: `Prices are checked every day against public sources and cross-checked with a second source. Each change is reviewed by a person before it goes live and is listed on the price changes page. Prices last changed on ${dateLabel(pricing.updatedAt)}.`,
  },
];

const COINS = [
  { left: "4%", top: "6%", size: 84, r: "-12deg", delay: "0s" },
  { left: "26%", top: "58%", size: 52, r: "18deg", delay: "0.12s" },
  { left: "44%", top: "0%", size: 40, r: "6deg", delay: "0.24s" },
  { left: "56%", top: "36%", size: 108, r: "-6deg", delay: "0.06s" },
  { left: "84%", top: "4%", size: 60, r: "14deg", delay: "0.18s" },
  { left: "88%", top: "70%", size: 36, r: "-20deg", delay: "0.3s" },
];

export default function Home() {
  const tc = tokenCostSummary();
  const faq = [
    {
      q: "How much does an AI token cost?",
      a: `As of ${dateLabel(pricing.updatedAt)}, AI models cost from ${perM(tc.input.min)} to ${perM(tc.input.max)} per million input tokens and ${perM(tc.output.min)} to ${perM(tc.output.max)} per million output tokens across the ${tc.count} current models we price. The median model charges ${perM(tc.input.median)} per million input tokens and ${perM(tc.output.median)} per million output tokens.`,
    },
    {
      q: "What is the cost of a single AI token?",
      a: `A single token costs between ${tiny(tc.input.min / 1e6)} and ${tiny(tc.output.max / 1e6)}, depending on the model and whether it is an input or output token. Because one token is so cheap, providers quote prices per million tokens; a million tokens is roughly 750,000 English words.`,
    },
    ...FAQ,
  ];
  const providerList = providers();
  const providerOptions = providerList.map((p) => ({ slug: p.slug, name: p.info.name }));
  const popular = featuredIds.map((id) => models.find((m) => m.id === id)!).filter(Boolean);

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            { "@type": "WebSite", "@id": `${site.url}/#website`, url: site.url, name: site.name, description: site.description },
            {
              "@type": "Organization",
              "@id": `${site.url}/#org`,
              name: site.name,
              url: site.url,
              logo: `${site.url}/icon-512.png`,
              founder: { "@type": "Person", name: site.owner },
            },
            {
              "@type": "WebApplication",
              name: `${site.name} calculator`,
              url: site.url,
              applicationCategory: "DeveloperApplication",
              operatingSystem: "Any",
              offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
              description: site.description,
            },
            {
              "@type": "FAQPage",
              mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
            },
          ],
        }}
      />

      <SiteHeader tall>
        <div className="relative grid items-center gap-8 pt-12 sm:pt-16 lg:grid-cols-[1.2fr_1fr]">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[0.8125rem] text-white/85">
              <span className="size-2 rounded-full bg-mint" aria-hidden="true" />
              {activeModels().length} models from {providerList.length} providers, updated {dateLabel(pricing.updatedAt)}
            </p>
            <h1 className="mt-4 max-w-[17ch] text-[2.375rem] font-[800] leading-[1.04] tracking-[-0.03em] sm:text-[3.5rem]">
              AI cost per token, for every model.
            </h1>
            <p className="mt-3 text-[1.25rem] font-[650] text-gold">Know what your AI API bill will be before it arrives.</p>
            <p className="mt-4 max-w-[52ch] text-[1.0625rem] leading-relaxed text-white/75">
              Enter your usage once and see the monthly cost on every major model: OpenAI, Claude, Gemini, Grok, DeepSeek,
              Mistral and more. Free, no sign-up.
            </p>
          </div>
          {/* Decorative coin cluster */}
          <div aria-hidden="true" className="relative hidden h-64 lg:block">
            {COINS.map((c, i) => (
              <span
                key={i}
                className="coin absolute"
                style={{ left: c.left, top: c.top, ["--r" as string]: c.r, animationDelay: `${c.delay}, calc(${c.delay} + 0.8s)` }}
              >
                <CoinMark size={c.size} />
              </span>
            ))}
          </div>
        </div>
      </SiteHeader>

      <main id="main" className="mx-auto max-w-6xl px-5">
        <Calculator models={activeModels()} providers={providerOptions} featured={featuredIds} />

        <CostPerToken updated={pricing.updatedAt} />

        <AdSlot />

        <AlertSignup providers={providerOptions} />

        <section aria-labelledby="popular-title" className="mt-16">
          <h2 id="popular-title" className="text-[1.375rem] font-[700]">
            Popular model pricing pages
          </h2>
          <p className="mt-1 text-slate">Rates per 1 million tokens. Open a model for cached, batch and long-prompt prices and cost examples.</p>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {popular.map((m) => (
              <li key={m.id}>
                <Link href={modelHref(m)} className="group flex items-center justify-between gap-3 rounded-xl border border-rule bg-paper px-4 py-3 transition-colors hover:border-blue">
                  <span className="min-w-0">
                    <span className="flex items-center gap-2 font-[650] group-hover:text-blue">
                      <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full" style={{ background: providerColor(m.provider) }} />
                      <span className="truncate">{m.name}</span>
                    </span>
                    <span className="block pl-[1.125rem] text-[0.8125rem] text-slate">{providerOptions.find((p) => p.slug === m.provider)?.name}</span>
                  </span>
                  <span className="shrink-0 text-right text-[0.8125rem] text-slate">
                    <span className="block font-[650] text-ink">{perM(m.price.input)} in</span>
                    {perM(m.price.output)} out
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex flex-wrap gap-2">
            {providerList.map((p) => (
              <Link key={p.slug} href={`/providers/${p.slug}/`} className="inline-flex items-center gap-1.5 rounded-full border border-rule bg-paper px-3 py-1.5 text-[0.875rem] hover:border-blue">
                <span aria-hidden="true" className="size-2 rounded-full" style={{ background: providerColor(p.slug) }} />
                {p.info.name} pricing
              </Link>
            ))}
          </div>
        </section>

        <section aria-labelledby="faq-title" className="mt-16">
          <h2 id="faq-title" className="text-[1.375rem] font-[700]">
            Questions about AI API pricing
          </h2>
          <div className="mt-4 divide-y divide-rule rounded-2xl border border-rule bg-paper">
            {faq.map((f) => (
              <details key={f.q} className="group px-5 py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-[650] [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <span aria-hidden="true" className="text-slate transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="mt-2 max-w-[70ch] leading-relaxed text-slate">{f.a}</p>
              </details>
            ))}
          </div>
          <p className="mt-4 text-[0.9375rem] text-slate">
            Want the details on where the numbers come from? Read <Link href="/about/" className="text-blue underline underline-offset-2">how it works</Link> or see every{" "}
            <Link href="/changes/" className="text-blue underline underline-offset-2">price change</Link>.
          </p>
        </section>
      </main>
    </>
  );
}
