/**
 * Posts built from our own price data: a weekly price report and an explainer for each new model.
 * The numbers come straight from data/*.json; an AI model (if configured) only writes a short intro.
 */
import { costFor } from "../../lib/cost";
import { SCENARIOS, wordsToTokens } from "../../lib/scenarios";
import type { ChangelogEntry, Model, PricingData } from "../../lib/types";
import { aiAvailable, chat } from "./ai";
import { humanDate, slugDate } from "./lib";
import type { Generated } from "./run";

type Ctx = { pricing: PricingData; changelog: ChangelogEntry[]; providerName: (slug: string) => string; featured: string[] };

const usd = (n: number) =>
  n >= 100 ? `$${Math.round(n).toLocaleString("en-US")}` : n >= 1 ? `$${n.toFixed(2)}` : n >= 0.01 ? `$${n.toFixed(4)}` : `$${n.toFixed(6)}`;
const perM = (n: number | undefined) => (n === undefined ? "—" : n === 0 ? "Free" : `$${n < 1 ? n.toFixed(3).replace(/0$/, "") : n.toFixed(2)}`);
const href = (m: Model) => `/models/${m.provider}/${encodeURIComponent(m.model)}/`;
const FIELD: Record<string, string> = { input: "Input", output: "Output", cacheRead: "Cached input", cacheWrite: "Cache write", batchInput: "Batch input", batchOutput: "Batch output" };

function scenarioCost(m: Model, i: number) {
  const s = SCENARIOS[i];
  const w = { inputTokens: wordsToTokens(s.inWords), outputTokens: wordsToTokens(s.outWords), requestsPerDay: s.perDay, cachedShare: s.cachedPct / 100, batch: Boolean(s.batch) };
  if (m.contextWindow && m.contextWindow < w.inputTokens) return null;
  const c = costFor(m, w);
  return s.oneOff ? c.perRequest : c.perMonth;
}

