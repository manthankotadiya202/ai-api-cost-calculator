import type { Metadata } from "next";
import { ToolPage } from "@/components/tools/ToolPage";
import data from "@/data/shutdowns.json";
import retiredFile from "@/data/retired.json";
import { modelHref, models } from "@/lib/data";
import { dateLabel } from "@/lib/format";
import { nextChangeFor } from "@/lib/price-watch";
import { todayUtc } from "@/lib/retirement";
import { shutdownState, sortShutdowns, type Shutdown } from "@/lib/shutdowns";
import type { Model } from "@/lib/types";
import { ShutdownChecker, type PricedModel } from "./ShutdownChecker";

export const metadata: Metadata = {
  title: "Is My AI Model Shutting Down? Shutdown Dates Checker (2027)",
  description:
    "Paste your code or model names to see which AI models are shutting down, when, what replaces them and what the switch costs. GPT-4o and GPT-4.1 end on January 14, 2027.",
  alternates: { canonical: "/model-shutdowns/" },
};

const QA = [
  {
    q: "When does GPT-4o shut down in the API?",
    a: "On January 14, 2027, together with GPT-4o mini, GPT-4.1 and GPT-4.1 mini. OpenAI suggests GPT-6 Luna as the replacement for all four. The May 2024 version of GPT-4o already stopped on October 23, 2026.",
  },
  {
    q: "What happens to my app when a model shuts down?",
    a: "Usually every request that names it fails with an error until you change the model name. Some providers reroute instead: the old name keeps working, but a different model answers, so quality, speed and price can change without an error. This page marks which one applies.",
  },
  {
    q: "Why can the same model have two dates?",
    a: "Each platform sets its own schedule. A model can end on the provider's own API and stay on a cloud platform, or the other way round. This page covers the providers' own APIs, plus Google Cloud for Gemini. If you use Azure, Amazon Bedrock or another platform, check its own list.",
  },
  {
    q: "Is my code uploaded when I paste it?",
    a: "No. The check runs in your browser and the text isn't sent or saved anywhere. Even so, leave out passwords and API keys.",
  },
];

/** Prices for every model the list mentions, keyed by the provider's own model id. */
function pricesFor(list: Shutdown[]): Record<string, PricedModel> {
  const known = new Map<string, Model>();
  for (const e of retiredFile.models as unknown as { model: Model }[]) known.set(e.model.model, e.model);
  for (const m of models) known.set(m.model, m);
  const live = new Set(models.map((m) => m.model));
  const out: Record<string, PricedModel> = {};
  for (const id of new Set(list.flatMap((s) => [...s.ids, ...s.to]))) {
    const m = known.get(id) ?? known.get(id.replace(/-\d{8}$/, ""));
    if (!m) continue;
    const next = nextChangeFor(m.id);
    out[id] = {
      name: m.name,
      price: m.price,
      longContext: m.longContext,
      href: live.has(m.model) ? modelHref(m) : undefined,
      change: next ? { date: next.change.date, price: { ...m.price, ...next.rates.to } } : undefined,
    };
  }
  return out;
}

export default function ModelShutdownsPage() {
  const on = todayUtc();
  const list = data.models as Shutdown[];
  const sources: Record<string, { platform: string; title: string; url: string; checked: string }> = data.sources;
  const listed = new Set(list.flatMap((s) => s.ids));
  // Dates we hold in the price data for ids the hand-checked list doesn't cover.
  const otherDates = Object.fromEntries(models.filter((m) => m.deprecationDate && !listed.has(m.model)).map((m) => [m.model, m.deprecationDate!]));
  const sorted = sortShutdowns(list, on);
  const groups = [
    { id: "coming", title: "Shutting down next", rows: sorted.filter((s) => shutdownState(s, on) === "upcoming") },
    { id: "rerouted", title: "Still answers, but from another model", rows: sorted.filter((s) => shutdownState(s, on) === "rerouted") },
    { id: "gone", title: "Already shut down", rows: sorted.filter((s) => shutdownState(s, on) === "stopped") },
  ].filter((g) => g.rows.length > 0);

  return (
    <ToolPage
      path="/model-shutdowns/"
      name="AI model shutdown checker"
      title="Is your AI model shutting down?"
      intro="Paste your code, settings or a list of model names. See which ones are ending, when, what the provider says to use instead, and what the switch costs."
      qa={QA}
      category="DeveloperApplication"
      related={[
        { href: "/prompt-cost/", label: "Prompt cost checker" },
        { href: "/which-model/", label: "Which AI model should I use?" },
        { href: "/price-increases/", label: "Upcoming AI price increases" },
      ]}
    >
      <ShutdownChecker list={list} platforms={Object.fromEntries(Object.entries(sources).map(([k, s]) => [k, s.platform]))} prices={pricesFor(list)} otherDates={otherDates} builtOn={on} />

      {groups.map((g) => (
        <section key={g.id} aria-labelledby={g.id} className="mt-10">
          <h2 id={g.id} className="text-[1.25rem] font-[700]">
            {g.title}
          </h2>
          <div className="mt-3 overflow-x-auto rounded-2xl border border-rule bg-paper" tabIndex={0} role="region" aria-labelledby={g.id}>
            <table className="w-full min-w-[640px] text-left text-[0.9375rem]">
              <thead className="bg-canvas text-[0.8125rem] text-slate">
                <tr>
                  {["Model", "Where", "Date", "Suggested replacement"].map((h) => (
                    <th key={h} scope="col" className="px-4 py-2 font-[600]">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-rule">
                {g.rows.map((s) => (
                  <tr key={s.source + s.name} className="align-top">
                    <th scope="row" className="px-4 py-2 font-[600]">
                      {s.name}
                      {s.note && <span className="block text-[0.8125rem] font-[400] text-slate">{s.note}</span>}
                    </th>
                    <td className="px-4 py-2">{sources[s.source].platform}</td>
                    <td className="whitespace-nowrap px-4 py-2 tabular-nums">{s.date ? dateLabel(s.date) : "In effect"}</td>
                    <td className="px-4 py-2 font-mono text-[0.8125rem]">{s.to.length ? s.to.join(", ") : <span className="font-sans text-slate">None named</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}

      <section aria-labelledby="sources" className="mt-10">
        <h2 id="sources" className="text-[1.25rem] font-[700]">
          Where the dates come from
        </h2>
        <p className="mt-1 max-w-[75ch] text-slate">
          Each date is read from the provider&rsquo;s own page. The list covers the models people use most, not every old version. Providers can change a date, so confirm it before you plan around it.
        </p>
        <ul className="mt-3 space-y-1.5 text-[0.875rem] text-slate">
          {Object.entries(sources).map(([k, s]) => (
            <li key={k}>
              <strong className="text-ink">{s.platform}:</strong>{" "}
              <a href={s.url} rel="nofollow noopener" target="_blank" className="underline underline-offset-2">
                {s.title}
              </a>
              , page version from {dateLabel(s.checked)}.
            </li>
          ))}
        </ul>
      </section>
    </ToolPage>
  );
}
