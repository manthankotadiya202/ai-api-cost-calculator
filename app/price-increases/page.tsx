import type { Metadata } from "next";
import Link from "next/link";
import { Countdown } from "@/components/Countdown";
import { ToolPage } from "@/components/tools/ToolPage";
import { modelHref, models, providerInfo } from "@/lib/data";
import { dateLabel, perM, usd } from "@/lib/format";
import { alternativesFor, monthlyBeforeAfter, recent, upcoming, type Rates, type ScheduledChange } from "@/lib/price-watch";

export const metadata: Metadata = {
  title: "Upcoming AI API Price Increases (2027): What Changes and When",
  description:
    "Announced AI API price changes with a countdown, what each one adds to a typical bill, and cheaper alternatives. Gemini 3.8 Flash doubles on January 1, 2027. Checked against official pricing pages.",
  alternates: { canonical: "/price-increases/" },
};

const pct = (a: number, b: number) => (a > 0 ? Math.round((b / a - 1) * 100) : 0);

function RatesRow({ label, from, to }: { label: string; from?: number; to?: number }) {
  if (from === undefined || to === undefined) return null;
  return (
    <tr className="border-t border-rule">
      <th scope="row" className="py-2 pr-3 text-left font-[600]">
        {label}
      </th>
      <td className="py-2 pr-3 text-right tabular-nums text-slate line-through decoration-slate/50">{perM(from)}</td>
      <td className="py-2 pr-3 text-right font-[700] tabular-nums">{perM(to)}</td>
      <td className={`py-2 text-right font-[650] tabular-nums ${to > from ? "text-amber" : "text-mint"}`}>
        {to > from ? "+" : ""}
        {pct(from, to)}%
      </td>
    </tr>
  );
}

function ChangeCard({ c, upcomingChange }: { c: ScheduledChange; upcomingChange: boolean }) {
  // Every model named in the change, including any that have since been retired and removed.
  const all = c.models.map((x) => ({ ...x, m: models.find((m) => m.id === x.id) }));
  const affected = all.filter((x) => x.m);
  const lead = affected[0];
  const impact = lead ? monthlyBeforeAfter(lead.m!, lead.from, lead.to) : null;
  const alts = lead && impact ? alternativesFor(lead.m!, impact.after) : [];
  const sameRates = affected.every((x) => JSON.stringify(x.from) === JSON.stringify(lead?.from) && JSON.stringify(x.to) === JSON.stringify(lead?.to));
  const rates = (r: Rates) => r;
  return (
    <article id={c.id} className={`rounded-2xl border bg-paper p-5 sm:p-7 ${upcomingChange ? "border-amber/60" : "border-rule"}`}>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-[0.8125rem] font-[700] uppercase tracking-[0.06em] text-slate">
            {providerInfo(c.provider).name} · {upcomingChange ? "Takes effect" : "Took effect"} {dateLabel(c.date)}
          </p>
          <h2 className="mt-1 text-[1.5rem] font-[750] leading-tight">{c.title}</h2>
        </div>
        {upcomingChange && <Countdown date={c.date} />}
      </div>
      <p className="mt-3 max-w-[75ch] leading-relaxed text-slate">{c.summary}</p>

      <div className="mt-5 grid gap-6 lg:grid-cols-2">
        <div>
          <h3 className="font-[700]">
            {sameRates && all.length > 1 ? `${all.map((x) => x.name).join(", ")}: per 1M tokens` : `${lead?.m?.name ?? all[0]?.name}: per 1M tokens`}
          </h3>
          <table className="mt-2 w-full text-[0.9375rem]">
            <thead className="text-left text-[0.8125rem] text-slate">
              <tr>
                <th className="py-1 font-[600]" />
                <th className="py-1 pr-3 text-right font-[600]">Before</th>
                <th className="py-1 pr-3 text-right font-[600]">After</th>
                <th className="py-1 text-right font-[600]">Change</th>
              </tr>
            </thead>
            <tbody>
              {lead && (
                <>
                  <RatesRow label="Input" from={rates(lead.from).input} to={lead.to.input} />
                  <RatesRow label="Cached input" from={lead.from.cacheRead} to={lead.to.cacheRead} />
                  <RatesRow label="Output" from={lead.from.output} to={lead.to.output} />
                </>
              )}
            </tbody>
          </table>
          {impact && (
            <p className="mt-3 rounded-xl border border-rule bg-canvas p-3 text-[0.9375rem]">
              <strong>What it means:</strong> 1,000 chat replies a day on {lead!.m!.name} go from {usd(impact.before)} to{" "}
              <strong>{usd(impact.after)} a month</strong>, {usd(impact.after - impact.before)} more.
            </p>
          )}
          {all.length > 1 && (
            <p className="mt-2 text-[0.875rem] text-slate">
              Affected:{" "}
              {all.map((x, i) => (
                <span key={x.id}>
                  {i > 0 && ", "}
                  {x.m ? (
                    <Link href={modelHref(x.m)} className="font-[600] text-blue hover:underline">
                      {x.name}
                    </Link>
                  ) : (
                    <span className="font-[600]">{x.name} (since retired)</span>
                  )}
                </span>
              ))}
            </p>
          )}
        </div>
        {alts.length > 0 && impact && (
          <div>
            <h3 className="font-[700]">Cheaper alternatives after the change</h3>
            <p className="text-[0.875rem] text-slate">Same features ({[lead!.m!.features.vision && "images", lead!.m!.features.functionCalling && "tool calling"].filter(Boolean).join(", ") || "text"}), other providers, same workload.</p>
            <ul className="mt-2 divide-y divide-rule rounded-xl border border-rule">
              {alts.map((a) => (
                <li key={a.m.id} className="flex items-center justify-between gap-3 px-3 py-2">
                  <span>
                    <Link href={modelHref(a.m)} className="font-[650] hover:underline">
                      {a.m.name}
                    </Link>
                    <span className="block text-[0.75rem] text-slate">{providerInfo(a.m.provider).name}</span>
                  </span>
                  <span className="text-right tabular-nums">
                    {usd(a.perMonth)}/mo
                    <span className="block text-[0.75rem] font-[650] text-mint">saves {usd(impact.after - a.perMonth)}</span>
                  </span>
                </li>
              ))}
            </ul>
            <Link href="/which-model/" className="mt-2 inline-block text-[0.875rem] font-[650] text-blue hover:underline">
              Find the best model for your job →
            </Link>
          </div>
        )}
      </div>
      <p className="mt-4 text-[0.8125rem] text-slate">
        Source:{" "}
        {c.sources.map((s, i) => (
          <span key={s.url}>
            {i > 0 && " · "}
            <a href={s.url} rel="nofollow noopener" target="_blank" className="underline underline-offset-2">
              {s.title}
            </a>
          </span>
        ))}
        . Checked {dateLabel(c.checked)}.
      </p>
    </article>
  );
}

