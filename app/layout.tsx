import type { Metadata, Viewport } from "next";
import Link from "next/link";
import Script from "next/script";
import "./globals.css";
import { CoinMark } from "@/components/Logo";
import { site } from "@/lib/site";
import { pricing } from "@/lib/data";
import { dateLabel } from "@/lib/format";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: `${site.name}: AI API Cost Calculator & LLM Token Price Comparison`, template: `%s | ${site.name}` },
  description: site.description,
  keywords: site.keywords,
  applicationName: site.name,
  authors: [{ name: site.owner }],
  creator: site.owner,
  manifest: "/manifest.webmanifest",
  openGraph: {
    siteName: site.name,
    type: "website",
    locale: "en_US",
    images: [{ url: "/og.png", width: 1200, height: 630, alt: `${site.name}: compare AI API costs per token` }],
  },
  twitter: { card: "summary_large_image", images: ["/og.png"] },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 } },
  alternates: { canonical: "/" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#1B1F4B",
  width: "device-width",
  initialScale: 1,
};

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
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-paper focus:px-3 focus:py-2">
          Skip to content
        </a>
        {children}
        <footer className="mt-20 bg-navy text-white/70">
          <div className="mx-auto grid max-w-6xl gap-8 px-5 py-12 text-[0.875rem] sm:grid-cols-[2fr_1fr_1fr]">
            <div className="max-w-md space-y-3">
              <p className="flex items-center gap-2 text-[1rem] font-[700] text-white">
                <CoinMark size={26} /> {site.name}
              </p>
              <p>
                Prices in US dollars per 1 million tokens, last changed {dateLabel(pricing.updatedAt)}. Collected from public
                sources and reviewed daily. Always confirm on the provider&apos;s own pricing page before you set a budget.
              </p>
            </div>
            <ul className="space-y-2">
              <li><Link href="/" className="hover:text-white">Cost calculator</Link></li>
              <li><Link href="/models/" className="hover:text-white">All models</Link></li>
              <li><Link href="/providers/" className="hover:text-white">Providers</Link></li>
              <li><Link href="/compare/" className="hover:text-white">Compare models</Link></li>
              <li><Link href="/tools/" className="hover:text-white">Free tools</Link></li>
              <li><Link href="/which-model/" className="hover:text-white">Which model should I use?</Link></li>
              <li><Link href="/bill-analyzer/" className="hover:text-white">AI bill analyzer</Link></li>
              <li><Link href="/prompt-cost/" className="hover:text-white">Prompt cost checker</Link></li>
              <li><Link href="/token-counter/" className="hover:text-white">Token counter</Link></li>
              <li><Link href="/price-increases/" className="hover:text-white">Upcoming price increases</Link></li>
              <li><Link href="/deepseek-peak-hours/" className="hover:text-white">DeepSeek peak hours</Link></li>
              <li><Link href="/quiz/" className="hover:text-white">Guess the AI cost quiz</Link></li>
              <li><Link href="/subscription-vs-api/" className="hover:text-white">Subscription vs API</Link></li>
              <li><Link href="/budget/" className="hover:text-white">Budget planner</Link></li>
              <li><Link href="/agent-cost/" className="hover:text-white">Agent cost calculator</Link></li>
              <li><Link href="/prompt-caching/" className="hover:text-white">Prompt caching calculator</Link></li>
              <li><Link href="/cheapest/" className="hover:text-white">Cheapest models</Link></li>
              <li><Link href="/changes/" className="hover:text-white">Price changes</Link></li>
              <li><Link href="/blog/" className="hover:text-white">Blog</Link></li>
            </ul>
            <ul className="space-y-2">
              <li><Link href="/about/" className="hover:text-white">How it works</Link></li>
              <li><Link href="/contact/" className="hover:text-white">Contact</Link></li>
              <li><Link href="/privacy/" className="hover:text-white">Privacy policy</Link></li>
              <li><Link href="/terms/" className="hover:text-white">Terms of use</Link></li>
            </ul>
          </div>
        </footer>
      </body>
    </html>
  );
}
