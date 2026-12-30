import Link from "next/link";
import { CoinMark } from "@/components/Logo";
import { pricing, providers } from "@/lib/data";
import { dateLabel } from "@/lib/format";
import { activeModels } from "@/lib/retirement";
import { site } from "@/lib/site";

/**
 * Footer link groups. To add a page to the footer, add it to the column it belongs in.
 * Keep each column to about 7 links so it stays easy to scan.
 */
export const FOOTER_COLUMNS: { title: string; links: { href: string; label: string }[] }[] = [
  {
    title: "Calculators",
    links: [
      { href: "/", label: "AI cost calculator" },
      { href: "/prompt-cost/", label: "Prompt cost checker" },
      { href: "/prompt-caching/", label: "Prompt caching savings" },
      { href: "/long-context-pricing/", label: "Long-context pricing" },
      { href: "/agent-cost/", label: "Agent & chatbot cost" },
      { href: "/subscription-vs-api/", label: "Subscription vs API" },
      { href: "/cost-per-user/", label: "AI cost per user" },
    ],
  },
  {
    title: "Compare & choose",
    links: [
      { href: "/which-model/", label: "Which model to use?" },
      { href: "/models/", label: "All model prices" },
      { href: "/compare/", label: "Model comparisons" },
      { href: "/cheapest/", label: "Cheapest model by job" },
      { href: "/providers/", label: "Providers" },
      { href: "/bill-analyzer/", label: "AI bill analyzer" },
      { href: "/reasoning-tokens/", label: "Reasoning token cost" },
    ],
  },
  {
    title: "Price tracking",
    links: [
      { href: "/changes/", label: "Price changes" },
      { href: "/price-increases/", label: "Upcoming increases" },
      { href: "/model-shutdowns/", label: "Model shutdowns" },
      { href: "/deepseek-peak-hours/", label: "DeepSeek peak hours" },
      ...(site.alertsEnabled ? [{ href: "/alerts/", label: "Price alerts by email" }] : []),
      { href: "/data/models.json", label: "Price data (JSON)" },
    ],
  },
  {
    title: "Resources",
    links: [
      { href: "/blog/", label: "Blog & guides" },
      { href: "/tools/", label: "All free tools" },
      { href: "/token-counter/", label: "Token counter" },
      { href: "/claude-tokenizer-cost/", label: "Claude tokenizer cost" },
      { href: "/quiz/", label: "Guess the AI cost quiz" },
      { href: "/about/", label: "How it works" },
    ],
  },
];

function GitHubIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className="size-[18px] fill-current">
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
    </svg>
  );
}

function LinkedInIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className="size-[18px] fill-current">
      <path d="M13.63 0H2.37A2.37 2.37 0 000 2.37v11.26A2.37 2.37 0 002.37 16h11.26A2.37 2.37 0 0016 13.63V2.37A2.37 2.37 0 0013.63 0zM4.83 13.5H2.5V6h2.33v7.5zM3.66 4.98a1.35 1.35 0 110-2.7 1.35 1.35 0 010 2.7zM13.5 13.5h-2.33V9.85c0-.87-.02-1.99-1.21-1.99-1.21 0-1.4.95-1.4 1.93v3.71H6.23V6h2.24v1.02h.03c.31-.59 1.07-1.21 2.21-1.21 2.36 0 2.8 1.55 2.8 3.57v4.12z" />
    </svg>
  );
}

const social = [
  { href: site.githubRepo, label: "Source code on GitHub", icon: <GitHubIcon /> },
  { href: site.ownerLinks.linkedin, label: `${site.owner} on LinkedIn`, icon: <LinkedInIcon /> },
];

export function SiteFooter() {
  const year = new Date().getFullYear();
  const modelCount = activeModels().length;
  const providerCount = providers().length;
  return (
    <footer className="mt-20 bg-navy text-white/70" aria-labelledby="footer-title">
      <h2 id="footer-title" className="sr-only">
        Site links
      </h2>
      <div className="mx-auto max-w-6xl px-5 pt-14 pb-10">
        <div className="grid gap-10 lg:grid-cols-[1.35fr_3fr]">
          <div className="max-w-sm">
            <Link href="/" className="inline-flex items-center gap-2.5 text-[1.0625rem] font-[750] text-white">
              <CoinMark size={28} /> {site.name}
            </Link>
            <p className="mt-3 text-[0.9375rem] leading-relaxed">
              Free, independent AI API price comparison. {modelCount} models from {providerCount} providers, checked every day.
            </p>
            {site.alertsEnabled && (
              <Link
                href="/alerts/"
                className="mt-5 inline-flex items-center gap-2 rounded-full bg-gold px-4 py-2 text-[0.875rem] font-[700] text-navy transition-colors hover:bg-white"
              >
                Get free price alerts
              </Link>
            )}
            <ul className="mt-5 flex gap-2" aria-label="Follow">
              {social.map((s) => (
                <li key={s.href}>
                  <a
                    href={s.href}
                    target="_blank"
                    rel="noopener"
                    aria-label={s.label}
                    title={s.label}
                    className="inline-flex size-9 items-center justify-center rounded-full border border-white/15 text-white/70 transition-colors hover:border-white/40 hover:text-white"
                  >
                    {s.icon}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <nav aria-label="Footer" className="grid grid-cols-2 gap-x-6 gap-y-9 sm:grid-cols-4">
            {FOOTER_COLUMNS.map((col) => (
              <div key={col.title}>
                <h3 className="text-[0.75rem] font-[700] uppercase tracking-[0.08em] text-white">{col.title}</h3>
                <ul className="mt-3.5 space-y-2.5 text-[0.875rem]">
                  {col.links.map((l) => (
                    <li key={l.href}>
                      <Link href={l.href} className="transition-colors hover:text-white">
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        <p className="mt-12 border-t border-white/10 pt-6 text-[0.8125rem] leading-relaxed text-white/55">
          Prices are in US dollars per 1 million tokens and were last updated {dateLabel(pricing.updatedAt)}. They come from public sources, are cross-checked
          and reviewed by a person each day. Always confirm on the provider&rsquo;s own pricing page before you set a budget. {site.name} is independent and not
          affiliated with OpenAI, Anthropic, Google or any other AI provider.
        </p>

        <div className="mt-6 flex flex-col gap-3 text-[0.8125rem] text-white/55 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} {site.name}. Built by{" "}
            <a href={site.ownerLinks.linkedin} target="_blank" rel="noopener" className="text-white/75 hover:text-white">
              {site.owner}
            </a>
            .
          </p>
          <ul className="flex flex-wrap gap-x-5 gap-y-1">
            <li>
              <Link href="/privacy/" className="hover:text-white">
                Privacy
              </Link>
            </li>
            <li>
              <Link href="/terms/" className="hover:text-white">
                Terms
              </Link>
            </li>
            <li>
              <Link href="/contact/" className="hover:text-white">
                Contact
              </Link>
            </li>
            <li>
              <a href="/sitemap.xml" className="hover:text-white">
                Sitemap
              </a>
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
