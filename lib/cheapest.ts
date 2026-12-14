/**
 * "Cheapest model for X" rankings. Each task is a typical job with a size and the features it
 * needs; models that can't do it are left out, the rest ranked by what the job costs.
 * Rebuilt on every deploy from the price data.
 */
import { costFor } from "./cost";
import { isIndexable, models } from "./data";
import type { Model } from "./types";

export interface Task {
  slug: string;
  title: string;
  /** Short noun phrase for headings: "coding". */
  short: string;
  intro: string;
  inputTokens: number;
  outputTokens: number;
  cachedShare: number;
  batch: boolean;
  perDay: number;
  /** Plain words for the job size. */
  size: string;
  needs: (m: Model) => boolean;
  needsText: string;
}

const ctx = (m: Model) => m.contextWindow ?? 0;

export const TASKS: Task[] = [
  {
    slug: "chatbot",
    title: "Cheapest AI model for a chatbot",
    short: "chatbots",
    intro: "A customer-facing chatbot answering short questions from a FAQ it is given each time.",
    inputTokens: 1000,
    outputTokens: 200,
    cachedShare: 0.7,
    batch: false,
    perDay: 300,
    size: "1,000 tokens in (70% cached FAQ) and 200 out per message, 300 messages a day",
    needs: () => true,
    needsText: "any text model",
  },
  {
    slug: "coding",
    title: "Cheapest AI model for coding",
    short: "coding",
    intro: "A coding assistant reading files and writing changes, with tool calls.",
    inputTokens: 8000,
    outputTokens: 1000,
    cachedShare: 0.5,
    batch: false,
    perDay: 200,
    size: "8,000 tokens in (half cached) and 1,000 out per request, 200 requests a day",
    needs: (m) => m.features.functionCalling && m.features.reasoning,
    needsText: "tool calling and reasoning",
  },
  {
    slug: "summarizing",
    title: "Cheapest AI model for summarizing documents",
    short: "summarizing",
    intro: "Turning long reports and PDFs into short summaries, in batches that can wait.",
    inputTokens: 16000,
    outputTokens: 600,
    cachedShare: 0,
    batch: true,
    perDay: 100,
    size: "16,000 tokens in and 600 out per document, 100 documents a day, batch prices where offered",
    needs: (m) => ctx(m) >= 32000,
    needsText: "a context window of at least 32,000 tokens",
  },
  {
    slug: "long-documents",
    title: "Cheapest AI model for very long documents",
    short: "long documents",
    intro: "Reading whole contracts, books or codebases in one go.",
    inputTokens: 200000,
    outputTokens: 2000,
    cachedShare: 0,
    batch: false,
    perDay: 10,
    size: "200,000 tokens in and 2,000 out per request, 10 a day",
    needs: (m) => ctx(m) >= 400000,
    needsText: "a context window of at least 400,000 tokens",
  },
  {
    slug: "translation",
    title: "Cheapest AI model for translation",
    short: "translation",
    intro: "Translating text where output is about as long as input.",
    inputTokens: 1500,
    outputTokens: 1500,
    cachedShare: 0,
    batch: true,
    perDay: 500,
    size: "1,500 tokens in and 1,500 out per page, 500 pages a day, batch prices where offered",
    needs: () => true,
    needsText: "any text model",
  },
  {
    slug: "image-input",
    title: "Cheapest AI model that can read images",
    short: "reading images",
    intro: "Describing photos, reading screenshots or extracting data from scanned pages.",
    inputTokens: 1500,
    outputTokens: 300,
    cachedShare: 0,
    batch: false,
    perDay: 500,
    size: "about 1,500 input tokens (one image plus a question) and 300 out, 500 images a day",
    needs: (m) => m.features.vision,
    needsText: "image input",
  },
  {
    slug: "reasoning",
    title: "Cheapest AI reasoning model",
    short: "reasoning",
    intro: "Hard problems where the model thinks step by step: math, planning, analysis.",
    inputTokens: 2000,
    outputTokens: 4000,
    cachedShare: 0,
    batch: false,
    perDay: 100,
    size: "2,000 tokens in and 4,000 out (including thinking) per problem, 100 a day",
    needs: (m) => m.features.reasoning,
    needsText: "reasoning (thinking) support",
  },
];

export function findTask(slug: string): Task | undefined {
  return TASKS.find((t) => t.slug === slug);
}

export function ranking(task: Task, limit = 15) {
  return models
    .filter((m) => isIndexable(m) && (m.price.input > 0 || m.price.output > 0) && task.needs(m))
    .map((m) => {
      const c = costFor(m, {
        inputTokens: task.inputTokens,
        outputTokens: task.outputTokens,
        cachedShare: task.cachedShare,
        batch: task.batch,
        requestsPerDay: task.perDay,
      });
      return { m, perRequest: c.perRequest, perMonth: c.perMonth };
    })
    .sort((a, b) => a.perMonth - b.perMonth)
    .slice(0, limit);
}
