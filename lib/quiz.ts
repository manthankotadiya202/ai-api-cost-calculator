/**
 * "Guess the cost" quiz. Questions and answers are worked out from the live price data at build
 * time, so the quiz stays correct whenever prices change.
 */
import { costFor } from "./cost";
import { modelHref, models } from "./data";
import { market } from "./insights";
import type { Model } from "./types";

export interface QuizQuestion {
  id: string;
  prompt: string;
  options: string[];
  answer: number;
  explain: string;
  link?: { href: string; label: string };
}

const words = (w: number) => Math.round((w * 4) / 3);
const byId = (id: string) => models.find((m) => m.id === id);

export function money(n: number): string {
  if (n >= 100) return `$${Math.round(n).toLocaleString("en-US")}`;
  if (n >= 1) return `$${n.toFixed(2)}`;
  if (n >= 0.01) return `$${n.toFixed(2)}`;
  return `$${n.toPrecision(2)}`;
}

const count = (n: number) =>
  n >= 1e6 ? `${+(n / 1e6).toPrecision(2)} million` : n >= 1e4 ? `${Math.round(n / 1e3).toLocaleString("en-US")},000` : Number(n.toPrecision(2)).toLocaleString("en-US");

/** Correct value plus three wrong ones from a fixed pattern, sorted low to high. */
function numeric(correct: number, fmt: (n: number) => string, pattern: number[]): { options: string[]; answer: number } {
  const values = [correct, ...pattern.map((f) => correct * f)];
  const labels = values.map(fmt);
  if (new Set(labels).size < labels.length) {
    // Rounding collided: spread the wrong answers further apart.
    return numeric(correct, fmt, pattern.map((f) => (f < 1 ? f / 3 : f * 3)));
  }
  const order = values.map((v, i) => ({ v, i })).sort((a, b) => a.v - b.v);
  return { options: order.map((o) => labels[o.i]), answer: order.findIndex((o) => o.i === 0) };
}

const PATTERNS = [
  [0.1, 3, 10],
  [0.1, 0.3, 10],
  [0.3, 3, 30],
  [0.03, 0.3, 3],
  [0.1, 0.3, 3],
];

const job = (m: Model, inTok: number, outTok: number, times: number) =>
  costFor(m, { inputTokens: inTok, outputTokens: outTok, cachedShare: 0, batch: false, requestsPerDay: 1 }).perRequest * times;

const link = (m: Model) => ({ href: modelHref(m), label: `${m.name} prices` });

