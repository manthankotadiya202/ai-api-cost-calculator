import type { Metadata } from "next";
import Link from "next/link";
import { models, providers } from "@/lib/data";
import { perM } from "@/lib/format";

export const metadata: Metadata = {
  title: "AI API providers compared",
  description: "Cheapest and most expensive models from each AI API provider, with links to every model's pricing.",
  alternates: { canonical: "/providers/" },
};

export default function ProvidersPage() {
  return (
    <div className="pt-10">
      <h1 className="text-[2.25rem] font-[750] leading-tight tracking-[-0.02em]">AI API providers</h1>
      <p className="mt-3 max-w-[60ch] text-slate">Input price range per 1M tokens for each provider we track.</p>
      <ul className="mt-8 divide-y divide-rule rounded-[6px] border border-rule bg-paper">
        {providers().map((p) => {
          const list = models.filter((m) => m.provider === p.slug);
          const ins = list.map((m) => m.price.input);
          return (
            <li key={p.slug} className="grid grid-cols-[1fr_auto] gap-4 px-5 py-4">
              <div>
                <Link href={`/providers/${p.slug}/`} className="text-[1.0625rem] font-[650] hover:text-cobalt hover:underline">
                  {p.info.name}
                </Link>
                <p className="text-[0.875rem] text-slate">{p.count} models</p>
              </div>
              <p className="text-right">
                {perM(Math.min(...ins))} to {perM(Math.max(...ins))}
                <span className="block text-[0.8125rem] text-slate">input per 1M tokens</span>
              </p>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