export default function PriceIncreasesPage() {
  const next = upcoming();
  const past = recent();
  const first = next[0];
  const QA = [
    {
      q: "Is the Gemini 3.8 Flash price going up?",
      a: "Yes. Google's introductory pricing for Gemini 3.8, 3.7 and 3.6 Flash ends on December 31, 2026. From January 1, 2027 the standard rates are $1.50 per million input tokens, $0.15 cached input and $7.50 output, double the introductory $0.75, $0.075 and $3.75.",
    },
    {
      q: "Why do AI API prices go up?",
      a: "Most increases so far have been launch or introductory discounts ending on schedule. Some providers also charge more at busy times, like DeepSeek's peak-hour rates, or raise prices when demand outgrows capacity.",
    },
    {
      q: "How do I find out about price changes early?",
      a: "This page lists every announced change we've confirmed on an official pricing page. You can also sign up for free email alerts, which tell you when a price on a model you follow changes.",
    },
  ];
  return (
    <ToolPage
      path="/price-increases/"
      name="Upcoming AI API price increases"
      title="Upcoming AI price increases"
      intro={
        first ? (
          <>
            Announced price changes, confirmed on the providers&rsquo; own pricing pages. Next up: <strong className="text-white">{first.title}</strong> on{" "}
            {dateLabel(first.date)}.
          </>
        ) : (
          "Announced price changes, confirmed on the providers' own pricing pages, with what each one means for your bill."
        )
      }
      qa={QA}
      category="FinanceApplication"
      related={[
        { href: "/changes/", label: "Every price change so far" },
        { href: "/alerts/", label: "Free price-change email alerts" },
        { href: "/deepseek-peak-hours/", label: "DeepSeek peak hours clock" },
      ]}
    >
      <div className="space-y-6">
        {next.length === 0 && <p className="rounded-xl border border-rule bg-paper p-5 text-slate">No announced price changes right now. We check the official pricing pages every day.</p>}
        {next.map((c) => (
          <ChangeCard key={c.id} c={c} upcomingChange />
        ))}
        {past.length > 0 && (
          <>
            <h2 className="pt-4 text-[1.25rem] font-[700]">Recent price increases</h2>
            {past.map((c) => (
              <ChangeCard key={c.id} c={c} upcomingChange={false} />
            ))}
          </>
        )}
        <p className="text-[0.875rem] text-slate">
          Want an email when a price changes? <Link href="/alerts/" className="font-[650] text-blue hover:underline">Get free price alerts</Link>.
        </p>
      </div>
    </ToolPage>
  );
}
