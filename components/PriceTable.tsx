import Link from "next/link";
import { featuredIds, modelHref, providerInfo } from "@/lib/data";
import { perM, tokens } from "@/lib/format";
import { providerColor } from "@/lib/providers";
import type { Model } from "@/lib/types";

export function PriceTable({ rows, showProvider = true }: { rows: Model[]; showProvider?: boolean }) {
  const featured = new Set(featuredIds);
  return (
    <div className="overflow-x-auto rounded-2xl border border-rule bg-paper">
      <table className="w-full min-w-[680px] border-collapse text-left text-[0.9375rem]">
        <caption className="sr-only">Prices in US dollars per 1 million tokens</caption>
        <thead className="bg-canvas/70 text-[0.8125rem] text-slate">
          <tr>
            <th scope="col" className="px-4 py-3 font-[600]">Model</th>
            {showProvider && <th scope="col" className="px-4 py-3 font-[600]">Provider</th>}
            <th scope="col" className="px-4 py-3 text-right font-[600]">Input</th>
            <th scope="col" className="px-4 py-3 text-right font-[600]">Cached input</th>
            <th scope="col" className="px-4 py-3 text-right font-[600]">Output</th>
            <th scope="col" className="px-4 py-3 text-right font-[600]">Context</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-rule">
          {rows.map((m) => (
            <tr key={m.id} className="transition-colors hover:bg-canvas/60">
              <th scope="row" className="px-4 py-3 font-[600]">
                <Link href={modelHref(m)} className="inline-flex items-center gap-2 hover:text-blue hover:underline">
                  <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full" style={{ background: providerColor(m.provider) }} />
                  {m.name}
                  {featured.has(m.id) && <span className="text-[0.75rem] text-amber" title="Popular model">★</span>}
                </Link>
              </th>
              {showProvider && <td className="px-4 py-3 text-slate">{providerInfo(m.provider).name}</td>}
              <td className="px-4 py-3 text-right font-[600]">{perM(m.price.input)}</td>
              <td className="px-4 py-3 text-right text-slate">{perM(m.price.cacheRead)}</td>
              <td className="px-4 py-3 text-right font-[600]">{perM(m.price.output)}</td>
              <td className="px-4 py-3 text-right text-slate">{tokens(m.contextWindow)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
