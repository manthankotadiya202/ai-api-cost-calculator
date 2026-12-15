import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { PageTitle, SiteHeader } from "@/components/SiteHeader";
import { site } from "@/lib/site";

export interface QA {
  q: string;
  a: string;
}

/** Shared frame for the free tools: header, structured data, the tool, questions and related tools. */
export function ToolPage({
  path,
  name,
  title,
  intro,
  qa,
  category = "UtilitiesApplication",
  children,
  related = [],
}: {
  path: string;
  name: string;
  title: string;
  intro: React.ReactNode;
  qa: QA[];
  category?: string;
  children: React.ReactNode;
  related?: { href: string; label: string }[];
}) {
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "WebApplication",
              name,
              url: `${site.url}${path}`,
              applicationCategory: category,
              operatingSystem: "Any",
              isAccessibleForFree: true,
              offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
            },
            { "@type": "FAQPage", mainEntity: qa.map((x) => ({ "@type": "Question", name: x.q, acceptedAnswer: { "@type": "Answer", text: x.a } })) },
          ],
        }}
      />
      <SiteHeader>
        <PageTitle title={title} intro={intro} />
      </SiteHeader>
      <main id="main" className="mx-auto max-w-6xl px-5 pt-8">
        {children}
        <div className="mt-12 grid gap-8 lg:grid-cols-[1.6fr_1fr]">
          <section aria-labelledby="qa">
            <h2 id="qa" className="text-[1.25rem] font-[700]">
              Questions
            </h2>
            <div className="mt-3 divide-y divide-rule rounded-2xl border border-rule bg-paper">
              {qa.map((x) => (
                <div key={x.q} className="px-5 py-4">
                  <h3 className="font-[650]">{x.q}</h3>
                  <p className="mt-1 leading-relaxed text-slate">{x.a}</p>
                </div>
              ))}
            </div>
          </section>
          <nav aria-labelledby="more">
            <h2 id="more" className="text-[1.25rem] font-[700]">
              More free tools
            </h2>
            <ul className="mt-3 space-y-2">
              {[...related, { href: "/tools/", label: "All free tools" }].map((r) => (
                <li key={r.href}>
                  <Link href={r.href} className="block rounded-xl border border-rule bg-paper px-4 py-3 font-[600] hover:border-blue">
                    {r.label} →
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </main>
    </>
  );
}
