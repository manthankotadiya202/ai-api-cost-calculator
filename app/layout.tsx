import type { Metadata } from "next";
import Link from "next/link";
import Script from "next/script";
import "./globals.css";
import { site } from "@/lib/site";
import { pricing } from "@/lib/data";
import { dateLabel } from "@/lib/format";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: `${site.name}: compare LLM API prices`, template: `%s | ${site.name}` },
  description: site.description,
  openGraph: { siteName: site.name, type: "website" },
  alternates: { canonical: "/" },
};

const nav = [
  { href: "/models/", label: "All models" },
  { href: "/changes/", label: "Price changes" },
  { href: "/about/", label: "How it works" },
];

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen">
        {site.adsenseClient && (
          <Script
            id="adsense"
            strategy="afterInteractive"
            crossOrigin="anonymous"
            src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${site.adsenseClient}`}
          />
        )}
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 bg-paper px-3 py-2">
          Skip to content
        </a>
        <header className="mx-auto flex max-w-6xl flex-wrap items-baseline justify-between gap-x-8 gap-y-2 px-5 pb-2 pt-6">
          <Link href="/" className="text-[1.0625rem] font-[750] tracking-[-0.01em]">
            {site.name}
          </Link>
          <nav aria-label="Main">
            <ul className="flex flex-wrap gap-x-6 gap-y-1 text-[0.9375rem] text-slate">
              {nav.map((n) => (
                <li key={n.href}>
                  <Link href={n.href} className="hover:text-ink">
                    {n.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </header>
        <main id="main" className="mx-auto max-w-6xl px-5 pb-20">
          {children}
        </main>
        <footer className="border-t border-rule bg-paper">
          <div className="mx-auto grid max-w-6xl gap-8 px-5 py-10 text-[0.875rem] text-slate sm:grid-cols-[2fr_1fr_1fr]">
            <div className="max-w-md space-y-2">
              <p className="font-[650] text-ink">{site.name}</p>
              <p>
                Prices are in US dollars per 1 million tokens, last changed {dateLabel(pricing.updatedAt)}. They come from public
                sources and are reviewed every day, but always confirm on the provider&apos;s own pricing page before you commit
                a budget.
              </p>
            </div>
            <ul className="space-y-1.5">
              <li><Link href="/models/" className="hover:text-ink">All models</Link></li>
              <li><Link href="/providers/" className="hover:text-ink">Providers</Link></li>
              <li><Link href="/changes/" className="hover:text-ink">Price changes</Link></li>
            </ul>
            <ul className="space-y-1.5">
              <li><Link href="/about/" className="hover:text-ink">How it works</Link></li>
              <li><Link href="/contact/" className="hover:text-ink">Contact</Link></li>
              <li><Link href="/privacy/" className="hover:text-ink">Privacy policy</Link></li>
              <li><Link href="/terms/" className="hover:text-ink">Terms of use</Link></li>
            </ul>
          </div>
        </footer>
      </body>
    </html>
  );
}
