import { SiteHeader, PageTitle } from "@/components/SiteHeader";
import type { Metadata } from "next";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Terms of use",
  description: `Terms for using ${site.name}.`,
  alternates: { canonical: "/terms/" },
};

export default function TermsPage() {
  return (
    <>
      <SiteHeader>
        <PageTitle title="Terms of use" intro={<>Last updated December 9, 2026</>} />
      </SiteHeader>
      <main id="main" className="mx-auto max-w-6xl px-5 pt-10">
        <article className="prose-page rounded-2xl border border-rule bg-paper p-6 sm:p-10">
          <h2 className="first:mt-0">Estimates only</h2>
      <p>
        {site.name} gives estimates based on published prices. Providers change prices, offer discounts and bill in ways this
        site does not model. Always confirm prices on the provider&apos;s own pricing page and in your billing dashboard before
        making budget or purchasing decisions. We are not responsible for costs you incur.
      </p>

      <h2>No affiliation</h2>
      <p>
        This site is independent. It is not affiliated with, endorsed by or sponsored by OpenAI, Anthropic, Google, xAI,
        DeepSeek, Mistral AI, Cohere, Moonshot AI, Z.ai, MiniMax or any other provider listed. Product names are trademarks of
        their owners and are used only to identify the models being priced.
      </p>

      <h2>Use of the site</h2>
      <p>
        You may use the calculator and link to any page. Please do not scrape the site at a rate that affects other visitors;
        the underlying data sources are public and linked on the How it works page.
      </p>

      <h2>Changes</h2>
      <p>We may update these terms. The date above shows the latest change.</p>
        </article>
      </main>
    </>
  );
}