async function aiIntro(facts: string): Promise<string | null> {
  if (!aiAvailable) return null;
  try {
    const reply = String(
      (await chat(
        "You write two or three plain-English sentences that introduce a short post about AI API prices. Use only the facts given. No links, no markdown, no hype, no numbers that are not in the facts.",
        facts,
        300,
      )) ?? "",
    ).trim();
    const ok = reply.length > 60 && reply.length < 700 && !/https?:|[<>#*]|as an ai/i.test(reply);
    return ok ? reply : null;
  } catch {
    return null;
  }
}

export async function weeklyReport(ctx: Ctx, now: Date, force: boolean): Promise<Generated | null> {
  if (!force && now.getUTCDay() !== 1) return null;
  const since = slugDate(new Date(now.getTime() - 7 * 86400_000));
  const entries = ctx.changelog.filter((e) => e.date > since);
  const changes = entries.flatMap((e) => e.changes.map((c) => ({ ...c, date: e.date })));
  if (changes.length === 0) {
    console.log("Weekly report skipped: no price changes in the last 7 days.");
    return null;
  }
  const byId = new Map(ctx.pricing.models.map((m) => [m.id, m]));
  const priced = changes.filter((c) => c.type === "price") as Extract<(typeof changes)[number], { type: "price" }>[];
  const cuts = priced.filter((c) => c.from !== null && c.to !== null && c.to < c.from).length;
  const ups = priced.filter((c) => c.from !== null && c.to !== null && c.to > c.from).length;
  const added = changes.filter((c) => c.type === "added").map((c) => byId.get(c.id)).filter((m): m is Model => Boolean(m));
  const removed = changes.filter((c) => c.type === "removed");

  const bits = [cuts && `${cuts} price cut${cuts > 1 ? "s" : ""}`, ups && `${ups} increase${ups > 1 ? "s" : ""}`, added.length && `${added.length} new model${added.length > 1 ? "s" : ""}`].filter(Boolean);
  const date = slugDate(now);
  const title = `AI API prices this week: ${bits.join(", ") || `${removed.length} models retired`}`;
  const facts = `Week ending ${humanDate(date)}. ${bits.join(", ")}. ${removed.length} models retired. New models: ${added.map((m) => `${m.name} by ${ctx.providerName(m.provider)}`).join("; ") || "none"}.`;
  const intro = (await aiIntro(facts)) ?? `Here is everything that changed in AI API pricing in the week to ${humanDate(date)}: ${bits.join(", ") || "a few retired models"}. All prices are in US dollars per 1 million tokens.`;

  const lines: string[] = [intro, "", "## At a glance", ""];
  lines.push(`- **Price cuts:** ${cuts}`, `- **Price increases:** ${ups}`, `- **New models:** ${added.length}`, `- **Retired models:** ${removed.length}`, "");
  if (priced.length) {
    lines.push("## Price changes", "", "| Model | Price | Before | After | Change |", "|---|---|---|---|---|");
    for (const c of priced) {
      const m = byId.get(c.id);
      const name = m ? `[${m.name}](${href(m)})` : c.id;
      const pct = c.from && c.to !== null ? `${c.to > c.from ? "+" : ""}${Math.round(((c.to - c.from) / c.from) * 100)}%` : "—";
      lines.push(`| ${name} | ${FIELD[c.field] ?? c.field} | ${perM(c.from ?? undefined)} | ${perM(c.to ?? undefined)} | ${pct} |`);
    }
    lines.push("");
  }
  if (added.length) {
    lines.push("## New models", "");
    for (const m of added) lines.push(`- [${m.name}](${href(m)}) from ${ctx.providerName(m.provider)}: ${perM(m.price.input)} input, ${perM(m.price.output)} output`);
    lines.push("");
  }
  if (removed.length) {
    lines.push("## Retired", "", ...removed.map((c) => `- ${c.id}`), "");
  }
  const popular = ctx.featured.map((id) => byId.get(id)).filter((m): m is Model => Boolean(m));
  lines.push("## Cheapest popular model for everyday jobs", "", "| Job | Cheapest popular model | Cost |", "|---|---|---|");
  for (const i of [0, 1, 2]) {
    const best = popular.map((m) => ({ m, v: scenarioCost(m, i) })).filter((x): x is { m: Model; v: number } => x.v !== null).sort((a, b) => a.v - b.v)[0];
    if (best) lines.push(`| ${SCENARIOS[i].title} (${SCENARIOS[i].who}) | [${best.m.name}](${href(best.m)}) | ${usd(best.v)} a month |`);
  }
  lines.push("", "See every change as it happens on the [price changes page](/changes/), or [price your own workload](/).");

  return { slug: `ai-api-price-report-${date}`, type: "report", title, front: { title, description: `${bits.join(", ") || "Retired models"} in AI API pricing for the week to ${humanDate(date)}, with the cheapest popular models for everyday jobs.`.slice(0, 190), date, type: "report", cover: `/blog/ai-api-price-report-${date}-cover.png`, ai: intro !== null && aiAvailable, tags: ["Prices"] }, body: lines.join("\n"), image: null, problems: [] };
}

export async function modelExplainers(ctx: Ctx, explained: Set<string>, now: Date, max = 2): Promise<Generated[]> {
  const byId = new Map(ctx.pricing.models.map((m) => [m.id, m]));
  const fresh = ctx.changelog
    .flatMap((e) => e.changes.filter((c) => c.type === "added").map((c) => c.id))
    .filter((id) => !explained.has(id) && byId.has(id))
    .slice(0, max);
  const out: Generated[] = [];
  const popular = ctx.featured.map((id) => byId.get(id)).filter((m): m is Model => Boolean(m));
  for (const id of fresh) {
    const m = byId.get(id)!;
    const prov = ctx.providerName(m.provider);
    const feats = [m.features.reasoning && "reasoning", m.features.vision && "reading images", m.features.functionCalling && "tool calling", m.features.promptCaching && "prompt caching"].filter(Boolean) as string[];
    const facts = `${prov} added ${m.name} to its API. Input ${perM(m.price.input)} and output ${perM(m.price.output)} per 1 million tokens.${m.contextWindow ? ` Context window ${m.contextWindow.toLocaleString("en-US")} tokens.` : ""}${feats.length ? ` Supports ${feats.length > 1 ? `${feats.slice(0, -1).join(", ")} and ${feats[feats.length - 1]}` : feats[0]}.` : ""}`;
    const intro = (await aiIntro(facts)) ?? `${facts} Here is what that means in real money, and how it compares with the models people already use.`;
    const rows = SCENARIOS.map((s, i) => {
      const mine = scenarioCost(m, i);
      const best = popular.map((p) => ({ p, v: scenarioCost(p, i) })).filter((x): x is { p: Model; v: number } => x.v !== null).sort((a, b) => a.v - b.v)[0];
      return `| ${s.title} (${s.who}) | ${mine === null ? "Prompt too long" : `${usd(mine)}${s.oneOff ? " total" : " a month"}`} | ${best ? `${usd(best.v)} on ${best.p.name}` : "—"} |`;
    });
    const siblings = ctx.pricing.models.filter((o) => o.provider === m.provider && o.id !== m.id).sort((a, b) => Math.abs(a.price.input - m.price.input) - Math.abs(b.price.input - m.price.input)).slice(0, 4);
    const body = [
      intro,
      "",
      "## Prices",
      "",
      "| | Per 1M tokens |",
      "|---|---|",
      `| Input | ${perM(m.price.input)} |`,
      `| Output | ${perM(m.price.output)} |`,
      ...(m.price.cacheRead !== undefined ? [`| Cached input | ${perM(m.price.cacheRead)} |`] : []),
      ...(m.price.batchInput !== undefined ? [`| Batch input / output | ${perM(m.price.batchInput)} / ${perM(m.price.batchOutput)} |`] : []),
      ...(m.longContext ? [`| Input over ${m.longContext.threshold.toLocaleString("en-US")} tokens | ${perM(m.longContext.input)} |`] : []),
      "",
      "## What it costs for everyday jobs",
      "",
      `| Job | ${m.name} | Cheapest popular model |`,
      "|---|---|---|",
      ...rows,
      "",
      ...(siblings.length ? ["## Other " + prov + " models at a similar price", "", ...siblings.map((o) => `- [${o.name}](${href(o)}): ${perM(o.price.input)} input, ${perM(o.price.output)} output`), ""] : []),
      `See the full [${m.name} pricing page](${href(m)}) or compare it with every other model in the [calculator](/?m=${encodeURIComponent(m.id)}).`,
    ].join("\n");
    const date = slugDate(now);
    const slug = `${m.provider}-${m.model}-pricing`.toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/-+/g, "-");
    const title = `${m.name} API pricing: what it costs and how it compares`;
    out.push({
      slug,
      type: "model",
      title,
      front: { title, description: `${m.name} by ${prov} costs ${perM(m.price.input)} per 1M input tokens and ${perM(m.price.output)} per 1M output tokens. Real examples and comparisons.`, date, type: "model", cover: `/blog/${slug}-cover.png`, ai: aiAvailable, tags: [prov, "New model"] },
      body,
      image: null,
      explainedId: id,
      problems: [],
    });
  }
  return out;
}

