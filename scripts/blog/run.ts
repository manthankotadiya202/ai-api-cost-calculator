/**
 * Daily blog job. Run by .github/workflows/blog.yml, or locally with `npm run blog`.
 *
 * Writes new posts to content/blog/, images to public/blog/, and a summary to .blog/summary.json.
 * A post whose AI text fails the safety checks is still written, but listed under "held":
 * the workflow then opens a pull request instead of publishing.
 *
 * Env: CF_ACCOUNT_ID, CF_API_TOKEN (Workers AI), BLOG_PAUSED=1 to stop, FORCE_REPORT=1 to force the weekly report,
 * FORCE_MONTHLY=1 to force the monthly report (about the previous month).
 */
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type { ChangelogEntry, Overrides, PricingData } from "../../lib/types";
import { renderCover } from "./cover";
import { humanDate, toMarkdown } from "./lib";
import { newsDigest } from "./news";
import { modelExplainers, monthlyReport, weeklyReport } from "./prices";

export interface Generated {
  slug: string;
  type: "news" | "report" | "model" | "guide";
  title: string;
  front: Record<string, unknown>;
  body: string;
  image: Buffer | null;
  usedUrls?: string[];
  explainedId?: string;
  problems: string[];
}

interface State {
  usedUrls: string[];
  explained: string[];
}

const ROOT = path.resolve(import.meta.dirname, "..", "..");
const POSTS = path.join(ROOT, "content", "blog");
const IMAGES = path.join(ROOT, "public", "blog");
const STATE = path.join(POSTS, ".state.json");
const OUT = path.join(ROOT, ".blog");

async function readJson<T>(file: string, fallback: T): Promise<T> {
  return existsSync(file) ? (JSON.parse(await readFile(file, "utf8")) as T) : fallback;
}

async function updateFx() {
  try {
    const res = await fetch("https://api.frankfurter.dev/v1/latest?base=USD", { signal: AbortSignal.timeout(20_000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const j = (await res.json()) as { date: string; rates: Record<string, number> };
    const file = path.join(ROOT, "data", "fx.json");
    const cur = JSON.parse(await readFile(file, "utf8")) as { rates: Record<string, number>; date: string };
    if (j.date === cur.date) return;
    const rates: Record<string, number> = { USD: 1 };
    for (const k of Object.keys(cur.rates)) if (k !== "USD" && j.rates[k]) rates[k] = j.rates[k];
    // Refuse wild jumps; a bad feed must not break prices on the site.
    const wild = Object.keys(rates).some((k) => cur.rates[k] && Math.abs(rates[k] / cur.rates[k] - 1) > 0.25);
    if (wild) throw new Error("rate moved more than 25%, keeping old rates");
    await writeFile(file, JSON.stringify({ ...cur, date: j.date, rates }, null, 2) + "\n");
    console.log(`Exchange rates updated to ${j.date}.`);
  } catch (err) {
    console.warn(`Exchange rates not updated: ${(err as Error).message}`);
  }
}

async function main() {
  await mkdir(OUT, { recursive: true });
  const summary: { published: { slug: string; title: string }[]; held: { slug: string; title: string; problems: string[] }[] } = { published: [], held: [] };

  await updateFx();

  if (process.env.BLOG_PAUSED === "1") {
    console.log("Blog paused (BLOG_PAUSED=1).");
    await writeFile(path.join(OUT, "summary.json"), JSON.stringify(summary, null, 2));
    return;
  }

  const now = new Date();
  const state = await readJson<State>(STATE, { usedUrls: [], explained: [] });
  const pricing = await readJson<PricingData>(path.join(ROOT, "data", "models.json"), { updatedAt: "", sources: [], models: [] });
  const changelog = await readJson<ChangelogEntry[]>(path.join(ROOT, "data", "changelog.json"), []);
  const overrides = await readJson<Overrides>(path.join(ROOT, "data", "overrides.json"), { providers: {}, hide: [], rename: {}, prices: {} });
  const ctx = { pricing, changelog, providerName: (s: string) => overrides.providers[s]?.name ?? s, featured: overrides.featured ?? [] };

  const posts: Generated[] = [];
  const tasks: [string, () => Promise<Generated | Generated[] | null>][] = [
    ["news digest", () => newsDigest(new Set(state.usedUrls), now)],
    ["weekly report", () => weeklyReport(ctx, now, process.env.FORCE_REPORT === "1")],
    ["monthly report", () => monthlyReport(ctx, now, process.env.FORCE_MONTHLY === "1")],
    ["model explainers", () => modelExplainers(ctx, new Set(state.explained), now)],
  ];
  for (const [name, task] of tasks) {
    try {
      const r = await task();
      if (Array.isArray(r)) posts.push(...r);
      else if (r) posts.push(r);
    } catch (err) {
      // One failing generator must not stop the others.
      console.error(`${name} failed: ${(err as Error).message}`);
    }
  }

  await mkdir(POSTS, { recursive: true });
  await mkdir(IMAGES, { recursive: true });
  for (const p of posts) {
    const file = path.join(POSTS, `${p.slug}.md`);
    if (existsSync(file)) {
      console.log(`Skipped ${p.slug}: already exists.`);
      continue;
    }
    if (!p.body.trim()) {
      summary.held.push({ slug: p.slug, title: p.title, problems: p.problems.length ? p.problems : ["Empty post."] });
      continue;
    }
    await writeFile(path.join(IMAGES, `${p.slug}-cover.png`), renderCover(String(p.front.title), p.type, humanDate(String(p.front.date))));
    if (p.image) await writeFile(path.join(IMAGES, `${p.slug}.jpg`), p.image);
    await writeFile(file, toMarkdown(p.front, p.body));
    state.usedUrls.push(...(p.usedUrls ?? []));
    if (p.explainedId) state.explained.push(p.explainedId);
    if (p.problems.length) summary.held.push({ slug: p.slug, title: p.title, problems: p.problems });
    else summary.published.push({ slug: p.slug, title: p.title });
  }

  state.usedUrls = state.usedUrls.slice(-600);
  await writeFile(STATE, JSON.stringify(state, null, 2) + "\n");
  await writeFile(path.join(OUT, "summary.json"), JSON.stringify(summary, null, 2));
  const pr = [
    "The daily blog job wrote posts that failed an automatic check, so they were not published.",
    "",
    ...summary.held.flatMap((h) => [`### ${h.title}`, ...h.problems.map((x) => `- ${x}`), ""]),
    "Fix the post in `content/blog/` (or delete it) and merge to publish.",
  ].join("\n");
  await writeFile(path.join(OUT, "pr.md"), pr);
  console.log(`Blog: ${summary.published.length} published, ${summary.held.length} held.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
