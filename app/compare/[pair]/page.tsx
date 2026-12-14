import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AdSlot } from "@/components/AdSlot";
import { JsonLd } from "@/components/JsonLd";
import { SiteHeader } from "@/components/SiteHeader";
import { blended, compareHref, findPair, pairs, pairsWith, pctCheaper, scenarioCosts, type Pair } from "@/lib/compare";
import { modelHref, pricing, providerInfo } from "@/lib/data";
import { batchDiscount, breakEvenReplyRatio, chatMonthly, lastChange, pricePosition } from "@/lib/insights";
import { dateLabel, perM, tokens, usd } from "@/lib/format";
import { providerColor } from "@/lib/providers";
import { site } from "@/lib/site";
import type { Model } from "@/lib/types";

type Params = { pair: string };

export function generateStaticParams(): Params[] {
  return pairs.map((p) => ({ pair: p.slug }));
}

export const dynamicParams = false;

async function load(params: Promise<Params>): Promise<Pair> {
  const { pair } = await params;
  const p = findPair(decodeURIComponent(pair));
  if (!p) notFound();
  return p;
}

const year = new Date(pricing.updatedAt).getUTCFullYear();

function verdict(a: Model, b: Model) {
  const ba = blended(a);
  const bb = blended(b);
  if (ba === bb) return { cheap: a, dear: b, pct: 0, same: true };
  const [cheap, dear] = ba < bb ? [a, b] : [b, a];
  return { cheap, dear, pct: pctCheaper(blended(cheap), blended(dear)), same: false };
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { a, b } = await load(params);
  const v = verdict(a, b);
  const lead = v.same ? "Same price" : `${v.cheap.name} is ${v.pct}% cheaper`;
  return {
    title: `${a.name} vs ${b.name} API Pricing (${year}): Cost Comparison`,
    description: `${lead}. ${a.name}: ${perM(a.price.input)} in / ${perM(a.price.output)} out per 1M tokens. ${b.name}: ${perM(b.price.input)} in / ${perM(b.price.output)} out. See real monthly costs side by side.`,
    alternates: { canonical: compareHref({ a, b, slug: (await params).pair }) },
    openGraph: { title: `${a.name} vs ${b.name}: API cost comparison`, url: compareHref({ a, b, slug: (await params).pair }) },
  };
}

const yes = (v: boolean | undefined) => (v ? "✓" : "—");

function Who({ m }: { m: Model }) {
  return (
    <Link href={modelHref(m)} className="inline-flex items-center gap-2 font-[700] hover:text-blue">
      <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full" style={{ background: providerColor(m.provider) }} />
      {m.name}
    </Link>
  );
}

