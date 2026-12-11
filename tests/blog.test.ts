import { describe, expect, it } from "vitest";
import { cleanSnippet, copiesPhrase, digestBody, extractJson, parseFeed, pickCandidates, repairDigest, validateDigest, type Digest, type FeedItem } from "../scripts/blog/lib";
import { coverSvg, wrap } from "../scripts/blog/cover";

const rss = `<?xml version="1.0"?><rss version="2.0"><channel>
<item><title>OpenAI launches cheaper API model</title><link>https://example.com/a</link><pubDate>Wed, 09 Dec 2026 10:00:00 GMT</pubDate><description><![CDATA[<p>The new model costs <b>half</b> as much &amp; is faster.</p>]]></description></item>
<item><title>Local bakery opens</title><link>https://example.com/b</link><pubDate>Wed, 09 Dec 2026 11:00:00 GMT</pubDate><description>Bread.</description></item>
</channel></rss>`;

const atom = `<?xml version="1.0"?><feed xmlns="http://www.w3.org/2005/Atom">
<entry><title>Anthropic releases Claude update for developers</title><link rel="alternate" href="https://example.com/c"/><updated>2026-12-09T09:00:00Z</updated><summary>New API pricing for tokens.</summary></entry>
</feed>`;

describe("feeds", () => {
  it("parses RSS and Atom and cleans HTML", () => {
    const a = parseFeed(rss, "Pub A");
    expect(a).toHaveLength(2);
    expect(a[0].snippet).toBe("The new model costs half as much & is faster.");
    const b = parseFeed(atom, "Pub B");
    expect(b[0].url).toBe("https://example.com/c");
    expect(parseFeed("not xml", "x")).toEqual([]);
  });

  it("keeps fresh, relevant, unused stories", () => {
    const items = [...parseFeed(rss, "A"), ...parseFeed(atom, "B")];
    const now = new Date("2026-12-09T20:00:00Z");
    const picked = pickCandidates(items, new Set(["https://example.com/c"]), now);
    expect(picked.map((p) => p.url)).toEqual(["https://example.com/a"]);
    expect(pickCandidates(items, new Set(), new Date("2026-12-20T00:00:00Z"))).toEqual([]);
  });

  it("strips tags from snippets and trims long ones", () => {
    expect(cleanSnippet("<a href='x'>Hi</a> there")).toBe("Hi there");
    expect(cleanSnippet("word ".repeat(200), 50).endsWith("…")).toBe(true);
  });
});

const cands: FeedItem[] = [0, 1, 2].map((i) => ({
  title: `Story ${i} about a new AI model launch from a lab`,
  url: `https://example.com/${i}`,
  published: new Date(),
  snippet: "The company said the model is faster and cheaper than the previous version and will reach developers next week.",
  publisher: "Pub",
}));

const good: Digest = {
  title: "AI news today: three model launches and a price cut",
  description: "Three AI labs shipped new models this week. Here is what changed, what it costs, and why it matters if you pay for AI APIs.",
  intro: "It was a busy day for AI labs. Three companies shipped new models, and one of them is aimed squarely at people watching their API bill.",
  items: [0, 1, 2].map((id) => ({
    id,
    headline: `Lab ${id} ships a quicker model for app builders`,
    summary: "A research lab released an updated model that it says responds faster and costs less to run. Developers should be able to try it soon, according to the announcement shared with the press.",
    why: "Cheaper and faster models lower the bill for apps that answer many questions a day.",
  })),
};

describe("digest validation", () => {
  it("accepts a well-formed digest", () => {
    expect(validateDigest(good, cands)).toEqual([]);
  });

  it("rejects links, copied phrases, bad ids and missing JSON", () => {
    expect(validateDigest(null, cands)[0]).toMatch(/JSON/);
    const linky = { ...good, intro: good.intro + " See https://evil.example for more details today." };
    expect(validateDigest(linky, cands).join(" ")).toMatch(/banned/);
    const copied = { ...good, items: [{ ...good.items[0], summary: "The company said the model is faster and cheaper than the previous version and will reach developers next week, it added." }, good.items[1], good.items[2]] };
    expect(validateDigest(copied, cands).join(" ")).toMatch(/copies/);
    const badId = { ...good, items: [{ ...good.items[0], id: 9 }, good.items[1], good.items[2]] };
    expect(validateDigest(badId, cands).join(" ")).toMatch(/does not match/);
  });

  it("finds copied runs of words", () => {
    expect(copiesPhrase("one two three four five six seven eight nine ten", "zero one two three four five six seven eight nine ten eleven")).toBe(true);
    expect(copiesPhrase("totally different words here", "one two three four five six seven eight nine ten")).toBe(false);
  });

  it("builds markdown with numbered sections and source links", () => {
    const md = digestBody(good, cands);
    expect(md).toContain("## 1. Lab 0 ships");
    expect(md).toContain("[Story 0 about a new AI model launch from a lab](https://example.com/0), Pub");
  });

  it("reads JSON from a chatty reply", () => {
    expect(extractJson<{ a: number }>('Sure! {"a": 1} hope that helps')).toEqual({ a: 1 });
    expect(extractJson("no json")).toBeNull();
  });
});

describe("cover", () => {
  it("wraps long titles and escapes text", () => {
    expect(wrap("one two three four five six", 9, 2)).toEqual(["one two", "three…"]);
    expect(coverSvg("A & B <test>", "news", "Dec 1")).toContain("A &amp; B &lt;test&gt;");
  });
});

describe("repairDigest", () => {
  const cands: FeedItem[] = [0, 1, 2, 3].map((i) => ({ title: `Source title number ${i}`, url: `https://x.test/${i}`, publisher: "P", snippet: "", published: new Date(0) }));
  const item = (id: number, headline: string) => ({ id, headline, summary: "word ".repeat(30).trim(), why: "This matters for anyone who pays for AI." });
  const base: Digest = { title: "AI Updates", description: "Short", intro: "word ".repeat(30).trim(), image_prompt: "", items: [item(0, "Phones get a new AI helper"), item(1, "Transcription gets more accurate"), item(2, "Chip prices fall again this month"), item(3, "Bad")] };
  it("rebuilds a short title and description and drops a broken story", () => {
    const fixed = repairDigest(base, cands, "Dec 11")!;
    expect(fixed.items.map((i) => i.id)).toEqual([0, 1, 2]);
    expect(fixed.title).toBe("AI news, Dec 11: Phones get a new AI helper; Transcription gets more accurate");
    expect(validateDigest(fixed, cands)).toEqual([]);
  });
  it("gives up with fewer than 3 good stories", () => {
    expect(repairDigest({ ...base, items: [item(0, "Phones get a new AI helper"), item(3, "Bad")] }, cands, "Dec 11")).toBeNull();
  });
});
