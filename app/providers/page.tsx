import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader, PageTitle } from "@/components/SiteHeader";
import { models, providers } from "@/lib/data";
import { perM } from "@/lib/format";
import { providerColor } from "@/lib/providers";

export const metadata: Metadata = {
  title: "AI API Providers Compared: Price Ranges per 1M Tokens",
  description: "Compare AI API providers by price: the cheapest and most expensive model from OpenAI, Anthropic, Google, xAI, DeepSeek, Mistral and more.",
  alternates: { canonical: "/providers/" },
};

export default function ProvidersPage() {
  return (
    <>
      <SiteHeader>
        <PageTitle title="AI API providers" intro="Input price range per 1 million tokens for each provider we track." />
      </SiteHeader>
      <main id="main" className="mx-auto max-w-6xl px-5 pt-10">
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {providers().map((p) => {
            const list = models.filter((m) => m.provider === p.slug);
            const ins = list.map((m) => m.price.input);
            const color = providerColor(p.slug);
            return (
              <li key={p.slug}>
                <Link href={`/providers/${p.slug}/`} className="group block overflow-hidden rounded-2xl border border-rule bg-paper transition-colors hover:border-blue">
                  <span aria-hidden="true" className="block h-1.5" style={{ background: color }} />
                  <span className="block p-5">
                    <span className="block text-[1.125rem] font-[700] group-hover:text-blue">{p.info.name}</span>
                    <span className="mt-0.5 block text-[0.875rem] text-slate">{p.count} models</span>
                    <span className="mt-3 block text-[1.375rem] font-[750] tracking-[-0.01em]">
                      {perM(Math.min(...ins))} <span className="text-[0.9375rem] font-[500] text-slate">to</span> {perM(Math.max(...ins))}
                    </span>
                    <span className="block text-[0.8125rem] text-slate">input per 1M tokens</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </main>
    </>
  );
}
