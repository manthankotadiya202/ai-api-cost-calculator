import { SiteHeader, PageTitle } from "@/components/SiteHeader";
import type { Metadata } from "next";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Contact",
  description: `Report a wrong price or get in touch with ${site.name}.`,
  alternates: { canonical: "/contact/" },
};

export default function ContactPage() {
  return (
    <>
      <SiteHeader>
        <PageTitle title="Contact" />
      </SiteHeader>
      <main id="main" className="mx-auto max-w-6xl px-5 pt-10">
        <article className="prose-page rounded-2xl border border-rule bg-paper p-6 sm:p-10">
          <p className="mt-4">
        To report a wrong or outdated price, include the model name and a link to the provider&apos;s pricing page that shows
        the correct rate.
      </p>
      {site.contactEmail ? (
        <p>
          Email: <a href={`mailto:${site.contactEmail}`}>{site.contactEmail}</a>
        </p>
      ) : null}
      <p>
        You can also open an issue on <a href={`${site.githubRepo}/issues`} rel="noopener" target="_blank">GitHub</a>.
      </p>
        </article>
      </main>
    </>
  );
}
