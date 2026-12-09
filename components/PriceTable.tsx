import Link from "next/link";
import { modelHref, providerInfo } from "@/lib/data";
import { perM, tokens } from "@/lib/format";
import type { Model } from "@/lib/types";

export function PriceTable({ rows, showProvider = true }: { rows: Model[]; showProvider?: boolean }) {
  return (
    <div className="overflow-x-auto rounded-[6px] border border-rule bg-paper">
      <table className="w-full min-w-[640px] border-collapse text-left text-[0.9375rem]">
        <caption className="sr-only">Prices in US dollars per 1 million tokens</caption>
        <thead className="border-b border-rule text-[0.8125rem] text-slate">
          <tr>
            <th scope="col" className="px-4 py-2.5 font-[550]">Model</th>
            {showProvider && <th scope="col" className="px-4 py-2.5 font-[550]">Provider</th>}
            <th scope="col" className="px-4 py-2.5 text-right font-[550]">Input</th>
            <th scope="col" className="px-4 py-2.5 text-right font-[550]">Cached input</th>
            <th scope="col" className="px-4 py-2.5 text-right font-[550]">Output</th>
            <th scope="col" className="px-4 py-2.5 text-right font-[550]">Context</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-rule">
          {rows.map((m) => (
            <tr key={m.id}>
              <th scope="row" className="px-4 py-2.5 font-[600]">
                <Link href={modelHref(m)} className="hover:text-cobalt hover:underline">
                  {m.name}
                </Link>
              </th>
              {showProvider && <td className="px-4 py-2.5 text-slate">{providerInfo(m.provider).name}</td>}
              <td className="px-4 py-2.5 text-right">{perM(m.price.input)}</td>
              <td className="px-4 py-2.5 text-right text-slate">{perM(m.price.cacheRead)}</td>
              <td className="px-4 py-2.5 text-right">{perM(m.price.output)}</td>
              <td className="px-4 py-2.5 text-right text-slate">{tokens(m.contextWindow)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
