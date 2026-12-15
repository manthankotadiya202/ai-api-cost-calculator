import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AdSlot } from "@/components/AdSlot";
import { EmbedButton } from "@/components/EmbedButton";
import { JsonLd } from "@/components/JsonLd";
import { SiteHeader } from "@/components/SiteHeader";
import { compareHref, pairsWith } from "@/lib/compare";
import { costFor } from "@/lib/cost";
import {
  batchDiscount,
  cacheDiscount,
  cacheSavingPer10k,
  contextPages,
  lastChange,
  outputShare,
  pricePosition,
  providerRank,
  repliesFor,
  taskRanks,
} from "@/lib/insights";
import { deepseekHours, nextChangeFor } from "@/lib/price-watch";
import { replacementFor, retirement } from "@/lib/retirement";
import { findModel, historyFor, isIndexable, modelHref, models, pricing, providerInfo } from "@/lib/data";
import { dateLabel, perM, tokens, usd } from "@/lib/format";
import { providerColor } from "@/lib/providers";
import { site } from "@/lib/site";
import type { Model } from "@/lib/types";

type Params = { provider: string; model: string };

export function generateStaticParams(): Params[] {
  return models.map((m) => ({ provider: m.provider, model: m.model }));
}

export const dynamicParams = false;

async function load(params: Promise<Params>): Promise<Model> {
  const { provider, model } = await params;
  const m = findModel(provider, decodeURIComponent(model));
  if (!m) notFound();
  return m;
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const m = await load(params);
  const p = providerInfo(m.provider).name;
  return {
    title: `${m.name} API Pricing: ${perM(m.price.input)} / ${perM(m.price.output)} per 1M Tokens`,
    description: `${m.name} by ${p} costs ${perM(m.price.input)} per 1M input tokens and ${perM(m.price.output)} per 1M output tokens. See cached, batch and long-context rates, real cost examples and cheaper alternatives.`,
    alternates: { canonical: modelHref(m) },
    openGraph: { title: `${m.name} API pricing`, url: modelHref(m) },
    ...(isIndexable(m) ? {} : { robots: { index: false, follow: true } }),
  };
}

const EXAMPLES = [
  { label: "A chat reply", detail: "1,500 tokens in, 400 out", inputTokens: 1_500, outputTokens: 400 },
  { label: "Answering from a document", detail: "20,000 tokens in, 800 out", inputTokens: 20_000, outputTokens: 800 },
  { label: "Summarizing a long report", detail: "100,000 tokens in, 2,000 out", inputTokens: 100_000, outputTokens: 2_000 },
];

function Rate({ label, value, note, tone = "" }: { label: string; value: string; note?: string; tone?: string }) {
  return (
    <div className={`rounded-xl border border-rule p-4 ${tone || "bg-paper"}`}>
      <dt className="text-[0.8125rem] font-[600] text-slate">{label}</dt>
      <dd className="mt-1 text-[1.5rem] font-[750] tracking-[-0.02em]">{value}</dd>
      {note && <dd className="text-[0.8125rem] text-slate">{note}</dd>}
    </div>
  );
}

