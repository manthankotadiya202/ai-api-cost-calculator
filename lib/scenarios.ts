/**
 * Everyday situations described in plain language, so people who have never
 * counted a token can see what AI actually costs. Sizes are in words; the
 * calculator converts them (1 word ≈ 1.33 tokens).
 */
export interface Scenario {
  id: string;
  emoji: string;
  title: string;
  who: string;
  /** What goes in and what comes out, in plain words. */
  input: string;
  output: string;
  inWords: number;
  outWords: number;
  /** Requests per day. For one-off jobs this is 1 and `oneOff` is true. */
  perDay: number;
  cachedPct: number;
  batch?: boolean;
  oneOff?: boolean;
  tip: string;
}

export const SCENARIOS: Scenario[] = [
  {
    id: "shop-chatbot",
    emoji: "🛍️",
    title: "Chatbot for a small online shop",
    who: "300 customer chats a day",
    input: "The customer's question plus your shop's FAQ and return policy (about 600 words)",
    output: "A friendly answer of about 150 words",
    inWords: 600,
    outWords: 150,
    perDay: 300,
    cachedPct: 60,
    tip: "The FAQ text is the same every time, so prompt caching cuts most of the input cost.",
  },
  {
    id: "pdf-summaries",
    emoji: "📄",
    title: "Summarizing PDF reports",
    who: "20 reports a day, 30 pages each",
    input: "A 30-page report (about 15,000 words)",
    output: "A one-page summary (about 500 words)",
    inWords: 15_000,
    outWords: 500,
    perDay: 20,
    cachedPct: 0,
    tip: "Long inputs dominate here. Models with cheap input prices win.",
  },
  {
    id: "email-sorting",
    emoji: "📬",
    title: "Sorting support emails",
    who: "5,000 emails a day",
    input: "One customer email (about 200 words) and your list of categories",
    output: "Just the category name, a couple of words",
    inWords: 200,
    outWords: 5,
    perDay: 5000,
    cachedPct: 0,
    batch: true,
    tip: "Nobody waits for the answer, so the batch API halves the price.",
  },
  {
    id: "blog-writing",
    emoji: "✍️",
    title: "Writing blog posts",
    who: "One 1,500-word article a day",
    input: "Your brief, outline and style notes (about 400 words)",
    output: "A finished 1,500-word article",
    inWords: 400,
    outWords: 1500,
    perDay: 1,
    cachedPct: 0,
    tip: "Output costs more than input, so long articles add up faster than long briefs.",
  },
  {
    id: "coding-team",
    emoji: "👩‍💻",
    title: "Coding assistant for a team of 5",
    who: "5 developers, 40 requests each a day",
    input: "Code files and project context (about 22,000 words)",
    output: "Suggested code and explanation (about 750 words)",
    inWords: 22_000,
    outWords: 750,
    perDay: 200,
    cachedPct: 70,
    tip: "Coding tools resend the same files again and again, so caching matters a lot.",
  },
  {
    id: "book-translation",
    emoji: "📚",
    title: "Translating a 300-page book",
    who: "One-off job",
    input: "The whole book (about 90,000 words)",
    output: "The translated book (about 90,000 words)",
    inWords: 90_000,
    outWords: 90_000,
    perDay: 1,
    cachedPct: 0,
    batch: true,
    oneOff: true,
    tip: "In practice you'd send it chapter by chapter, but the total cost is about the same.",
  },
];

/** Words -> tokens with the same ratio the calculator uses. */
export const wordsToTokens = (w: number) => Math.round((w * 4) / 3);
