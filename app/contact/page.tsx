import type { Metadata } from "next";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Contact",
  description: `Report a wrong price or get in touch with ${site.name}.`,
  alternates: { canonical: "/contact/" },
};

export default function ContactPage() {
  return (
    <article className="prose-page pt-10">
      <h1 className="text-[2.25rem] font-[750] leading-tight tracking-[-0.02em]">Contact</h1>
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
  );
}
