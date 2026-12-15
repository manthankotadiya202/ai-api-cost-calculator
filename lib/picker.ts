/** Logic behind the "Which AI model should I use?" wizard. Pure functions, shared by page and tests. */
import { costFor } from "./cost";
import { asModel, type ToolModel } from "./tool-models";

export interface PickerTask {
  slug: string;
  emoji: string;
  /** Button label, e.g. "Coding". */
  label: string;
  title: string;
  short: string;
  size: string;
  inputTokens: number;
  outputTokens: number;
  cachedShare: number;
  batch: boolean;
  /** Ids of models that meet the job's basic needs (e.g. tool calling for coding). */
  ids: string[];
}

export const VOLUMES = [
  { value: 10, label: "Just trying it out", hint: "about 10 requests a day" },
  { value: 100, label: "A small app or team", hint: "about 100 requests a day" },
  { value: 1_000, label: "A busy app", hint: "about 1,000 requests a day" },
  { value: 10_000, label: "High volume", hint: "about 10,000 requests a day" },
] as const;

export const NEEDS = [
  { id: "vision", label: "Read images", hint: "screenshots, photos, scanned pages" },
  { id: "long", label: "Very long documents", hint: "over 200,000 tokens (about 300 pages) at once" },
  { id: "tools", label: "Call tools or APIs", hint: "function calling, for agents" },
  { id: "batch", label: "Cheaper overnight jobs", hint: "batch pricing for work that can wait" },
] as const;
export type Need = (typeof NEEDS)[number]["id"];

/** "any", "popular", or a provider slug. */
export type Who = string;

export interface Answers {
  task: string;
  volume: number;
  needs: Need[];
  who: Who;
}

const meets = (m: ToolModel, need: Need) =>
  need === "vision"
    ? m.features.vision
    : need === "long"
      ? (m.contextWindow ?? 0) >= 200_000
      : need === "tools"
        ? m.features.functionCalling
        : m.price.batchInput !== undefined && m.price.batchOutput !== undefined;

export interface Pick {
  m: ToolModel;
  perRequest: number;
  perMonth: number;
}

export function pickModels(models: ToolModel[], tasks: PickerTask[], a: Answers) {
  const task = tasks.find((t) => t.slug === a.task) ?? tasks[0];
  const allowed = new Set(task.ids);
  const workload = {
    inputTokens: task.inputTokens,
    outputTokens: task.outputTokens,
    cachedShare: task.cachedShare,
    batch: task.batch || a.needs.includes("batch"),
    requestsPerDay: a.volume,
  };
  const price = (m: ToolModel): Pick => {
    const c = costFor(asModel(m), workload);
    return { m, perRequest: c.perRequest, perMonth: c.perMonth };
  };
  const eligible = models.filter((m) => allowed.has(m.id) && a.needs.every((n) => meets(m, n)));
  const scoped = eligible.filter((m) => (a.who === "any" ? true : a.who === "popular" ? m.popular : m.provider === a.who));
  const ranked = scoped.map(price).sort((x, y) => x.perMonth - y.perMonth || x.m.name.localeCompare(y.m.name));
  const top = ranked.slice(0, 3);
  // The cheapest well-known model, shown for comparison when it isn't already in the top 3.
  const popular = eligible
    .filter((m) => m.popular)
    .map(price)
    .sort((x, y) => x.perMonth - y.perMonth)[0];
  return {
    task,
    top,
    popular: popular && !top.some((t) => t.m.id === popular.m.id) ? popular : undefined,
    considered: scoped.length,
  };
}

/** Encode and decode answers as a short, shareable query string. */
export function answersToQuery(a: Answers): string {
  const p = new URLSearchParams({ t: a.task, v: String(a.volume), w: a.who });
  if (a.needs.length) p.set("n", a.needs.join(","));
  return p.toString();
}

export function queryToAnswers(q: string, tasks: PickerTask[]): Answers | null {
  const p = new URLSearchParams(q);
  const task = p.get("t");
  const volume = Number(p.get("v"));
  if (!task || !tasks.some((t) => t.slug === task) || !VOLUMES.some((v) => v.value === volume)) return null;
  const valid = new Set<string>(NEEDS.map((n) => n.id));
  const needs = (p.get("n") ?? "").split(",").filter((n): n is Need => valid.has(n));
  return { task, volume, needs, who: p.get("w") || "any" };
}