export default async function ModelPage({ params }: { params: Promise<Params> }) {
  const m = await load(params);
  const p = providerInfo(m.provider);
  const color = providerColor(m.provider);
  const history = historyFor(m.id);
  const pr = m.price;

  const one = { inputTokens: 1_500, outputTokens: 400, cachedShare: 0, batch: false, requestsPerDay: 1 };
  const ref = costFor(m, one).perRequest;
  const alternatives = models
    .filter((o) => o.id !== m.id && (o.contextWindow ?? 0) >= Math.min(m.contextWindow ?? 0, 128_000))
    .map((o) => ({ o, cost: costFor(o, one).perRequest }))
    .filter((x) => x.cost < ref)
    .sort((a, b) => b.cost - a.cost)
    .slice(0, 6);
  const versus = pairsWith(m.id);
  const sameProvider = models.filter((o) => o.provider === m.provider && o.id !== m.id).sort((a, b) => a.price.input - b.price.input).slice(0, 8);

  const feats = [
    m.features.reasoning && "reasoning",
    m.features.vision && "image input",
    m.features.functionCalling && "tool calling",
    m.features.promptCaching && "prompt caching",
    m.features.webSearch && "web search",
  ].filter(Boolean) as string[];
  const featText = feats.length > 1 ? `${feats.slice(0, -1).join(", ")} and ${feats[feats.length - 1]}` : feats[0];

  const scheduledChange = nextChangeFor(m.id);
  const retire = retirement(m);
  const successor = retire ? replacementFor(m) : undefined;
  const offPeak = deepseekHours.models.find((x) => x.id === m.id);
  const pos = pricePosition(m);
  const rank = providerRank(m);
  const outShare = Math.round(outputShare(m) * 100);
  const ratio = pr.input > 0 ? pr.output / pr.input : 0;
  const cacheOff = cacheDiscount(m);
  const cacheSave = cacheSavingPer10k(m);
  const batchOff = batchDiscount(m);
  const pages = contextPages(m);
  const tenDollars = repliesFor(m, 10);
  const ranks = taskRanks(m);
  const changed = lastChange(m);
  const paidModel = pr.input > 0 || pr.output > 0;

  const millionWords = Math.round((1_000_000 * 0.75) / 1000);
  const qa = [
    {
      q: `How much does the ${m.name} API cost?`,
      a: `${m.name} costs ${perM(pr.input)} per 1 million input tokens and ${perM(pr.output)} per 1 million output tokens${pr.cacheRead !== undefined ? `, with cached input at ${perM(pr.cacheRead)}` : ""}. A typical chat reply with 1,500 tokens in and 400 out costs about ${usd(ref)}.`,
    },
    {
      q: `How many words is 1 million tokens on ${m.name}?`,
      a: `About ${millionWords},000 English words. One token is roughly three quarters of a word, though ${p.name} models may split text slightly differently.`,
    },
    ...(paidModel && isIndexable(m)
      ? [
          {
            q: `Is ${m.name} expensive?`,
            a: `${m.name} is a ${pos.tier} model. For a typical chat reply it ${pos.cheaperThanPct >= 100 ? `is the cheapest of the ${pos.poolSize} models we track` : `is cheaper than ${pos.cheaperThanPct}% of the ${pos.poolSize} models we track`}${tenDollars ? `, and $10 buys about ${tenDollars.toLocaleString("en-US")} replies` : ""}.`,
          },
        ]
      : []),
    ...(pr.batchInput !== undefined
      ? [{ q: `Does ${m.name} have batch pricing?`, a: `Yes. Through the batch API, input costs ${perM(pr.batchInput)} and output ${perM(pr.batchOutput)} per 1 million tokens, with results returned within about 24 hours.` }]
      : []),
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
                { "@type": "ListItem", position: 1, name: "All models", item: `${site.url}/models/` },
                { "@type": "ListItem", position: 2, name: p.name, item: `${site.url}/providers/${m.provider}/` },
                { "@type": "ListItem", position: 3, name: m.name, item: `${site.url}${modelHref(m)}` },
              ],
            },
            { "@type": "FAQPage", mainEntity: qa.map((x) => ({ "@type": "Question", name: x.q, acceptedAnswer: { "@type": "Answer", text: x.a } })) },
          ],
        }}
      />
      <SiteHeader>
        <div className="pt-8">
          <nav aria-label="Breadcrumb" className="text-[0.875rem] text-white/65">
            <Link href="/models/" className="hover:text-white">All models</Link>
            <span aria-hidden="true"> / </span>
            <Link href={`/providers/${m.provider}/`} className="hover:text-white">{p.name}</Link>
          </nav>
          <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[0.8125rem]">
            <span aria-hidden="true" className="size-2.5 rounded-full" style={{ background: color }} />
            {p.name}
          </p>
          <h1 className="mt-3 text-[2.25rem] font-[800] leading-[1.08] tracking-[-0.025em] sm:text-[3rem]">{m.name} API pricing</h1>
          <p className="mt-3 max-w-[64ch] text-[1.0625rem] leading-relaxed text-white/75">
            {perM(pr.input)} per million input tokens and {perM(pr.output)} per million output tokens
            {m.contextWindow ? `, with a ${tokens(m.contextWindow)}-token context window` : ""}.
            {featText && ` Supports ${featText}.`}
            {retire && (retire.retired ? ` ${p.name} retired it on ${dateLabel(retire.date)}.` : ` ${p.name} plans to retire it on ${dateLabel(retire.date)}.`)}
          </p>
        </div>
      </SiteHeader>

      <main id="main" className="mx-auto max-w-6xl px-5">
        {retire && (
          <aside className={`mt-6 rounded-2xl border p-4 sm:p-5 ${retire.retired ? "border-amber bg-paper" : "border-amber/60 bg-paper"}`} role="note">
            <p className="font-[750]">
              {retire.retired
                ? `⛔ Retired on ${dateLabel(retire.date)}`
                : `⏳ Retiring on ${dateLabel(retire.date)}`}
            </p>
            <p className="mt-1 text-slate">
              {retire.retired
                ? `${p.name} no longer serves ${m.name}, so API requests to it fail. The prices below are its last published rates.`
                : `After that date ${p.name} stops serving ${m.name} and requests to it will fail. Plan your move before then.`}
              {successor && (
                <>
                  {" "}
                  Closest current {p.name} model:{" "}
                  <Link href={modelHref(successor)} className="font-[650] text-blue hover:underline">
                    {successor.name}
                  </Link>{" "}
                  ({perM(successor.price.input)} input, {perM(successor.price.output)} output per 1M tokens).
                </>
              )}
            </p>
          </aside>
        )}
        {scheduledChange && (
          <aside className="mt-6 rounded-2xl border border-amber/60 bg-paper p-4 sm:p-5" role="note">
            <p className="font-[750]">
              ⚠️ Price change on {dateLabel(scheduledChange.change.date)}: {scheduledChange.change.reason.toLowerCase()}
            </p>
            <p className="mt-1 text-slate">
              Input goes from {perM(scheduledChange.rates.from.input)} to {perM(scheduledChange.rates.to.input)} and output from {perM(scheduledChange.rates.from.output)} to{" "}
              {perM(scheduledChange.rates.to.output)} per 1M tokens.{" "}
              <Link href={`/price-increases/#${scheduledChange.change.id}`} className="font-[650] text-blue hover:underline">
                What it costs you and cheaper alternatives →
              </Link>
            </p>
          </aside>
        )}
        {offPeak && (
          <aside className="mt-6 rounded-2xl border border-mint/50 bg-mint-soft p-4 sm:p-5" role="note">
            <p className="font-[750]">🌙 Half price off-peak</p>
            <p className="mt-1 text-slate">
              The rates below are DeepSeek&rsquo;s peak prices. Outside peak hours (and all weekend) it costs {perM(offPeak.offPeak.input)} input and {perM(offPeak.offPeak.output)} output per 1M
              tokens.{" "}
              <Link href="/deepseek-peak-hours/" className="font-[650] text-blue hover:underline">
                Is it peak time now in your time zone? →
              </Link>
            </p>
          </aside>
        )}
        <section aria-labelledby="rates" className="mt-8">
          <h2 id="rates" className="text-[1.25rem] font-[700]">Rates per 1 million tokens</h2>
          <dl className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-4">
            <Rate label="Input" value={perM(pr.input)} tone="bg-blue-soft" />
            <Rate label="Output" value={perM(pr.output)} tone="bg-violet-soft" />
            {pr.cacheRead !== undefined && <Rate label="Cached input" value={perM(pr.cacheRead)} note="Repeated prompt text" tone="bg-mint-soft" />}
            {pr.cacheWrite !== undefined && <Rate label="Cache write" value={perM(pr.cacheWrite)} note="First time text is cached" />}
            {pr.batchInput !== undefined && <Rate label="Batch input" value={perM(pr.batchInput)} note="Results within ~24h" tone="bg-gold-soft" />}
            {pr.batchOutput !== undefined && <Rate label="Batch output" value={perM(pr.batchOutput)} tone="bg-gold-soft" />}
            {m.longContext && (
              <>
                <Rate label={`Input over ${tokens(m.longContext.threshold)}`} value={perM(m.longContext.input)} note="Long-prompt tier" tone="bg-amber-soft" />
                <Rate label={`Output over ${tokens(m.longContext.threshold)}`} value={perM(m.longContext.output)} tone="bg-amber-soft" />
              </>
            )}
            {m.contextWindow && <Rate label="Context window" value={tokens(m.contextWindow)} note="tokens" />}
            {m.maxOutput && <Rate label="Max output" value={tokens(m.maxOutput)} note="tokens" />}
          </dl>
          <p className="mt-3 text-[0.875rem] text-slate">
            {m.crossCheck
              ? m.crossCheck.match
                ? "✓ Input and output prices match a second independent source."
                : `A second source lists ${perM(m.crossCheck.input)} input and ${perM(m.crossCheck.output)} output. Check the official page.`
              : "Not listed by our second source, so not cross-checked."}{" "}
            {p.pricingUrl && (
              <a href={p.pricingUrl} rel="nofollow noopener" target="_blank" className="font-[600] text-blue hover:underline">
                {p.name} pricing page ↗
              </a>
            )}
          </p>
          <EmbedButton
            embedUrl={`${site.url}/embed/${m.provider}/${encodeURIComponent(m.model)}/`}
            pageUrl={`${site.url}${modelHref(m)}`}
            name={m.name}
            siteName={site.name}
          />
        </section>

        <section aria-labelledby="examples" className="mt-10 grid gap-6 lg:grid-cols-[1.3fr_1fr]">
          <div>
            <h2 id="examples" className="text-[1.25rem] font-[700]">What common requests cost</h2>
            <ul className="mt-3 divide-y divide-rule rounded-2xl border border-rule bg-paper">
              {EXAMPLES.map((ex) => {
                const c = costFor(m, { ...ex, cachedShare: 0, batch: false, requestsPerDay: 1000 });
                return (
                  <li key={ex.label} className="grid grid-cols-[1fr_auto] gap-4 px-5 py-4">
                    <span>
                      <span className="block font-[650]">{ex.label}</span>
                      <span className="text-[0.8125rem] text-slate">
                        {ex.detail}
                        {c.longContext && ", long-prompt rate"}
                      </span>
                    </span>
                    <span className="text-right">
                      <span className="block text-[1.125rem] font-[700]">{usd(c.perRequest)}</span>
                      <span className="text-[0.8125rem] text-slate">{usd(c.perDay)} per 1,000</span>
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
          <div className="flex flex-col justify-between gap-4 rounded-2xl bg-navy p-6 text-white">
            <div>
              <p className="text-[1.125rem] font-[700]">Price your own workload</p>
              <p className="mt-1 text-white/75">See what {m.name} costs per month for your usage, next to every other model.</p>
            </div>
            <Link href="/?in=20000&out=800&rpd=1000" className="self-start rounded-xl bg-gold px-4 py-2.5 font-[700] text-ink hover:brightness-105">
              Open the calculator
            </Link>
          </div>
        </section>

        {paidModel && (
          <section aria-labelledby="meaning" className="mt-10 max-w-[75ch]">
            <h2 id="meaning" className="text-[1.25rem] font-[700]">What {m.name}&rsquo;s pricing means in practice</h2>
            <div className="mt-3 space-y-3 leading-relaxed text-slate [&_strong]:text-ink">
              {isIndexable(m) && (
                <p>
                  <strong>A {pos.tier} model.</strong> For a typical chat reply, {m.name}{" "}
                  {pos.cheaperThanPct >= 100
                    ? `is the cheapest of the ${pos.poolSize} models we track`
                    : pos.cheaperThanPct <= 0
                      ? `is the most expensive of the ${pos.poolSize} models we track`
                      : `is cheaper than ${pos.cheaperThanPct}% of the other ${pos.poolSize - 1} models we track`}
                  {tenDollars ? <>, so $10 buys about {tenDollars.toLocaleString("en-US")} replies</> : null}.
                  {rank.of > 1 &&
                    (rank.rank === 1 ? (
                      <> It is the cheapest of {rank.of} {p.name} models on this site.</>
                    ) : rank.rank === rank.of ? (
                      <>
                        {" "}It is the most expensive of {rank.of} {p.name} models; the cheapest is{" "}
                        <Link href={modelHref(rank.cheapest)} className="font-[600] text-blue hover:underline">{rank.cheapest.name}</Link>.
                      </>
                    ) : (
                      <>
                        {" "}It ranks {rank.rank} of {rank.of} {p.name} models by price, between{" "}
                        <Link href={modelHref(rank.cheapest)} className="font-[600] text-blue hover:underline">{rank.cheapest.name}</Link> and{" "}
                        <Link href={modelHref(rank.priciest)} className="font-[600] text-blue hover:underline">{rank.priciest.name}</Link>.
                      </>
                    ))}
                </p>
              )}
              {ratio > 0 && (
                <p>
                  <strong>
                    {ratio < 0.95
                      ? "Output is cheaper than input."
                      : ratio < 1.05
                        ? "Output and input cost the same."
                        : `Output costs ${ratio >= 10 ? Math.round(ratio) : +ratio.toFixed(1)}× input.`}
                  </strong>{" "}
                  In a chat reply with 1,500 tokens in and 400 out, the reply makes up {outShare}% of the cost.{" "}
                  {outShare >= 50
                    ? "Asking for shorter answers is the quickest way to cut the bill."
                    : "Most of the bill is the prompt, so trimming instructions and context saves the most."}
                </p>
              )}
              <p>
                <strong>{cacheOff !== null ? `Caching takes ${cacheOff}% off repeated input.` : "No prompt-caching price."}</strong>{" "}
                {cacheOff !== null && cacheSave !== null
                  ? `An app that sends the same 2,000-token system prompt every time saves about ${usd(cacheSave)} per 10,000 requests by caching it.`
                  : `Instructions and documents you resend are billed at the full input rate every time, which adds up for chatbots and agents.`}
                {batchOff !== null && ` The batch API cuts a typical request by ${batchOff}%, worth it for jobs that can wait up to a day.`}
              </p>
              {pages && (
                <p>
                  <strong>About {pages.toLocaleString("en-US")} pages per prompt.</strong> The {tokens(m.contextWindow)}-token context window holds roughly that
                  much text at once{m.longContext ? `, but prompts over ${tokens(m.longContext.threshold)} tokens are billed at the higher long-prompt rate` : ""}.
                </p>
              )}
              {ranks.length > 0 && (
                <p>
                  <strong>Where it ranks.</strong> On our cheapest-model lists, {m.name} is{" "}
                  {ranks.map(({ task, rank: r }, i) => (
                    <span key={task.slug}>
                      {i > 0 && (i === ranks.length - 1 ? " and " : ", ")}#{r} for{" "}
                      <Link href={`/cheapest/${task.slug}/`} className="font-[600] text-blue hover:underline">{task.short}</Link>
                    </span>
                  ))}
                  .
                </p>
              )}
              {changed && (
                <p>
                  <strong>Latest change:</strong> {changed.text} on {dateLabel(changed.date)}.
                </p>
              )}
            </div>
          </section>
        )}

        <AdSlot />

        {versus.length > 0 && (
          <section aria-labelledby="versus" className="mt-10">
            <h2 id="versus" className="text-[1.25rem] font-[700]">Compare {m.name} head to head</h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {versus.map((p) => {
                const o = p.a.id === m.id ? p.b : p.a;
                return (
                  <li key={p.slug}>
                    <Link href={compareHref(p)} className="inline-flex items-center gap-1.5 rounded-full border border-rule bg-paper px-3 py-1.5 text-[0.875rem] hover:border-blue">
                      <span aria-hidden="true" className="size-2 rounded-full" style={{ background: providerColor(o.provider) }} />
                      vs {o.name}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {alternatives.length > 0 && (
          <section aria-labelledby="alts" className="mt-10">
            <h2 id="alts" className="text-[1.25rem] font-[700]">Cheaper models to compare</h2>
            <p className="mt-1 text-[0.875rem] text-slate">Cost of a 1,500-token prompt with a 400-token reply. Cheaper is not always as capable.</p>
            <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {alternatives.map(({ o, cost }) => (
                <li key={o.id}>
                  <Link href={modelHref(o)} className="group flex items-center justify-between gap-3 rounded-xl border border-rule bg-paper px-4 py-3 hover:border-blue">
                    <span className="min-w-0">
                      <span className="flex items-center gap-2 font-[650] group-hover:text-blue">
                        <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full" style={{ background: providerColor(o.provider) }} />
                        <span className="truncate">{o.name}</span>
                      </span>
                      <span className="block pl-[1.125rem] text-[0.8125rem] text-slate">{providerInfo(o.provider).name}</span>
                    </span>
                    <span className="shrink-0 text-right">
                      <span className="block font-[650]">{usd(cost)}</span>
                      <span className="rounded-md bg-mint-soft px-1.5 text-[0.75rem] font-[650] text-mint">{Math.round((1 - cost / ref) * 100)}% less</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <div className="mt-10 grid gap-8 lg:grid-cols-2">
          <section aria-labelledby="qa">
            <h2 id="qa" className="text-[1.25rem] font-[700]">Questions about {m.name} pricing</h2>
            <div className="mt-3 divide-y divide-rule rounded-2xl border border-rule bg-paper">
              {qa.map((x) => (
                <div key={x.q} className="px-5 py-4">
                  <h3 className="font-[650]">{x.q}</h3>
                  <p className="mt-1 leading-relaxed text-slate">{x.a}</p>
                </div>
              ))}
            </div>
          </section>
          <section aria-labelledby="history">
            <h2 id="history" className="text-[1.25rem] font-[700]">Price history</h2>
            <div className="mt-3 rounded-2xl border border-rule bg-paper px-5 py-4">
              {history.length === 0 ? (
                <p className="text-slate">No price changes since we started tracking this model. Data last changed {dateLabel(pricing.updatedAt)}.</p>
              ) : (
                <ul className="space-y-1.5">
                  {history.map(({ date, change }, i) => (
                    <li key={i}>
                      <span className="text-slate">{dateLabel(date)}:</span>{" "}
                      {change.type === "price"
                        ? `${({ input: "Input", output: "Output", cacheRead: "Cached input", cacheWrite: "Cache write", batchInput: "Batch input", batchOutput: "Batch output" } as Record<string, string>)[change.field] ?? change.field} price changed from ${perM(change.from ?? undefined)} to ${perM(change.to ?? undefined)} per 1M tokens${change.from && change.to !== null ? ` (${change.to > change.from ? "+" : ""}${Math.round(((change.to - change.from) / change.from) * 100)}%)` : ""}`
                        : change.type === "added"
                          ? "added to the tracker"
                          : "removed by the provider"}
                    </li>
                  ))}
                </ul>
              )}
            </div>
            {sameProvider.length > 0 && (
              <>
                <h2 className="mt-8 text-[1.25rem] font-[700]">Other {p.name} models</h2>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {sameProvider.map((o) => (
                    <li key={o.id}>
                      <Link href={modelHref(o)} className="inline-block rounded-full border border-rule bg-paper px-3 py-1.5 text-[0.875rem] hover:border-blue">
                        {o.name} <span className="text-slate">{perM(o.price.input)}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>
        </div>
      </main>
    </>
  );
}
