import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { PageTitle, SiteHeader } from "@/components/SiteHeader";
import { featuredIds, modelHref, models, providerInfo } from "@/lib/data";
import { providerColor } from "@/lib/providers";
import { site } from "@/lib/site";
import { TokenCounterTool, type PricedModel } from "./TokenCounterTool";

export const metadata: Metadata = {
  title: "Token Counter: Count Tokens and Cost for GPT, Claude and Gemini",
  description:
    "Free token counter. Paste any text to count tokens, words and characters, and see what it costs to send to GPT, Claude, Gemini, Grok, DeepSeek and more. Runs in your browser.",
  alternates: { canonical: "/token-counter/" },
};

const QA = [
  {
    q: "What is a token?",
    a: "A token is the unit AI models read and write. It is usually a word or part of a word: short common words are one token, while long or rare words are split into several. AI APIs charge per token, separately for the text you send (input) and the text you get back (output).",
  },
  {
    q: "How many words is 1,000 tokens?",
    a: "About 750 English words. A useful rule of thumb is one token per four characters, or three quarters of a word. Code, numbers and non-English text usually take more tokens per word.",
  },
  {
    q: "Why do Claude and Gemini count a different number of tokens?",
    a: "Each company trains its own tokenizer, so the same text splits into a different number of tokens. This page counts exactly with OpenAI's current tokenizer; Claude and Gemini often come out 10 to 30 percent higher for the same text.",
  },
  {
    q: "Is my text sent anywhere?",
    a: "No. Counting happens entirely in your browser. Nothing you paste is uploaded or stored.",
  },
];

export default function TokenCounterPage() {
  const priced: PricedModel[] = featuredIds
    .map((id) => models.find((m) => m.id === id))
    .filter((m): m is NonNullable<typeof m> => Boolean(m))
    .map((m) => ({
      id: m.id,
      name: m.name,
      provider: m.provider,
      providerName: providerInfo(m.provider).name,
      color: providerColor(m.provider),
      href: modelHref(m),
      input: m.price.input,
      output: m.price.output,
    }));

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "WebApplication",
              name: "AI Token Counter",
              url: `${site.url}/token-counter/`,
              applicationCategory: "DeveloperApplication",
              operatingSystem: "Any",
              offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
              description: "Count tokens, words and characters and see the API cost on popular AI models.",
            },
            { "@type": "FAQPage", mainEntity: QA.map((x) => ({ "@type": "Question", name: x.q, acceptedAnswer: { "@type": "Answer", text: x.a } })) },
          ],
        }}
      />
      <SiteHeader>
        <PageTitle
          title="Token counter"
          intro="Paste any text to count its tokens, words and characters, and see what it costs to send to the most popular AI models. Free, and nothing leaves your browser."
        />
      </SiteHeader>
      <main id="main" className="mx-auto max-w-6xl px-5 pt-8">
        <TokenCounterTool models={priced} />

        <section aria-labelledby="qa" className="mt-12 max-w-3xl">
          <h2 id="qa" className="text-[1.25rem] font-[700]">
            Questions about tokens
          </h2>
          <div className="mt-3 divide-y divide-rule rounded-2xl border border-rule bg-paper">
            {QA.map((x) => (
              <div key={x.q} className="px-5 py-4">
                <h3 className="font-[650]">{x.q}</h3>
                <p className="mt-1 leading-relaxed text-slate">{x.a}</p>
              </div>
            ))}
          </div>
          <p className="mt-4 text-[0.9375rem]">
            Want monthly costs instead? Use the <Link href="/" className="font-[600] text-blue hover:underline">AI API cost calculator</Link> or compare two models on the{" "}
            <Link href="/compare/" className="font-[600] text-blue hover:underline">comparisons page</Link>.
          </p>
        </section>
      </main>
    </>
  );
}
