import Link from "next/link";
import { CoinMark } from "./Logo";
import { site } from "@/lib/site";

const nav = [
  { href: "/models/", label: "All models" },
  { href: "/providers/", label: "Providers" },
  { href: "/compare/", label: "Compare" },
  { href: "/token-counter/", label: "Token counter" },
  { href: "/blog/", label: "Blog" },
  { href: "/changes/", label: "Price changes" },
  { href: "/about/", label: "How it works" },
];

/** Navy band header. `children` renders inside the band (page title, hero). */
export function SiteHeader({ children, tall = false }: { children?: React.ReactNode; tall?: boolean }) {
  return (
    <div className={`relative overflow-hidden bg-navy text-white ${tall ? "pb-36 sm:pb-40" : "pb-10"}`}>
      {/* Soft colour glow behind the header, purely decorative */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-60"
        style={{
          background:
            "radial-gradient(600px 300px at 85% 10%, rgba(255,176,32,0.22), transparent 60%), radial-gradient(500px 300px at 10% 110%, rgba(59,91,255,0.35), transparent 60%)",
        }}
      />
      <header className="relative mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-8 gap-y-3 px-5 pt-5">
        <Link href="/" className="flex items-center gap-2.5 text-[1.125rem] font-[750] tracking-[-0.01em]">
          <CoinMark size={34} />
          {site.name}
        </Link>
        <nav aria-label="Main">
          <ul className="flex flex-wrap gap-x-6 gap-y-1 text-[0.9375rem] text-white/75">
            {nav.map((n) => (
              <li key={n.href}>
                <Link href={n.href} className="transition-colors hover:text-white">
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </header>
      {children && <div className="relative mx-auto max-w-6xl px-5">{children}</div>}
    </div>
  );
}

/** Title block for inner pages, used inside SiteHeader. */
export function PageTitle({ title, intro }: { title: string; intro?: React.ReactNode }) {
  return (
    <div className="pt-10">
      <h1 className="max-w-[24ch] text-[2.125rem] font-[750] leading-[1.1] tracking-[-0.02em] sm:text-[2.75rem]">{title}</h1>
      {intro && <div className="mt-3 max-w-[64ch] text-[1.0625rem] leading-relaxed text-white/75">{intro}</div>}
    </div>
  );
}
