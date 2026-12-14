import type { Metadata } from "next";
import Link from "next/link";
import { PageTitle, SiteHeader } from "@/components/SiteHeader";
import { TASKS, ranking } from "@/lib/cheapest";
import { usd } from "@/lib/format";

export const metadata: Metadata = {
  title: "Cheapest AI Models for Every Job: Chatbots, Coding, Documents",
  description: "Which AI model is cheapest for chatbots, coding, summarizing, long documents, translation, images and reasoning? Ranked by real monthly cost, updated daily.",
  alternates: { canonical: "/cheapest/" },
};

export default function CheapestIndex() {
  return (
    <>
      <SiteHeader>
        <PageTitle title="Cheapest AI model for every job" intro="Rankings by what a typical job really costs per month, not just the price per token. Updated whenever prices change." />
      </SiteHeader>
      <main id="main" className="mx-auto max-w-6xl px-5 pt-8">
        <ul className="grid gap-4 md:grid-cols-2">
          {TASKS.map((t) => {
            const top = ranking(t, 3);
            return (
              <li key={t.slug} className="rounded-2xl border border-rule bg-paper p-5">
                <h2 className="text-[1.125rem] font-[700]">
                  <Link href={`/cheapest/${t.slug}/`} className="hover:text-blue">
                    {t.title}
                  </Link>
                </h2>
                <p className="mt-1 text-[0.875rem] text-slate">{t.intro}</p>
                <ol className="mt-3 space-y-1">
                  {top.map((r, i) => (
                    <li key={r.m.id} className="flex justify-between gap-3 text-[0.9375rem]">
                      <span>
                        {i + 1}. {r.m.name}
                      </span>
                      <span className="tabular-nums text-slate">{usd(r.perMonth)}/mo</span>
                    </li>
                  ))}
                </ol>
                <Link href={`/cheapest/${t.slug}/`} className="mt-3 inline-block text-[0.875rem] font-[600] text-blue hover:underline">
                  Full ranking →
                </Link>
              </li>
            );
          })}
        </ul>
      </main>
    </>
  );
}