export default async function ComparePage({ params }: { params: Promise<Params> }) {
  const pair = await load(params);
  const { a, b } = pair;
  const pa = providerInfo(a.provider).name;
  const pb = providerInfo(b.provider).name;
  const v = verdict(a, b);
  const sa = scenarioCosts(a);
  const sb = scenarioCosts(b);
  const wins = sa.reduce((n, x, i) => n + (x.cost < sb[i].cost ? 1 : 0), 0);
  const winsB = sa.reduce((n, x, i) => n + (sb[i].cost < x.cost ? 1 : 0), 0);

  const lower = (k: "input" | "output") => (a.price[k] === b.price[k] ? null : a.price[k] < b.price[k] ? a : b);
  const cheapIn = lower("input");
  const cheapOut = lower("output");
  const bigger = (a.contextWindow ?? 0) === (b.contextWindow ?? 0) ? null : (a.contextWindow ?? 0) > (b.contextWindow ?? 0) ? a : b;

  const points = [
    cheapIn && `${cheapIn.name} has the lower input price (${perM(cheapIn.price.input)} vs ${perM((cheapIn === a ? b : a).price.input)}), so it wins on long prompts and documents.`,
    cheapOut && `${cheapOut.name} has the lower output price (${perM(cheapOut.price.output)} vs ${perM((cheapOut === a ? b : a).price.output)}), so it wins when replies are long.`,
    bigger && bigger.contextWindow && `${bigger.name} has the bigger context window: ${tokens(bigger.contextWindow)} tokens vs ${tokens((bigger === a ? b : a).contextWindow)}.`,
    a.price.cacheRead !== undefined && b.price.cacheRead !== undefined && `Cached input costs ${perM(a.price.cacheRead)} on ${a.name} and ${perM(b.price.cacheRead)} on ${b.name}, which matters for chatbots and coding tools that resend the same text.`,
  ].filter(Boolean) as string[];

  const rows: { label: string; a: string; b: string; better?: "low" | "high"; na?: number; nb?: number }[] = [
    { label: "Input, per 1M tokens", a: perM(a.price.input), b: perM(b.price.input), better: "low", na: a.price.input, nb: b.price.input },
    { label: "Output, per 1M tokens", a: perM(a.price.output), b: perM(b.price.output), better: "low", na: a.price.output, nb: b.price.output },
    { label: "Cached input", a: perM(a.price.cacheRead), b: perM(b.price.cacheRead), better: "low", na: a.price.cacheRead, nb: b.price.cacheRead },
    { label: "Batch input", a: perM(a.price.batchInput), b: perM(b.price.batchInput), better: "low", na: a.price.batchInput, nb: b.price.batchInput },
    { label: "Batch output", a: perM(a.price.batchOutput), b: perM(b.price.batchOutput), better: "low", na: a.price.batchOutput, nb: b.price.batchOutput },
    { label: "Context window", a: tokens(a.contextWindow), b: tokens(b.contextWindow), better: "high", na: a.contextWindow, nb: b.contextWindow },
    { label: "Max output", a: tokens(a.maxOutput), b: tokens(b.maxOutput), better: "high", na: a.maxOutput, nb: b.maxOutput },
    { label: "Reasoning", a: yes(a.features.reasoning), b: yes(b.features.reasoning) },
    { label: "Image input", a: yes(a.features.vision), b: yes(b.features.vision) },
    { label: "Tool calling", a: yes(a.features.functionCalling), b: yes(b.features.functionCalling) },
    { label: "Prompt caching", a: yes(a.features.promptCaching), b: yes(b.features.promptCaching) },
    { label: "Web search", a: yes(a.features.webSearch), b: yes(b.features.webSearch) },
  ];
  const best = (r: (typeof rows)[number], side: "a" | "b") => {
    if (!r.better || r.na === undefined || r.nb === undefined || r.na === r.nb) return false;
    const mine = side === "a" ? r.na : r.nb;
    const other = side === "a" ? r.nb : r.na;
    return r.better === "low" ? mine < other : mine > other;
  };

  const ma = chatMonthly(a);
  const mb = chatMonthly(b);
  const gap = Math.abs(ma.plain - mb.plain);
  const cheaperChat = ma.plain === mb.plain ? null : ma.plain < mb.plain ? a : b;
  const ratio = breakEvenReplyRatio(a, b);
  const posA = pricePosition(a);
  const posB = pricePosition(b);
  const batchA = batchDiscount(a);
  const batchB = batchDiscount(b);
  const changeA = lastChange(a);
  const changeB = lastChange(b);

  const pickFor = (m: Model, o: Model) =>
    [
      blended(m) < blended(o) && "you want the lower bill for everyday chat and text work",
      m.price.input < o.price.input && m.price.output >= o.price.output && "your prompts are long (documents, retrieval, big system prompts) and replies are short",
      m.price.output < o.price.output && m.price.input >= o.price.input && "replies are long, like articles, code or reports",
      (m.contextWindow ?? 0) > (o.contextWindow ?? 0) && `you need to send more text at once (${tokens(m.contextWindow)} tokens vs ${tokens(o.contextWindow)})`,
      m.features.vision && !o.features.vision && "you need to send images",
      m.features.reasoning && !o.features.reasoning && "the task needs step-by-step reasoning",
      m.price.cacheRead !== undefined && o.price.cacheRead === undefined && "you resend the same instructions or documents and want a caching discount",
      (m.price.batchInput !== undefined && o.price.batchInput === undefined) && "you run large jobs that can wait up to a day (batch pricing)",
      m.features.webSearch && !o.features.webSearch && "you want built-in web search",
    ].filter(Boolean) as string[];
  const pickA = pickFor(a, b);
  const pickB = pickFor(b, a);

  const calc = `/?in=1500&out=400&rpd=1000&m=${encodeURIComponent(a.id)}&cmp=${encodeURIComponent(b.id)}`;
  const related = [...pairsWith(a.id), ...pairsWith(b.id)].filter((p) => p.slug !== pair.slug).filter((p, i, all) => all.findIndex((x) => x.slug === p.slug) === i).slice(0, 12);

  const qa = [
    {
      q: `Which is cheaper, ${a.name} or ${b.name}?`,
      a: v.same
        ? `They cost the same for a typical mix of 3 input tokens to every output token.`
        : `${v.cheap.name} is about ${v.pct}% cheaper than ${v.dear.name} for a typical mix of 3 input tokens to every output token. It is cheaper in ${v.cheap === a ? wins : winsB} of our ${sa.length} everyday examples.`,
    },
    {
      q: `How much do ${a.name} and ${b.name} cost per 1 million tokens?`,
      a: `${a.name} (${pa}) costs ${perM(a.price.input)} per 1M input tokens and ${perM(a.price.output)} per 1M output tokens. ${b.name} (${pb}) costs ${perM(b.price.input)} input and ${perM(b.price.output)} output.`,
    },
    {
      q: `What does a chatbot cost on ${a.name} vs ${b.name}?`,
      a: `A small shop chatbot with 300 chats a day costs about ${usd(sa[0].cost)} a month on ${a.name} and ${usd(sb[0].cost)} on ${b.name}, using prompt caching for the repeated FAQ text.`,
    },
  ];

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "BreadcrumbList",
              itemListElement: [
                { "@type": "ListItem", position: 1, name: "Compare models", item: `${site.url}/compare/` },
                { "@type": "ListItem", position: 2, name: `${a.name} vs ${b.name}`, item: `${site.url}${compareHref(pair)}` },
              ],
            },
            { "@type": "FAQPage", mainEntity: qa.map((x) => ({ "@type": "Question", name: x.q, acceptedAnswer: { "@type": "Answer", text: x.a } })) },
          ],
        }}
      />
      <SiteHeader>
        <div className="pt-8">
          <nav aria-label="Breadcrumb" className="text-[0.875rem] text-white/65">
            <Link href="/compare/" className="hover:text-white">Compare models</Link>
          </nav>
          <h1 className="mt-4 text-[2.125rem] font-[800] leading-[1.08] tracking-[-0.025em] sm:text-[2.75rem]">
            {a.name} vs {b.name} API pricing
          </h1>
          <p className="mt-3 max-w-[66ch] text-[1.0625rem] leading-relaxed text-white/75">
            {v.same ? (
              <>Both cost about the same for a typical workload.</>
            ) : (
              <>
                <strong className="text-white">{v.cheap.name}</strong> is about <strong className="text-gold">{v.pct}% cheaper</strong> than {v.dear.name} for a typical mix of 3 input
                tokens to every output token, and cheaper in {v.cheap === a ? wins : winsB} of {sa.length} everyday jobs below.
              </>
            )}{" "}
            Prices last changed {dateLabel(pricing.updatedAt)}.
          </p>
        </div>
      </SiteHeader>

      <main id="main" className="mx-auto max-w-6xl px-5">
        <section aria-labelledby="prices" className="mt-8">
          <h2 id="prices" className="text-[1.25rem] font-[700]">Prices side by side</h2>
          <div className="mt-3 overflow-x-auto rounded-2xl border border-rule bg-paper">
            <table className="w-full min-w-[520px] text-left">
              <thead>
                <tr className="border-b border-rule text-[0.875rem]">
                  <th scope="col" className="px-5 py-3 font-[600] text-slate">US dollars</th>
                  <th scope="col" className="px-5 py-3">
                    <Who m={a} />
                    <span className="block text-[0.8125rem] font-[450] text-slate">{pa}</span>
                  </th>
                  <th scope="col" className="px-5 py-3">
                    <Who m={b} />
                    <span className="block text-[0.8125rem] font-[450] text-slate">{pb}</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-rule">
                {rows.map((r) => (
                  <tr key={r.label}>
                    <th scope="row" className="px-5 py-2.5 font-[550]">{r.label}</th>
                    {(["a", "b"] as const).map((side) => (
                      <td key={side} className={`px-5 py-2.5 tabular-nums ${best(r, side) ? "font-[700] text-mint" : ""}`}>
                        {side === "a" ? r.a : r.b}
                        {best(r, side) && <span className="sr-only"> (better)</span>}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {points.length > 0 && (
            <ul className="mt-4 list-disc space-y-1.5 pl-5 text-ink">
              {points.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="jobs" className="mt-10">
          <h2 id="jobs" className="text-[1.25rem] font-[700]">What everyday jobs cost</h2>
          <p className="mt-1 text-[0.875rem] text-slate">Monthly cost unless marked one-off. Caching and batch discounts applied where each job would use them.</p>
          <div className="mt-3 overflow-x-auto rounded-2xl border border-rule bg-paper">
            <table className="w-full min-w-[560px] text-left">
              <thead>
                <tr className="border-b border-rule text-[0.875rem]">
                  <th scope="col" className="px-5 py-3 font-[600] text-slate">Job</th>
                  <th scope="col" className="px-5 py-3 font-[700]">{a.name}</th>
                  <th scope="col" className="px-5 py-3 font-[700]">{b.name}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-rule">
                {sa.map(({ s, cost }, i) => {
                  const other = sb[i].cost;
                  return (
                    <tr key={s.id}>
                      <th scope="row" className="px-5 py-3 font-[550]">
                        <span aria-hidden="true">{s.emoji} </span>
                        {s.title}
                        <span className="block text-[0.8125rem] font-[450] text-slate">{s.who}</span>
                      </th>
                      <td className={`px-5 py-3 tabular-nums ${cost < other ? "font-[700] text-mint" : ""}`}>
                        {usd(cost)}
                        {s.oneOff ? " total" : ""}
                      </td>
                      <td className={`px-5 py-3 tabular-nums ${other < cost ? "font-[700] text-mint" : ""}`}>
                        {usd(other)}
                        {s.oneOff ? " total" : ""}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <section className="mt-8 flex flex-col justify-between gap-4 rounded-2xl bg-navy p-6 text-white sm:flex-row sm:items-center">
          <div>
            <p className="text-[1.125rem] font-[700]">Try it with your own numbers</p>
            <p className="mt-1 text-white/75">Open the calculator with {a.name} selected and {b.name} in the compare tray.</p>
          </div>
          <Link href={calc} className="self-start rounded-xl bg-gold px-4 py-2.5 font-[700] text-ink hover:brightness-105 sm:self-auto">
            Compare in the calculator
          </Link>
        </section>

        <section aria-labelledby="pick" className="mt-10 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
          <div className="max-w-[75ch] space-y-3 leading-relaxed text-slate [&_strong]:text-ink">
            <h2 id="pick" className="text-[1.25rem] font-[700] text-ink">Which should you pick?</h2>
            <p>
              <strong>At scale.</strong> At 1,000 chat replies a day (1,500 tokens in, 400 out), {a.name} costs about {usd(ma.plain)} a month and {b.name} about{" "}
              {usd(mb.plain)}.{" "}
              {cheaperChat
                ? `Choosing ${cheaperChat.name} saves about ${usd(gap)} a month, or ${usd(gap * 12)} a year, at that volume.`
                : "At that volume they cost the same."}
            </p>
            {ratio !== null && cheapIn && cheapOut && (
              <p>
                <strong>The break-even point.</strong> {cheapIn.name} is cheaper while replies are shorter than about {Math.round(ratio * 100)}% of the prompt;
                above that, {cheapOut.name}&rsquo;s lower output price wins. A typical chat reply is about 27% of its prompt, so for chat{" "}
                {0.27 < ratio ? cheapIn.name : cheapOut.name} comes out ahead.
              </p>
            )}
            <p>
              <strong>Where they sit in the market.</strong> {a.name} is a {posA.tier} model, cheaper than {posA.cheaperThanPct}% of the {posA.poolSize} models we
              track; {b.name} is {posB.tier === posA.tier ? "also " : ""}
              {posB.tier}, cheaper than {posB.cheaperThanPct}%.
            </p>
            {(a.price.cacheRead !== undefined || b.price.cacheRead !== undefined) && (
              <p>
                <strong>With prompt caching.</strong> If half of each prompt is repeated text served from cache, the monthly cost becomes {usd(ma.cached)} on {a.name}
                {a.price.cacheRead === undefined && " (no caching price, so no change)"} and {usd(mb.cached)} on {b.name}
                {b.price.cacheRead === undefined && " (no caching price, so no change)"}.
                {batchA !== null || batchB !== null
                  ? ` Batch pricing takes ${batchA !== null ? `${batchA}% off ${a.name}` : `nothing off ${a.name} (not offered)`} and ${batchB !== null ? `${batchB}% off ${b.name}` : `nothing off ${b.name} (not offered)`} for jobs that can wait.`
                  : ""}
              </p>
            )}
            {(changeA || changeB) && (
              <p>
                <strong>Recent changes.</strong> {changeA && `${a.name}: ${changeA.text} (${dateLabel(changeA.date)}). `}
                {changeB && `${b.name}: ${changeB.text} (${dateLabel(changeB.date)}).`}
              </p>
            )}
          </div>
          <div className="space-y-3">
            {[
              { m: a, list: pickA },
              { m: b, list: pickB },
            ].map(({ m, list }) => (
              <div key={m.id} className="rounded-2xl border border-rule bg-paper p-5">
                <h3 className="font-[700]">Pick {m.name} if…</h3>
                {list.length > 0 ? (
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-slate">
                    {list.map((t) => (
                      <li key={t}>{t}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-2 text-slate">On price and features alone it has no edge here, so pick it for output quality or because you already use {providerInfo(m.provider).name}.</p>
                )}
              </div>
            ))}
          </div>
        </section>

        <AdSlot />

        <div className="mt-10 grid gap-8 lg:grid-cols-2">
          <section aria-labelledby="qa">
            <h2 id="qa" className="text-[1.25rem] font-[700]">Questions</h2>
            <div className="mt-3 divide-y divide-rule rounded-2xl border border-rule bg-paper">
              {qa.map((x) => (
                <div key={x.q} className="px-5 py-4">
                  <h3 className="font-[650]">{x.q}</h3>
                  <p className="mt-1 leading-relaxed text-slate">{x.a}</p>
                </div>
              ))}
            </div>
            <p className="mt-3 text-[0.8125rem] text-slate">
              Price is only part of the choice: quality, speed and limits differ too. Always confirm on each provider&apos;s pricing page before you set a budget.
            </p>
          </section>
          <section aria-labelledby="more">
            <h2 id="more" className="text-[1.25rem] font-[700]">More comparisons</h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {related.map((p) => (
                <li key={p.slug}>
                  <Link href={compareHref(p)} className="inline-block rounded-full border border-rule bg-paper px-3 py-1.5 text-[0.875rem] hover:border-blue">
                    {p.a.name} vs {p.b.name}
                  </Link>
                </li>
              ))}
            </ul>
            <Link href="/compare/" className="mt-4 inline-block font-[600] text-blue hover:underline">
              All {pairs.length} comparisons →
            </Link>
          </section>
        </div>
      </main>
    </>
  );
}
