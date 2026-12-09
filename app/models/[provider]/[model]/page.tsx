import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AdSlot } from "@/components/AdSlot";
import { JsonLd } from "@/components/JsonLd";
import { costFor } from "@/lib/cost";
import { findModel, historyFor, modelHref, models, pricing, providerInfo } from "@/lib/data";
import { dateLabel, perM, tokens, usd } from "@/lib/format";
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
    title: `${m.name} API pricing and cost calculator`,
    description: `${m.name} by ${p} costs ${perM(m.price.input)} per 1M input tokens and ${perM(m.price.output)} per 1M output tokens. See cached, batch and long-context rates and what common workloads cost.`,
    alternates: { canonical: modelHref(m) },
  };
}

const EXAMPLES = [
  { label: "A chat reply", detail: "1,500 tokens in, 400 out", inputTokens: 1_500, outputTokens: 400 },
  { label: "Answering from a document (RAG)", detail: "20,000 tokens in, 800 out", inputTokens: 20_000, outputTokens: 800 },
  { label: "Summarizing a long report", detail: "100,000 tokens in, 2,000 out", inputTokens: 100_000, outputTokens: 2_000 },
];

function Row({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="grid grid-cols-[1fr_auto] gap-4 px-4 py-2.5">
      <dt>
        {label}
        {note && <span className="block text-[0.8125rem] text-slate">{note}</span>}
      </dt>
      <dd className="text-right font-[600]">{value}</dd>
    </div>
  );
}

