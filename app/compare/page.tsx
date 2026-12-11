import type { Metadata } from "next";
import Link from "next/link";
import { PageTitle, SiteHeader } from "@/components/SiteHeader";
import { blended, compareHref, pairs, pctCheaper } from "@/lib/compare";
import { featuredIds, models, providerInfo } from "@/lib/data";
import { providerColor } from "@/lib/providers";

export const metadata: Metadata = {
  title: "Compare AI Model API Prices Head to Head",
  description: `Side-by-side API cost comparisons for ${featuredIds.length} popular AI models from OpenAI, Anthropic, Google, xAI, DeepSeek, Mistral and more. See which is cheaper for real workloads.`,
  alternates: { canonical: "/compare/" },
};

export default function CompareIndex() {
  const popular = featuredIds.map((id) => models.find((m) => m.id === id)!).filter(Boolean);
  return (
    <>
      <SiteHeader>
        <PageTitle title="Compare models head to head" intro={`${pairs.length} side-by-side API price comparisons between the most popular AI models, updated whenever prices change.`} />
      </SiteHeader>
      <main id="main" className="mx-auto max-w-6xl px-5 pt-10">
        <div className="grid gap-6 md:grid-cols-2">
          {popular.map((m) => {
            const mine = pairs.filter((p) => p.a.id === m.id || p.b.id === m.id);
            return (
              <section key={m.id} aria-labelledby={`c-${m.id}`} className="rounded-2xl border border-rule bg-paper p-5">
                <h2 id={`c-${m.id}`} className="flex items-center gap-2 text-[1.125rem] font-[700]">
                  <span aria-hidden="true" className="size-2.5 rounded-full" style={{ background: providerColor(m.provider) }} />
                  {m.name}
                  <span className="text-[0.875rem] font-[450] text-slate">{providerInfo(m.provider).name}</span>
                </h2>
                <ul className="mt-3 space-y-1.5">
                  {mine.map((p) => {
                    const other = p.a.id === m.id ? p.b : p.a;
                    const cheaper = blended(m) < blended(other);
                    const pct = cheaper ? pctCheaper(blended(m), blended(other)) : Math.round((blended(m) / Math.max(blended(other), 1e-9) - 1) * 100);
                    return (
                      <li key={p.slug} className="flex items-baseline justify-between gap-3">
                        <Link href={compareHref(p)} className="hover:text-blue hover:underline">
                          vs {other.name}
                        </Link>
                        <span className={`shrink-0 text-[0.8125rem] ${cheaper ? "text-mint" : "text-slate"}`}>
                          {pct === 0 ? "same price" : cheaper ? `${pct}% cheaper` : `${pct}% pricier`}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </div>
      </main>
    </>
  );
}
