import type { Metadata } from "next";
import Link from "next/link";
import { pricing } from "@/lib/data";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "How it works: where our AI API prices come from",
  description: "How prices are collected, cross-checked and reviewed every day, and who runs this site.",
  alternates: { canonical: "/about/" },
};

export default function AboutPage() {
  return (
    <article className="prose-page pt-10">
      <h1 className="text-[2.25rem] font-[750] leading-tight tracking-[-0.02em]">How it works</h1>
      <p className="mt-4">
        {site.name} answers one question: what will a given AI workload cost on each model? Provider pricing pages each use
        their own layout, units and fine print, so comparing them by hand is slow and easy to get wrong.
      </p>

      <h2>Where the prices come from</h2>
      <ul>
        {pricing.sources.map((s) => (
          <li key={s.id}>
            <a href={s.url} rel="noopener" target="_blank">{s.name}</a> ({s.license})
          </li>
        ))}
      </ul>
      <p>
        Every day an automated job downloads these sources, converts every price to US dollars per 1 million tokens, and
        compares the result with the prices already on the site. When a price changes, the job does not publish it. It opens
        a review request listing each change, and flags anything unusual: a price that moved more than threefold, a model that
        disappeared, or two sources that disagree. A person checks the flagged items against the provider&apos;s official
        pricing page before the change goes live.
      </p>
      <p>
        Only first-party APIs are listed, such as OpenAI&apos;s own API rather than the same model through a cloud reseller.
        Resellers often charge different rates.
      </p>

      <h2>What the calculator does not include</h2>
      <ul>
        <li>Taxes, volume discounts or custom contract pricing.</li>
        <li>Tool use, web search and image generation charges, which are billed separately.</li>
        <li>The one-off cost of writing text to the cache.</li>
        <li>Extra &ldquo;thinking&rdquo; tokens that reasoning models produce. These are billed as output, so include them in your output tokens.</li>
      </ul>

      <h2>Who runs this site</h2>
      <p>
        {site.name} is built and maintained by {site.owner}, a senior full-stack engineer who integrates payment and AI APIs
        in production. The code is open source on <a href={site.githubRepo} rel="noopener" target="_blank">GitHub</a>, so
        anyone can see exactly how a number is calculated.
      </p>
      <p>
        Found a wrong price? <Link href="/contact/">Tell us</Link> and it will be checked the same day.
      </p>
    </article>
  );
}
