/** Pure helpers for the blog generators. No network or file access, so they are easy to test. */
import { XMLParser } from "fast-xml-parser";
import matter from "gray-matter";

export interface FeedItem {
  title: string;
  url: string;
  published: Date;
  snippet: string;
  publisher: string;
}

export interface DigestItem {
  id: number;
  headline: string;
  summary: string;
  why: string;
}

export interface Digest {
  title: string;
  description: string;
  intro: string;
  items: DigestItem[];
  image_prompt?: string;
}

const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "@_", textNodeName: "#text" });

const text = (v: unknown): string => {
  if (v === null || v === undefined) return "";
  if (typeof v === "string" || typeof v === "number") return String(v);
  if (typeof v === "object" && "#text" in (v as Record<string, unknown>)) return String((v as Record<string, unknown>)["#text"]);
  return "";
};

/** Strip HTML tags and entities from a feed snippet. */
export function cleanSnippet(html: string, max = 500): string {
  const s = html
    .replace(/<!\[CDATA\[|\]\]>/g, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;|&#8217;/g, "'")
    .replace(/&#8220;|&#8221;/g, '"')
    .replace(/&[a-z#0-9]+;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
  return s.length > max ? s.slice(0, max).replace(/\s+\S*$/, "") + "…" : s;
}

/** Parse an RSS 2.0 or Atom feed into items. Unknown shapes return []. */
export function parseFeed(xml: string, publisher: string): FeedItem[] {
  let doc: Record<string, unknown>;
  try {
    doc = parser.parse(xml);
  } catch {
    return [];
  }
  const out: FeedItem[] = [];
  const rss = (doc.rss as Record<string, unknown> | undefined)?.channel as Record<string, unknown> | undefined;
  const atom = doc.feed as Record<string, unknown> | undefined;
  const arr = (v: unknown) => (Array.isArray(v) ? v : v ? [v] : []);

  if (rss) {
    for (const it of arr(rss.item) as Record<string, unknown>[]) {
      const url = text(it.link).trim();
      const date = new Date(text(it.pubDate) || text(it["dc:date"]));
      if (!url || Number.isNaN(date.getTime())) continue;
      out.push({ title: cleanSnippet(text(it.title), 200), url, published: date, snippet: cleanSnippet(text(it.description)), publisher });
    }
  } else if (atom) {
    for (const it of arr(atom.entry) as Record<string, unknown>[]) {
      const links = arr(it.link) as Record<string, unknown>[];
      const link = links.find((l) => !l["@_rel"] || l["@_rel"] === "alternate") ?? links[0];
      const url = String(link?.["@_href"] ?? "").trim();
      const date = new Date(text(it.published) || text(it.updated));
      if (!url || Number.isNaN(date.getTime())) continue;
      out.push({ title: cleanSnippet(text(it.title), 200), url, published: date, snippet: cleanSnippet(text(it.summary) || text(it.content)), publisher });
    }
  }
  return out;
}

const KEYWORDS: [RegExp, number][] = [
  [/\b(price|pricing|cost|cheaper|discount|token|tokens)\b/i, 5],
  [/\b(api|developer|developers|model|models|llm|launch|launches|release|releases|released)\b/i, 3],
  [/\b(openai|anthropic|claude|gpt|gemini|google deepmind|deepmind|mistral|deepseek|xai|grok|llama|meta ai|qwen|kimi|cohere)\b/i, 4],
  [/\b(agent|agents|reasoning|open[- ]source|benchmark|context window)\b/i, 2],
  [/\b(funding|raises|acquires|acquisition|regulation|lawsuit|ban)\b/i, 1],
];

export function relevance(item: FeedItem): number {
  const t = `${item.title} ${item.snippet}`;
  return KEYWORDS.reduce((s, [re, w]) => s + (re.test(t) ? w : 0), 0);
}

/** Pick fresh, relevant, unused stories, with at most `perPublisher` from one outlet. */
export function pickCandidates(items: FeedItem[], used: Set<string>, now: Date, max = 12, perPublisher = 3, hours = 36): FeedItem[] {
  const since = now.getTime() - hours * 3600_000;
  const seenTitles = new Set<string>();
  const byPub = new Map<string, number>();
  return items
    .filter((i) => i.published.getTime() >= since && i.published.getTime() <= now.getTime() + 3600_000 && !used.has(i.url))
    .map((i) => ({ i, score: relevance(i) }))
    .filter((x) => x.score >= 4)
    .sort((a, b) => b.score - a.score || b.i.published.getTime() - a.i.published.getTime())
    .filter(({ i }) => {
      const key = i.title.toLowerCase().replace(/[^a-z0-9 ]/g, "").split(" ").slice(0, 6).join(" ");
      if (seenTitles.has(key)) return false;
      const n = byPub.get(i.publisher) ?? 0;
      if (n >= perPublisher) return false;
      seenTitles.add(key);
      byPub.set(i.publisher, n + 1);
      return true;
    })
    .slice(0, max)
    .map((x) => x.i);
}

/** Pull the first JSON object out of a model reply that may include extra text. */
export function extractJson<T>(reply: unknown): T | null {
  if (reply && typeof reply === "object") return reply as T;
  const s = String(reply ?? "");
  const a = s.indexOf("{");
  const b = s.lastIndexOf("}");
  if (a < 0 || b <= a) return null;
  try {
    return JSON.parse(s.slice(a, b + 1)) as T;
  } catch {
    return null;
  }
}

const words = (s: string) => s.toLowerCase().replace(/[^a-z0-9' ]/g, " ").split(/\s+/).filter(Boolean);

/** True when `a` repeats a run of `n` or more words from `b` word for word. */
export function copiesPhrase(a: string, b: string, n = 10): boolean {
  const wb = words(b);
  if (wb.length < n) return false;
  const grams = new Set<string>();
  for (let i = 0; i + n <= wb.length; i++) grams.add(wb.slice(i, i + n).join(" "));
  const wa = words(a);
  for (let i = 0; i + n <= wa.length; i++) if (grams.has(wa.slice(i, i + n).join(" "))) return true;
  return false;
}

const BANNED = [/as an ai\b/i, /\bi cannot\b/i, /\bi'm sorry\b/i, /lorem ipsum/i, /https?:\/\//i, /[<>]/, /\{\{|\}\}/];

/** Returns a list of problems; an empty list means the digest is safe to publish. */
export function validateDigest(d: Digest | null, candidates: FeedItem[]): string[] {
  if (!d) return ["The model did not return valid JSON."];
  const problems: string[] = [];
  const len = (s: unknown) => String(s ?? "").length;
  if (len(d.title) < 20 || len(d.title) > 95) problems.push(`Title length ${len(d.title)} is outside 20–95.`);
  if (len(d.description) < 70 || len(d.description) > 200) problems.push(`Description length ${len(d.description)} is outside 70–200.`);
  if (words(d.intro ?? "").length < 15 || words(d.intro ?? "").length > 90) problems.push("Intro should be 15–90 words.");
  if (!Array.isArray(d.items) || d.items.length < 3 || d.items.length > 5) problems.push("Need 3–5 stories.");
  const ids = new Set<number>();
  for (const it of d.items ?? []) {
    const c = candidates[it.id];
    if (!c) {
      problems.push(`Story id ${it.id} does not match a source.`);
      continue;
    }
    if (ids.has(it.id)) problems.push(`Story id ${it.id} is used twice.`);
    ids.add(it.id);
    const w = words(it.summary ?? "").length;
    if (w < 20 || w > 110) problems.push(`Summary for story ${it.id} has ${w} words (want 20–110).`);
    if (len(it.headline) < 15 || len(it.headline) > 110) problems.push(`Headline for story ${it.id} has a bad length.`);
    if (words(it.why ?? "").length < 6) problems.push(`"Why it matters" for story ${it.id} is too short.`);
    for (const field of [it.headline, it.summary, it.why]) {
      if (copiesPhrase(field ?? "", `${c.title} ${c.snippet}`)) problems.push(`Story ${it.id} copies a long phrase from the source.`);
    }
  }
  const all = [d.title, d.description, d.intro, ...(d.items ?? []).flatMap((i) => [i.headline, i.summary, i.why])].join(" ");
  for (const re of BANNED) if (re.test(all)) problems.push(`Text matches a banned pattern: ${re}.`);
  return problems;
}

/** Markdown file with YAML front matter. */
export function toMarkdown(front: Record<string, unknown>, body: string): string {
  const clean = Object.fromEntries(Object.entries(front).filter(([, v]) => v !== undefined));
  return matter.stringify(body.trim() + "\n", clean);
}

export function digestBody(d: Digest, candidates: FeedItem[]): string {
  const parts = [d.intro.trim(), ""];
  d.items.forEach((it, i) => {
    const c = candidates[it.id];
    parts.push(`## ${i + 1}. ${it.headline.trim()}`, "", it.summary.trim(), "", `**Why it matters:** ${it.why.trim()}`, "", `Source: [${c.title}](${c.url}), ${c.publisher}`, "");
  });
  return parts.join("\n");
}

export const slugDate = (d: Date) => d.toISOString().slice(0, 10);

export function humanDate(iso: string): string {
  return new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });
}

function clip(s: string, max: number): string {
  if (s.length <= max) return s;
  const cut = s.slice(0, max - 1);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), max / 2)).replace(/[,;:\s]+$/, "")}…`;
}

/**
 * Fixes the problems a small model makes most often, instead of holding the whole post:
 * drops individual stories that fail a check, and rebuilds a title or description of the wrong length
 * from the remaining headlines. Returns null if fewer than 3 good stories are left.
 */
export function repairDigest(d: Digest | null, candidates: FeedItem[], dateLabel: string): Digest | null {
  if (!d || !Array.isArray(d.items)) return null;
  const seen = new Set<number>();
  const items = d.items.filter((it) => {
    if (seen.has(it.id)) return false;
    seen.add(it.id);
    const one: Digest = { ...d, title: "x".repeat(40), description: "x".repeat(120), intro: "word ".repeat(30), items: [it, ...d.items.filter((o) => o !== it).slice(0, 2)] };
    return !validateDigest(one, candidates).some((p) => p.includes(`story ${it.id} `) || p.includes(`story ${it.id}.`) || p.includes(`id ${it.id} `) || p.includes(`Story ${it.id} `));
  }).slice(0, 5);
  if (items.length < 3) return null;
  const heads = items.map((it) => it.headline.trim().replace(/[.!]+$/, ""));
  const len = (s: unknown) => String(s ?? "").length;
  const kept = new Set(items);
  const changed = items.length !== d.items.length || d.items.some((it) => !kept.has(it));
  let title = d.title;
  if (len(title) < 20 || len(title) > 95) title = clip(`AI news, ${dateLabel}: ${heads.slice(0, 2).join("; ")}`, 95);
  let description = d.description;
  if (changed || len(description) < 70 || len(description) > 200) {
    description = clip(`Today's AI news in plain English: ${heads.slice(0, 3).join("; ")}.`, 195);
    if (description.length < 70) description = `${description} What it means for people who build with or pay for AI.`;
  }
  return { ...d, title, description, items };
}

/** "2026-12-11" → "Dec 11" */
export function shortDate(iso: string): string {
  return new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
}