export function buildQuiz(): QuizQuestion[] {
  const q: QuizQuestion[] = [];
  const sonnet = byId("anthropic/claude-sonnet-5-5");
  const mini = byId("openai/gpt-5.4-mini");
  const haiku = byId("anthropic/claude-haiku-5-5");
  const opus = byId("anthropic/claude-opus-5-5");
  const sol = byId("openai/gpt-6.2-sol");
  const flash = byId("google/gemini-3.8-flash");
  const dsFlash = byId("deepseek/deepseek-flash");

  if (sonnet) {
    const c = job(sonnet, 1_500, 400, 1_000);
    q.push({
      id: "chat-1000",
      prompt: `What do 1,000 chatbot replies cost on ${sonnet.name}? (About 1,100 words in and 300 words out each.)`,
      ...numeric(c, money, PATTERNS[0]),
      explain: `About ${money(c)}: 1.5 million input tokens and 400,000 output tokens. A single reply costs well under a cent, which is why chatbot bills only grow with volume.`,
      link: link(sonnet),
    });
  }

  const four = [sonnet, mini, flash, dsFlash].filter(Boolean) as Model[];
  if (four.length === 4) {
    const costs = four.map((m) => job(m, 1_500, 400, 1));
    const answer = costs.indexOf(Math.min(...costs));
    q.push({
      id: "cheapest-of-four",
      prompt: "Which of these four popular models gives the cheapest chatbot reply?",
      options: four.map((m) => m.name),
      answer,
      explain: `${four[answer].name}. Per reply: ${four.map((m, i) => `${m.name} ${money(costs[i])}`).join(", ")}.`,
      link: { href: "/cheapest/chatbot/", label: "Cheapest models for chatbots" },
    });
  }

  q.push({
    id: "words-per-million",
    prompt: "Roughly how many English words are in 1 million tokens?",
    options: ["75,000", "250,000", "750,000", "4,000,000"],
    answer: 2,
    explain: "About 750,000. A token is roughly three-quarters of an English word, so 1 million tokens is about 10 novels' worth of text.",
    link: { href: "/blog/what-is-a-token/", label: "What is a token?" },
  });

  if (sol && sol.price.input > 0) {
    const r = sol.price.output / sol.price.input;
    const label = (x: number) => `${+x.toFixed(x < 10 ? 1 : 0)}×`;
    q.push({
      id: "output-ratio",
      prompt: `On ${sol.name}, output tokens cost how many times as much as input tokens?`,
      ...numeric(r, label, [0.2, 0.5, 4]),
      explain: `${label(r)}: ${money(sol.price.input)} per million input tokens and ${money(sol.price.output)} per million output tokens. That's why asking for shorter answers saves money.`,
      link: link(sol),
    });
  }

  if (sonnet?.price.cacheRead !== undefined && sonnet.price.input > 0) {
    const off = Math.round((1 - sonnet.price.cacheRead / sonnet.price.input) * 100);
    const pool = [10, 25, 50, 75, 90, 95].filter((x) => Math.abs(x - off) >= 10).slice(-3);
    const opts = [...pool, off].sort((a, b) => a - b);
    q.push({
      id: "cache-discount",
      prompt: `Prompt caching bills repeated text at a discount. How much cheaper is cached input than normal input on ${sonnet.name}?`,
      options: opts.map((x) => `${x}% cheaper`),
      answer: opts.indexOf(off),
      explain: `${off}% cheaper: ${money(sonnet.price.cacheRead)} instead of ${money(sonnet.price.input)} per million tokens. For chatbots and agents that resend the same instructions, it's the biggest saving there is.`,
      link: { href: "/agent-cost/", label: "See caching in the agent calculator" },
    });
  }

  if (mini) {
    const t = words(150_000);
    const c = job(mini, t, t, 1);
    q.push({
      id: "translate-book",
      prompt: `What does it cost to translate a 300-page book (about 150,000 words) with ${mini.name}?`,
      ...numeric(c, money, PATTERNS[1]),
      explain: `About ${money(c)}: roughly 200,000 tokens in and the same out. Even a whole book costs less than a coffee on a small model.`,
      link: link(mini),
    });
  }

  const ctx = [sonnet, mini, sol, dsFlash, flash, opus]
    .filter((m): m is Model => Boolean(m?.contextWindow))
    .filter((m, i, a) => a.findIndex((o) => o.contextWindow === m.contextWindow) === i)
    .slice(0, 4);
  if (ctx.length === 4) {
    const max = Math.max(...ctx.map((m) => m.contextWindow!));
    const answer = ctx.findIndex((m) => m.contextWindow === max);
    q.push({
      id: "largest-context",
      prompt: "Which of these models can read the most text in one prompt?",
      options: ctx.map((m) => m.name),
      answer,
      explain: `${ctx[answer].name}, with ${max.toLocaleString("en-US")} tokens. The others: ${ctx
        .filter((_, i) => i !== answer)
        .map((m) => `${m.name} ${m.contextWindow!.toLocaleString("en-US")}`)
        .join(", ")}.`,
      link: link(ctx[answer]),
    });
  }

  if (haiku) {
    const n = 10 / job(haiku, 1_500, 400, 1);
    q.push({
      id: "ten-dollars",
      prompt: `About how many chatbot replies does $10 buy on ${haiku.name}?`,
      ...numeric(n, count, PATTERNS[2]),
      explain: `About ${count(n)}. Small models are so cheap that the price per reply rounds to a tiny fraction of a cent.`,
      link: link(haiku),
    });
  }

  if (opus) {
    const c = job(opus, words(5_000), words(300), 100);
    q.push({
      id: "summaries",
      prompt: `What does it cost to summarize 100 reports of 5,000 words each with ${opus.name}, one of the priciest models?`,
      ...numeric(c, money, PATTERNS[3]),
      explain: `About ${money(c)}. Big models cost more per token, but for occasional jobs the total is still small.`,
      link: link(opus),
    });
  }

  const pool = market().map((m) => job(m, 1_500, 400, 1)).filter((c) => c > 0);
  if (pool.length > 10) {
    const ratio = Math.max(...pool) / Math.min(...pool);
    const power = Math.max(1, Math.min(5, Math.round(Math.log10(ratio))));
    const opts = [1, 2, 3, 4, 5].map((p) => `About ${(10 ** p).toLocaleString("en-US")}×`);
    const start = Math.max(0, Math.min(1, power - 2));
    const shown = opts.slice(start, start + 4);
    q.push({
      id: "price-gap",
      prompt: `For the same chatbot reply, how many times more does the most expensive model we track cost than the cheapest?`,
      options: shown,
      answer: shown.indexOf(opts[power - 1]),
      explain: `About ${Math.round(ratio).toLocaleString("en-US")}× across the ${pool.length} models we track. Choosing the model is by far the biggest lever on an AI bill.`,
      link: { href: "/cheapest/", label: "Cheapest model for every job" },
    });
  }

  return q.filter((x) => x.answer >= 0 && x.options.length >= 2);
}
