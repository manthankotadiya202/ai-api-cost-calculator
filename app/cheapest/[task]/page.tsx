import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/JsonLd";
import { SiteHeader } from "@/components/SiteHeader";
import { TASKS, findTask, ranking } from "@/lib/cheapest";
import { modelHref, pricing, providerInfo } from "@/lib/data";
import { dateLabel, perM, usd } from "@/lib/format";
import { providerColor } from "@/lib/providers";
import { site } from "@/lib/site";

type Params = { task: string };

export function generateStaticParams(): Params[] {
  return TASKS.map((t) => ({ task: t.slug }));
}
export const dynamicParams = false;

const year = new Date(pricing.updatedAt).getUTCFullYear();

async function load(params: Promise<Params>) {
  const t = findTask((await params).task);
  if (!t) notFound();
  return t;
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const t = await load(params);
  const top = ranking(t, 3);
  return {
    title: `${t.title} (${year})`,
    description: `The cheapest AI models for ${t.short}, ranked by real monthly cost: ${top.map((r) => r.m.name).join(", ")} and more. Updated whenever prices change.`,
    alternates: { canonical: `/cheapest/${t.slug}/` },
  };
}

export default async function CheapestPage({ params }: { params: Promise<Params> }) {
  const t = await load(params);
  const rows = ranking(t);
  const first = rows[0];
  const calc = `/?in=${t.inputTokens}&out=${t.outputTokens}&rpd=${t.perDay}${first ? `&m=${encodeURIComponent(first.m.id)}` : ""}`;
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: t.title,
          itemListOrder: "https://schema.org/ItemListOrderAscending",
          itemListElement: rows.map((r, i) => ({ "@type": "ListItem", position: i + 1, name: r.m.name, url: `${site.url}${modelHref(r.m)}` })),
        }}
      />
      <SiteHeader>
        <div className="pt-8">
          <nav aria-label="Breadcrumb" className="text-[0.875rem] text-white/65">
            <Link href="/cheapest/" className="hover:text-white">
              Cheapest models
            </Link>
          </nav>
          <h1 className="mt-4 text-[2.125rem] font-[800] leading-[1.08] tracking-[-0.025em] sm:text-[2.75rem]">{t.title}</h1>
          <p className="mt-3 max-w-[66ch] text-[1.0625rem] leading-relaxed text-white/75">
            {first ? (
              <>
                <strong className="text-white">{first.m.name}</strong> is the cheapest right now at{" "}
                <strong className="text-gold">{usd(first.perMonth)} a month</strong> for this job. {t.intro}
              </>
            ) : (
              t.intro
            )}{" "}
            Prices last changed {dateLabel(pricing.updatedAt)}.
          </p>
        </div>
      </SiteHeader>
      <main id="main" className="mx-auto max-w-6xl px-5 pt-8">
        <p className="text-[0.9375rem] text-slate">
          <strong className="text-ink">The job:</strong> {t.size}. <strong className="text-ink">Needs:</strong> {t.needsText}.
        </p>
        <div className="mt-4 overflow-x-auto rounded-2xl border border-rule bg-paper">
          <table className="w-full min-w-[560px] text-left">
            <thead className="border-b border-rule text-[0.8125rem] text-slate">
              <tr>
                <th scope="col" className="px-4 py-3 font-[600]">#</th>
                <th scope="col" className="px-4 py-3 font-[600]">Model</th>
                <th scope="col" className="px-4 py-3 text-right font-[600]">Input / output per 1M</th>
                <th scope="col" className="px-4 py-3 text-right font-[600]">Per request</th>
                <th scope="col" className="px-4 py-3 text-right font-[600]">Per month</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rule">
              {rows.map((r, i) => (
                <tr key={r.m.id} className={i === 0 ? "bg-mint-soft/50" : ""}>
                  <td className="px-4 py-2.5 tabular-nums text-slate">{i + 1}</td>
                  <th scope="row" className="px-4 py-2.5 font-[600]">
                    <Link href={modelHref(r.m)} className="inline-flex items-center gap-2 hover:text-blue">
                      <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full" style={{ background: providerColor(r.m.provider) }} />
                      {r.m.name}
                    </Link>
                    <span className="block text-[0.75rem] font-[450] text-slate">{providerInfo(r.m.provider).name}</span>
                  </th>
                  <td className="px-4 py-2.5 text-right tabular-nums text-slate">
                    {perM(r.m.price.input)} / {perM(r.m.price.output)}
                  </td>
                  <td className="px-4 py-2.5 text-right tabular-nums">{usd(r.perRequest)}</td>
                  <td className="px-4 py-2.5 text-right font-[700] tabular-nums">{usd(r.perMonth)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-[0.8125rem] text-slate">
          Cheapest is not always best: check quality on your own examples before switching. Rankings skip preview and dated snapshot models.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href={calc} className="rounded-xl bg-blue px-4 py-2.5 font-[650] text-white hover:brightness-110">
            Price your own version of this job →
          </Link>
        </div>
        <section aria-labelledby="others" className="mt-10">
          <h2 id="others" className="text-[1.125rem] font-[700]">
            Cheapest models for other jobs
          </h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {TASKS.filter((x) => x.slug !== t.slug).map((x) => (
              <li key={x.slug}>
                <Link href={`/cheapest/${x.slug}/`} className="inline-block rounded-full border border-rule bg-paper px-3 py-1.5 text-[0.875rem] hover:border-blue">
                  {x.short.charAt(0).toUpperCase() + x.short.slice(1)}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </>
  );
}
