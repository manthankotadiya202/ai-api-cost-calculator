import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader, PageTitle } from "@/components/SiteHeader";
import { AlertSignup } from "@/components/AlertSignup";
import { changelog, findModel, modelHref, providers } from "@/lib/data";
import { nameFor } from "@/lib/retired";
import { dateLabel, perM } from "@/lib/format";
import { providerColor } from "@/lib/providers";
import type { Change } from "@/lib/types";

export const metadata: Metadata = {
  title: "AI API Price Changes Log: Increases, Cuts and New Models",
  description: "Every AI API price change we have recorded, by date: price increases, price cuts, new models and retired models.",
  alternates: { canonical: "/changes/" },
};

const FIELD: Record<string, string> = {
  input: "input",
  output: "output",
  cacheRead: "cached input",
  cacheWrite: "cache write",
  batchInput: "batch input",
  batchOutput: "batch output",
};

function Item({ c }: { c: Change }) {
  const [provider, ...rest] = c.id.split("/");
  const m = findModel(provider, rest.join("/"));
  const name = m ? (
    <Link href={modelHref(m)} className="font-[650] hover:text-blue hover:underline">
      {m.name}
    </Link>
  ) : (
    <span className="font-[650]">{nameFor(c.id) ?? c.id}</span>
  );
  let tag = { text: "Changed", cls: "bg-canvas text-slate" };
  let detail: React.ReactNode = null;
  if (c.type === "added") tag = { text: "New", cls: "bg-blue-soft text-blue" };
  else if (c.type === "removed") tag = { text: "Retired", cls: "bg-canvas text-slate" };
  else {
    const up = c.from !== null && c.to !== null && c.to > c.from;
    tag = up ? { text: "Price up", cls: "bg-amber-soft text-amber" } : { text: "Price down", cls: "bg-mint-soft text-mint" };
    detail = (
      <span className="text-slate">
        {FIELD[c.field] ?? c.field}: {perM(c.from ?? undefined)} → <strong className="text-ink">{perM(c.to ?? undefined)}</strong>
      </span>
    );
  }
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-1 px-5 py-3">
      <span className={`rounded-md px-2 py-0.5 text-[0.75rem] font-[650] ${tag.cls}`}>{tag.text}</span>
      <span aria-hidden="true" className="size-2.5 rounded-full" style={{ background: providerColor(provider) }} />
      {name}
      {detail}
    </li>
  );
}

export default function ChangesPage() {
  return (
    <>
      <SiteHeader>
        <PageTitle title="Price changes" intro="We check prices every day. Each change is reviewed by a person before it appears here. Prices are per 1 million tokens." />
      </SiteHeader>
      <main id="main" className="mx-auto max-w-6xl px-5 pt-10">
        {changelog.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-rule bg-paper p-8 text-center">
            <p className="font-[650]">No price changes since tracking started.</p>
            <p className="mt-1 text-slate">When a provider changes a price, it appears here with the date.</p>
          </div>
        ) : (
          <ol className="space-y-6">
            {changelog.map((entry) => (
              <li key={entry.date}>
                <h2 className="text-[1.125rem] font-[700]">{dateLabel(entry.date)}</h2>
                <ul className="mt-2 divide-y divide-rule rounded-2xl border border-rule bg-paper">
                  {entry.changes.map((c, i) => (
                    <Item key={i} c={c} />
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        )}
        <div className="mt-10">
          <AlertSignup providers={providers().map((p) => ({ slug: p.slug, name: p.info.name }))} compact />
        </div>
      </main>
    </>
  );
}
