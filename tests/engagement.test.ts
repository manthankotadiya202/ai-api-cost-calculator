import { describe, expect, it } from "vitest";
import { TASKS } from "../lib/cheapest";
import { answersToQuery, pickModels, queryToAnswers, type PickerTask } from "../lib/picker";
import { buildQuiz } from "../lib/quiz";
import { toolModels } from "../lib/tool-models";
import { aggregate, billFor, detectColumns, matchModel, parseCsv, SAMPLE_CSV } from "../lib/usage-import";
import { models } from "../lib/data";

const tm = toolModels();
const tasks: PickerTask[] = TASKS.map((t) => ({
  slug: t.slug,
  emoji: "",
  label: t.short,
  title: t.title,
  short: t.short,
  size: t.size,
  inputTokens: t.inputTokens,
  outputTokens: t.outputTokens,
  cachedShare: t.cachedShare,
  batch: t.batch,
  ids: models.filter((m) => t.needs(m)).map((m) => m.id),
}));

describe("model picker", () => {
  it("ranks cheapest first and respects needs and provider", () => {
    const r = pickModels(tm, tasks, { task: "coding", volume: 1000, needs: ["vision"], who: "any" });
    expect(r.top.length).toBeGreaterThan(0);
    for (let i = 1; i < r.top.length; i++) expect(r.top[i].perMonth).toBeGreaterThanOrEqual(r.top[i - 1].perMonth);
    for (const p of r.top) expect(p.m.features.vision).toBe(true);
    const a = pickModels(tm, tasks, { task: "chatbot", volume: 100, needs: [], who: "anthropic" });
    for (const p of a.top) expect(p.m.provider).toBe("anthropic");
  });

  it("round-trips answers through the share link", () => {
    const ans = { task: "summarizing", volume: 100, needs: ["long" as const, "batch" as const], who: "popular" };
    expect(queryToAnswers(answersToQuery(ans), tasks)).toEqual(ans);
    expect(queryToAnswers("t=nope&v=100", tasks)).toBeNull();
  });
});

describe("usage import", () => {
  it("parses quoted CSV", () => {
    expect(parseCsv('a,b\n"x, y","say ""hi"""\r\n')).toEqual([
      ["a", "b"],
      ["x, y", 'say "hi"'],
    ]);
  });

  it("reads OpenAI-style totals, subtracting cached from input", () => {
    const [head, ...rows] = parseCsv(SAMPLE_CSV);
    const u = aggregate(rows, detectColumns(head));
    const sol = u.find((x) => x.raw.startsWith("gpt-6.2-sol"))!;
    expect(sol.cached).toBe(100_100_000);
    expect(sol.fresh).toBe(182_400_000 + 9_800_000 - 100_100_000);
    expect(matchModel(sol.raw, tm)?.id).toBe("openai/gpt-6.2-sol");
    expect(matchModel("gpt-5.4-mini", tm)?.id).toBe("openai/gpt-5.4-mini");
  });

  it("reads Anthropic-style split columns", () => {
    const csv = "Model,Uncached input tokens,Cache read input tokens,Cache creation 5m input tokens,Cache creation 1h input tokens,Output tokens\nclaude-sonnet-5-5,1000,2000,300,200,500\n";
    const [head, ...rows] = parseCsv(csv);
    const [u] = aggregate(rows, detectColumns(head));
    expect(u).toMatchObject({ fresh: 1000, cached: 2000, cacheWrite: 500, output: 500 });
    expect(matchModel(u.raw, tm)?.id).toBe("anthropic/claude-sonnet-5-5");
    expect(billFor({ price: { input: 2, output: 10 } }, u)).toBeCloseTo((3500 * 2 + 500 * 10) / 1e6);
  });
});

describe("quiz", () => {
  it("builds valid questions with one correct answer each", () => {
    const q = buildQuiz();
    expect(q.length).toBeGreaterThanOrEqual(8);
    for (const x of q) {
      expect(x.answer).toBeGreaterThanOrEqual(0);
      expect(x.answer).toBeLessThan(x.options.length);
      expect(new Set(x.options).size).toBe(x.options.length);
    }
  });
});