/** The month before `now`, as { key: "2026-12", label: "December 2026", from: "2026-12-01", to: "2026-12-31" }. */
export function previousMonth(now: Date) {
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));
  const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 0));
  const key = slugDate(start).slice(0, 7);
  const label = start.toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
  return { key, label, from: slugDate(start), to: slugDate(end) };
}

/**
 * Monthly "state of AI API prices" report, written on the 1st of each month about the month before.
 * Unlike the weekly report it is written even in a quiet month: it is a snapshot people can cite.
 */
export async function monthlyReport(ctx: Ctx, now: Date, force: boolean): Promise<Generated | null> {
  if (!force && now.getUTCDate() !== 1) return null;
  const { key, label, from, to } = previousMonth(now);
  const models = ctx.pricing.models;
  if (models.length === 0) return null;
  const byId = new Map(models.map((m) => [m.id, m]));
  const changes = ctx.changelog.filter((e) => e.date >= from && e.date <= to).flatMap((e) => e.changes);
  const priced = changes.filter((c) => c.type === "price") as Extract<(typeof changes)[number], { type: "price" }>[];
  const cuts = priced.filter((c) => c.from !== null && c.to !== null && c.to < c.from);
  const ups = priced.filter((c) => c.from !== null && c.to !== null && c.to > c.from);
  const added = changes.filter((c) => c.type === "added").map((c) => byId.get(c.id)).filter((m): m is Model => Boolean(m));
  const removed = changes.filter((c) => c.type === "removed");
  const popular = ctx.featured.map((id) => byId.get(id)).filter((m): m is Model => Boolean(m));
  const providers = [...new Set(models.map((m) => m.provider))];

  // Blended price: a typical chat-style mix of 3 input tokens for every output token.
  const blended = (m: Model) => (3 * m.price.input + m.price.output) / 4;
  const paid = models.filter((m) => m.price.input > 0 || m.price.output > 0);
  const cheapestPaid = [...paid].sort((a, b) => blended(a) - blended(b))[0];
  const priciest = [...paid].sort((a, b) => blended(b) - blended(a))[0];
  const reasoning = [...paid].filter((m) => m.features.reasoning).sort((a, b) => blended(a) - blended(b))[0];
  const bigContext = [...paid].filter((m) => (m.contextWindow ?? 0) >= 1_000_000).sort((a, b) => blended(a) - blended(b))[0];

  const pct = (c: { from: number | null; to: number | null }) => (c.from && c.to !== null ? Math.round(((c.to - c.from) / c.from) * 100) : 0);
  const biggestCut = [...cuts].sort((a, b) => pct(a) - pct(b))[0];

  const headline = [
    cuts.length && `${cuts.length} price cut${cuts.length > 1 ? "s" : ""}`,
    added.length && `${added.length} new model${added.length > 1 ? "s" : ""}`,
    ups.length && `${ups.length} increase${ups.length > 1 ? "s" : ""}`,
  ].filter(Boolean) as string[];
  const title = `AI API prices in ${label}: ${headline.length ? headline.join(", ") : `${models.length} models compared`}`;
  const facts = [
    `Monthly AI API price report for ${label}.`,
    `${models.length} models from ${providers.length} providers tracked.`,
    `${cuts.length} price cuts, ${ups.length} price increases, ${added.length} new models and ${removed.length} retired models this month.`,
    biggestCut ? `Biggest cut: ${byId.get(biggestCut.id)?.name ?? biggestCut.id}, ${pct(biggestCut)}%.` : "",
    cheapestPaid ? `Cheapest paid model: ${cheapestPaid.name}.` : "",
  ].join(" ");
  const intro =
    (await aiIntro(facts)) ??
    `This is our monthly snapshot of AI API pricing for ${label}. We track ${models.length} models from ${providers.length} providers every day; here is what changed this month and what the cheapest options look like right now. All prices are in US dollars per 1 million tokens.`;

  const row = (m: Model) => `| [${m.name}](${href(m)}) | ${ctx.providerName(m.provider)} | ${perM(m.price.input)} | ${perM(m.price.output)} |`;
  const lines: string[] = [intro, "", `## ${label} at a glance`, ""];
  lines.push(
    `- **Models tracked:** ${models.length} from ${providers.length} providers`,
    `- **Price cuts:** ${cuts.length}`,
    `- **Price increases:** ${ups.length}`,
    `- **New models:** ${added.length}`,
    `- **Retired models:** ${removed.length}`,
    "",
  );

  if (priced.length) {
    lines.push("## Price changes this month", "", "| Model | Price | Before | After | Change |", "|---|---|---|---|---|");
    for (const c of [...priced].sort((a, b) => pct(a) - pct(b))) {
      const m = byId.get(c.id);
      lines.push(`| ${m ? `[${m.name}](${href(m)})` : c.id} | ${FIELD[c.field] ?? c.field} | ${perM(c.from ?? undefined)} | ${perM(c.to ?? undefined)} | ${pct(c) > 0 ? "+" : ""}${pct(c)}% |`);
    }
    lines.push("");
  } else {
    lines.push("## Price changes this month", "", `No list prices changed in ${label}.`, "");
  }

  if (added.length) {
    lines.push("## New models", "", "| Model | Provider | Input | Output |", "|---|---|---|---|", ...added.map(row), "");
  }

  lines.push("## Price records right now", "", "| Record | Model | Input | Output |", "|---|---|---|---|");
  const rec = (label: string, m?: Model) => m && lines.push(`| ${label} | [${m.name}](${href(m)}) (${ctx.providerName(m.provider)}) | ${perM(m.price.input)} | ${perM(m.price.output)} |`);
  rec("Cheapest paid model", cheapestPaid);
  rec("Cheapest with reasoning", reasoning);
  rec("Cheapest with a 1M+ token context", bigContext);
  rec("Most expensive model", priciest);
  lines.push("", "Rankings use a typical mix of 3 input tokens for every output token.", "");

  if (popular.length) {
    lines.push("## Popular models", "", "| Model | Provider | Input | Output |", "|---|---|---|---|", ...[...popular].sort((a, b) => blended(a) - blended(b)).map(row), "");
  }

  lines.push("## What everyday jobs cost on the cheapest popular model", "", "| Job | Cheapest popular model | Cost |", "|---|---|---|");
  SCENARIOS.forEach((s, i) => {
    const best = popular.map((m) => ({ m, v: scenarioCost(m, i) })).filter((x): x is { m: Model; v: number } => x.v !== null).sort((a, b) => a.v - b.v)[0];
    if (best) lines.push(`| ${s.title} (${s.who}) | [${best.m.name}](${href(best.m)}) | ${usd(best.v)}${s.oneOff ? " total" : " a month"} |`);
  });

  lines.push("", "## Cheapest model from each provider", "", "| Provider | Cheapest model | Input | Output |", "|---|---|---|---|");
  for (const p of providers.sort((a, b) => ctx.providerName(a).localeCompare(ctx.providerName(b)))) {
    const m = paid.filter((x) => x.provider === p).sort((a, b) => blended(a) - blended(b))[0];
    if (m) lines.push(`| ${ctx.providerName(p)} | [${m.name}](${href(m)}) | ${perM(m.price.input)} | ${perM(m.price.output)} |`);
  }

  lines.push(
    "",
    "## About this report",
    "",
    `Prices come from public price lists, cross-checked between two sources and reviewed before they go live. You are welcome to cite this report; please link to this page. See every change as it happens on the [price changes page](/changes/), or [price your own workload](/).`,
  );

  const slug = `ai-api-prices-${key}`;
  const description = `Monthly AI API price report for ${label}: ${headline.join(", ") || "no list price changes"}, plus the cheapest models right now across ${providers.length} providers.`;
  return {
    slug,
    type: "report",
    title,
    front: { title, description: description.slice(0, 195), date: slugDate(now), type: "report", cover: `/blog/${slug}-cover.png`, ai: aiAvailable, tags: ["Prices", "Monthly report"] },
    body: lines.join("\n"),
    image: null,
    problems: [],
  };
}