export default async function ModelPage({ params }: { params: Promise<Params> }) {
  const m = await load(params);
  const p = providerInfo(m.provider);
  const history = historyFor(m.id);
  const pr = m.price;

  // Cheaper models from any provider that can take the same prompt size.
  const ref = costFor(m, { inputTokens: 1_500, outputTokens: 400, cachedShare: 0, batch: false, requestsPerDay: 1 }).perRequest;
  const alternatives = models
    .filter((o) => o.id !== m.id && (o.contextWindow ?? 0) >= Math.min(m.contextWindow ?? 0, 128_000))
    .map((o) => ({ o, cost: costFor(o, { inputTokens: 1_500, outputTokens: 400, cachedShare: 0, batch: false, requestsPerDay: 1 }).perRequest }))
    .filter((x) => x.cost < ref)
    .sort((a, b) => b.cost - a.cost)
    .slice(0, 6);

  const feats = [
    m.features.reasoning && "reasoning",
    m.features.vision && "image input",
    m.features.functionCalling && "tool calling",
    m.features.promptCaching && "prompt caching",
    m.features.webSearch && "web search",
  ].filter(Boolean) as string[];

  const calcLink = `/?in=20000&out=800&rpd=1000`;

  return (
    <div className="pt-8">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "All models", item: `${site.url}/models/` },
            { "@type": "ListItem", position: 2, name: p.name, item: `${site.url}/providers/${m.provider}/` },
            { "@type": "ListItem", position: 3, name: m.name, item: `${site.url}${modelHref(m)}` },
          ],
        }}
      />
      <nav aria-label="Breadcrumb" className="text-[0.875rem] text-slate">
        <Link href="/models/" className="hover:text-ink">All models</Link>
        <span aria-hidden="true"> / </span>
        <Link href={`/providers/${m.provider}/`} className="hover:text-ink">{p.name}</Link>
      </nav>

      <h1 className="mt-3 text-[2.25rem] font-[750] leading-tight tracking-[-0.02em] sm:text-[2.75rem]">{m.name} API pricing</h1>
      <p className="mt-3 max-w-[64ch] text-[1.0625rem] leading-relaxed text-slate">
        {m.name} from {p.name} costs <strong className="text-ink">{perM(pr.input)}</strong> per million input tokens and{" "}
        <strong className="text-ink">{perM(pr.output)}</strong> per million output tokens
        {m.contextWindow ? `, with a ${tokens(m.contextWindow)}-token context window` : ""}.
        {feats.length > 0 && ` It supports ${feats.length > 1 ? `${feats.slice(0, -1).join(", ")} and ${feats[feats.length - 1]}` : feats[0]}.`}
        {m.deprecationDate && ` ${p.name} plans to retire it on ${m.deprecationDate}.`}
      </p>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_1fr]">
        <section aria-labelledby="rates">
          <h2 id="rates" className="text-[1.25rem] font-[650]">Rates per 1M tokens</h2>
          <dl className="mt-3 divide-y divide-rule rounded-[6px] border border-rule bg-paper">
            <Row label="Input" value={perM(pr.input)} />
            <Row label="Output" value={perM(pr.output)} />
            {pr.cacheRead !== undefined && <Row label="Cached input (read)" value={perM(pr.cacheRead)} note="Repeated prompt text served from cache" />}
            {pr.cacheWrite !== undefined && <Row label="Cache write" value={perM(pr.cacheWrite)} note="Charged when text is first stored in the cache" />}
            {pr.batchInput !== undefined && <Row label="Batch input" value={perM(pr.batchInput)} note="Results within about 24 hours" />}
            {pr.batchOutput !== undefined && <Row label="Batch output" value={perM(pr.batchOutput)} />}
            {m.longContext && (
              <>
                <Row label={`Input above ${tokens(m.longContext.threshold)} tokens`} value={perM(m.longContext.input)} note="Long-context tier" />
                <Row label={`Output above ${tokens(m.longContext.threshold)} tokens`} value={perM(m.longContext.output)} />
              </>
            )}
            {m.maxOutput && <Row label="Maximum output" value={`${tokens(m.maxOutput)} tokens`} />}
          </dl>
          <p className="mt-3 text-[0.875rem] text-slate">
            {m.crossCheck
              ? m.crossCheck.match
                ? "Input and output prices match a second independent source."
                : `A second source lists ${perM(m.crossCheck.input)} input and ${perM(m.crossCheck.output)} output. Check the official page.`
              : "Not listed by our second source, so not cross-checked."}{" "}
            {p.pricingUrl && (
              <a href={p.pricingUrl} rel="nofollow noopener" target="_blank" className="text-cobalt underline underline-offset-2">
                {p.name} pricing page
              </a>
            )}
          </p>
        </section>

        <section aria-labelledby="examples">
          <h2 id="examples" className="text-[1.25rem] font-[650]">What common requests cost</h2>
          <div className="mt-3 divide-y divide-rule rounded-[6px] border border-rule bg-paper">
            {EXAMPLES.map((ex) => {
              const c = costFor(m, { ...ex, cachedShare: 0, batch: false, requestsPerDay: 1000 });
              return (
                <div key={ex.label} className="grid grid-cols-[1fr_auto] gap-4 px-4 py-3">
                  <div>
                    <p className="font-[600]">{ex.label}</p>
                    <p className="text-[0.8125rem] text-slate">
                      {ex.detail}
                      {c.longContext && ", long-context rate"}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-[650]">{usd(c.perRequest)}</p>
                    <p className="text-[0.8125rem] text-slate">{usd(c.perDay)} per 1,000</p>
                  </div>
                </div>
              );
            })}
          </div>
          <Link href={calcLink} className="mt-4 inline-block rounded-[4px] bg-cobalt px-4 py-2 font-[600] text-white hover:bg-[#2238b5]">
            Price your own workload
          </Link>
        </section>
      </div>

      <AdSlot />

      {alternatives.length > 0 && (
        <section aria-labelledby="alts" className="mt-12">
          <h2 id="alts" className="text-[1.25rem] font-[650]">Cheaper models to compare</h2>
          <p className="mt-1 text-[0.875rem] text-slate">Cost of a 1,500-token prompt with a 400-token reply. Cheaper is not always as capable.</p>
          <ul className="mt-3 divide-y divide-rule rounded-[6px] border border-rule bg-paper">
            {alternatives.map(({ o, cost }) => (
              <li key={o.id} className="grid grid-cols-[1fr_auto] gap-4 px-4 py-2.5">
                <span>
                  <Link href={modelHref(o)} className="font-[600] hover:text-cobalt hover:underline">{o.name}</Link>
                  <span className="text-slate">, {providerInfo(o.provider).name}</span>
                </span>
                <span className="text-right">
                  {usd(cost)} <span className="text-[0.8125rem] text-slate">({Math.round((1 - cost / ref) * 100)}% less)</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="history" className="mt-12">
        <h2 id="history" className="text-[1.25rem] font-[650]">Price history</h2>
        {history.length === 0 ? (
          <p className="mt-2 text-slate">
            No price changes since we started tracking this model. Data last changed {dateLabel(pricing.updatedAt)}.
          </p>
        ) : (
          <ul className="mt-3 space-y-1.5">
            {history.map(({ date, change }, i) => (
              <li key={i}>
                <span className="text-slate">{dateLabel(date)}:</span>{" "}
                {change.type === "price"
                  ? `${change.field} changed from ${perM(change.from ?? undefined)} to ${perM(change.to ?? undefined)}`
                  : change.type === "added"
                    ? "added to the tracker"
                    : "removed by the provider"}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
