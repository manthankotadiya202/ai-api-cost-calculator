import Link from "next/link";
import { modelHref } from "@/lib/data";
import { dateLabel, perM } from "@/lib/format";
import { tiny, tokenCostSummary } from "@/lib/token-cost";

/** "How much does an AI token cost?": a direct, data-driven answer with a per-token table. */
export function CostPerToken({ updated }: { updated: string }) {
  const s = tokenCostSummary();
  return (
    <section aria-labelledby="cpt-title" className="mt-16">
      <h2 id="cpt-title" className="text-[1.375rem] font-[700]">
        How much does an AI token cost?
      </h2>
      <div className="mt-3 max-w-[75ch] space-y-3 leading-relaxed text-slate [&_strong]:text-ink">
        <p>
          <strong>
            As of {dateLabel(updated)}, AI models cost from {perM(s.input.min)} to {perM(s.input.max)} per million input tokens and from {perM(s.output.min)} to{" "}
            {perM(s.output.max)} per million output tokens
          </strong>{" "}
          across the {s.count} current models we price (previews and dated snapshots left out). The typical (median) model charges {perM(s.input.median)} per million input tokens and {perM(s.output.median)} per
          million output tokens.
        </p>
        <p>
          That makes a single token cost between <strong>{tiny(s.input.min / 1e6)}</strong> and <strong>{tiny(s.output.max / 1e6)}</strong>. Prices are quoted per
          million tokens because one token is so cheap. A token is about three-quarters of an English word, so 1 million tokens is roughly 750,000 words.
        </p>
        <p>
          On popular models, output tokens (the text the model writes) cost {Math.round(s.ratio.min)} to {Math.round(s.ratio.max)} times as much as input tokens.
          {s.cacheOff && ` Cached input, text the model has seen before, costs ${s.cacheOff.min}% to ${s.cacheOff.max}% less than normal input.`} The cheapest input price right now is on{" "}
          <Link href={modelHref(s.input.cheapest)} className="font-[600] text-blue hover:underline">
            {s.input.cheapest.name}
          </Link>
          ; the most expensive is on{" "}
          <Link href={modelHref(s.input.priciest)} className="font-[600] text-blue hover:underline">
            {s.input.priciest.name}
          </Link>
          .
        </p>
      </div>

      <div className="mt-5 overflow-x-auto rounded-2xl border border-rule bg-paper">
        <table className="w-full min-w-[640px] text-[0.9375rem]">
          <caption className="sr-only">Cost per token for popular AI models</caption>
          <thead className="text-left text-[0.8125rem] text-slate">
            <tr className="border-b border-rule">
              <th scope="col" className="px-4 py-3 font-[600]">
                Model
              </th>
              <th scope="col" className="px-4 py-3 text-right font-[600]">
                Per input token
              </th>
              <th scope="col" className="px-4 py-3 text-right font-[600]">
                Per output token
              </th>
              <th scope="col" className="px-4 py-3 text-right font-[600]">
                Per 1K input / output
              </th>
              <th scope="col" className="px-4 py-3 text-right font-[600]">
                Per 1M input / output
              </th>
            </tr>
          </thead>
          <tbody>
            {s.popular.map((m) => (
              <tr key={m.id} className="border-t border-rule">
                <th scope="row" className="px-4 py-2.5 text-left font-[600]">
                  <Link href={modelHref(m)} className="hover:underline">
                    {m.name}
                  </Link>
                </th>
                <td className="px-4 py-2.5 text-right tabular-nums">{tiny(m.price.input / 1e6)}</td>
                <td className="px-4 py-2.5 text-right tabular-nums">{tiny(m.price.output / 1e6)}</td>
                <td className="px-4 py-2.5 text-right tabular-nums">
                  {tiny(m.price.input / 1e3)} / {tiny(m.price.output / 1e3)}
                </td>
                <td className="px-4 py-2.5 text-right font-[650] tabular-nums">
                  {perM(m.price.input)} / {perM(m.price.output)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-[0.875rem] text-slate">
        Standard list prices in US dollars. See <Link href="/models/" className="text-blue underline underline-offset-2">all {s.count} models</Link>, count the tokens
        in your own text with the <Link href="/token-counter/" className="text-blue underline underline-offset-2">token counter</Link>, or read{" "}
        <Link href="/blog/what-is-a-token/" className="text-blue underline underline-offset-2">what a token is</Link>.
      </p>
    </section>
  );
}
