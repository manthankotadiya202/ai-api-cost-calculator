import Link from "next/link";
import { SiteHeader, PageTitle } from "@/components/SiteHeader";

export default function NotFound() {
  return (
    <>
      <SiteHeader>
        <PageTitle title="Page not found" intro="This model may have been retired by its provider, or the address has a typo." />
      </SiteHeader>
      <main id="main" className="mx-auto max-w-6xl px-5 pt-10">
        <div className="flex flex-wrap gap-3">
          <Link href="/" className="rounded-xl bg-blue px-4 py-2.5 font-[650] text-white">
            Open the calculator
          </Link>
          <Link href="/models/" className="rounded-xl border border-ink bg-paper px-4 py-2.5 font-[650]">
            See all models
          </Link>
        </div>
      </main>
    </>
  );
}
