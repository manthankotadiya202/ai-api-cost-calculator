/** Daily AI news digest: public RSS feeds -> AI-written summary in our own words -> post + image. */
import { aiAvailable, chat, image } from "./ai";
import { digestBody, extractJson, humanDate, parseFeed, pickCandidates, repairDigest, shortDate, slugDate, validateDigest, type Digest, type FeedItem } from "./lib";
import type { Generated } from "./run";

/** Public feeds. Only headlines, links and short snippets are used; we never copy articles. */
export const FEEDS: { url: string; publisher: string }[] = [
  { url: "https://techcrunch.com/category/artificial-intelligence/feed/", publisher: "TechCrunch" },
  { url: "https://www.theverge.com/rss/ai-artificial-intelligence/index.xml", publisher: "The Verge" },
  { url: "https://venturebeat.com/category/ai/feed/", publisher: "VentureBeat" },
  { url: "https://www.artificialintelligence-news.com/feed/", publisher: "AI News" },
  { url: "https://openai.com/news/rss.xml", publisher: "OpenAI" },
  { url: "https://blog.google/technology/ai/rss/", publisher: "Google" },
  { url: "https://huggingface.co/blog/feed.xml", publisher: "Hugging Face" },
  { url: "https://hnrss.org/newest?q=LLM+OR+OpenAI+OR+Anthropic+OR+Gemini&points=80", publisher: "Hacker News" },
];

async function fetchFeed(url: string, publisher: string): Promise<FeedItem[]> {
  try {
    const res = await fetch(url, { headers: { "User-Agent": "AICostPerTokenBot/1.0 (+https://aicostpertoken.com/about/)" }, signal: AbortSignal.timeout(20_000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return parseFeed(await res.text(), publisher);
  } catch (err) {
    console.warn(`Feed skipped (${publisher}): ${(err as Error).message}`);
    return [];
  }
}

const SYSTEM = `You are the editor of AI Cost Per Token, a site that helps people understand what AI costs.
Write a short daily AI news digest for a general audience: business owners, students and developers.
Rules:
- Use ONLY facts stated in the headlines and snippets you are given. Do not add numbers, dates, names, quotes or claims that are not there. If a snippet is thin, keep that summary short and general.
- Write every sentence in your own words. Never copy a phrase of more than six words from a snippet.
- Plain English, short sentences, no hype, no jargon without a quick explanation.
- No links, no markdown, no HTML, no emojis.
- Pick the 3 to 5 stories that matter most to people who build with or pay for AI. Skip duplicates.
Reply with JSON only, in exactly this shape:
{"title": "headline for today's digest, 40-80 characters, no date",
 "description": "one-sentence summary for search results, 110-160 characters",
 "intro": "2-3 sentences that set up today's news",
 "items": [{"id": <number of the story you used>, "headline": "your own headline, under 90 characters", "summary": "2-3 sentences, 35-80 words", "why": "one sentence on why it matters for people using or paying for AI"}],
 "image_prompt": "a prompt for an abstract, colorful editorial illustration of today's main theme. No text, no letters, no logos, no real people, no brand names."}`;

export async function newsDigest(used: Set<string>, now: Date): Promise<Generated | null> {
  if (!aiAvailable) {
    console.log("News digest skipped: CF_ACCOUNT_ID / CF_API_TOKEN are not set.");
    return null;
  }
  const items = (await Promise.all(FEEDS.map((f) => fetchFeed(f.url, f.publisher)))).flat();
  const candidates = pickCandidates(items, used, now);
  console.log(`News: ${items.length} feed items, ${candidates.length} candidates.`);
  if (candidates.length < 3) {
    console.log("News digest skipped: fewer than 3 fresh, relevant stories.");
    return null;
  }

  const list = candidates.map((c, i) => `[${i}] ${c.publisher}: ${c.title}\n${c.snippet}`).join("\n\n");
  let digest: Digest | null = null;
  let problems: string[] = [];
  // One retry with the problems listed, since small models sometimes miss a length rule.
  for (let attempt = 0; attempt < 2; attempt++) {
    const extra = attempt ? `\n\nYour previous answer had these problems, fix them:\n- ${problems.join("\n- ")}` : "";
    const reply = await chat(SYSTEM, `Today's stories:\n\n${list}${extra}`);
    digest = extractJson<Digest>(reply);
    problems = validateDigest(digest, candidates);
    if (problems.length === 0) break;
  }
  if (problems.length) {
    const fixed = repairDigest(digest, candidates, shortDate(slugDate(now)));
    const left = fixed ? validateDigest(fixed, candidates) : ["Fewer than 3 stories passed the checks."];
    if (left.length === 0) {
      console.log(`News digest repaired: ${problems.join(" ")}`);
      digest = fixed;
    }
    problems = left;
  }

  const date = slugDate(now);
  const slug = `ai-news-${date}`;
  const d = digest;
  const front = {
    title: d?.title ?? `AI news for ${humanDate(date)}`,
    description: d?.description ?? "Today's AI news.",
    date,
    type: "news",
    cover: `/blog/${slug}-cover.png`,
    image: undefined as string | undefined,
    imageAlt: "Abstract illustration of today's AI news",
    ai: true,
    tags: ["AI news"],
    sources: d ? d.items.map((it) => ({ title: candidates[it.id]?.title, url: candidates[it.id]?.url, publisher: candidates[it.id]?.publisher })).filter((s) => s.url) : [],
  };

  let img: Buffer | null = null;
  if (d && problems.length === 0) {
    const prompt = (d.image_prompt || "abstract colorful illustration of artificial intelligence and digital tokens").slice(0, 400);
    img = await image(`${prompt}. Flat editorial illustration, navy blue and gold palette, no text, no letters, no logos, no people.`);
    if (img) front.image = `/blog/${slug}.jpg`;
  }

  return {
    slug,
    type: "news",
    title: front.title,
    front,
    body: d ? digestBody(d, candidates) : "",
    image: img,
    usedUrls: d ? d.items.map((it) => candidates[it.id]?.url).filter(Boolean) : [],
    problems,
  };
}
