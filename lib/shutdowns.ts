/**
 * Which models named in a piece of text are shutting down, have shut down, or are quietly
 * answered by another model. Dates come from data/shutdowns.json, checked by hand.
 */
export interface Shutdown {
  name: string;
  ids: string[];
  source: string;
  /** Null when the provider already reroutes the name but gives no date. */
  date: string | null;
  effect: "stops" | "reroutes";
  /** The provider's own suggested replacements, best first. */
  to: string[];
  note?: string;
}

export type ShutdownState = "upcoming" | "stopped" | "rerouted";

const DAY = 86_400_000;

/** Whole days from one YYYY-MM-DD date to another. */
export const daysUntil = (date: string, on: string) => Math.round((Date.parse(`${date}T00:00:00Z`) - Date.parse(`${on}T00:00:00Z`)) / DAY);

export function shutdownState(s: Pick<Shutdown, "date" | "effect">, on: string): ShutdownState {
  if (s.date && s.date > on) return "upcoming";
  return s.effect === "reroutes" ? "rerouted" : "stopped";
}

/** Soonest first for what's coming, then the most recent of what has already happened. */
export function sortShutdowns<T extends Pick<Shutdown, "date" | "effect">>(list: T[], on: string): T[] {
  const past = (s: T) => shutdownState(s, on) !== "upcoming";
  return list.slice().sort((a, b) => {
    if (past(a) !== past(b)) return past(a) ? 1 : -1;
    const [x, y] = [a.date ?? "", b.date ?? ""];
    return past(a) ? y.localeCompare(x) : x.localeCompare(y);
  });
}

/** Names that look like a model id from a provider we track, so we can say "not on our list". */
const MODEL_LIKE = /^(gpt-\d|o\d($|-)|claude-|gemini-|grok-\d|deepseek-|mistral-|ministral-|codestral-|devstral-|magistral-|command-|kimi-|glm-\d|minimax-m\d)/;

/**
 * Finds exact model ids in pasted code, settings or a plain list. Only whole names match, so
 * "gpt-4o-mini" is never mistaken for "gpt-4o". A "provider/" prefix is ignored.
 */
export function findModels(text: string, list: Shutdown[]): { matches: Shutdown[]; unlisted: string[] } {
  const byId = new Map<string, Shutdown[]>();
  for (const s of list) for (const id of s.ids) byId.set(id, [...(byId.get(id) ?? []), s]);
  const matches = new Set<Shutdown>();
  const unlisted = new Set<string>();
  for (const raw of text.toLowerCase().match(/[a-z0-9][a-z0-9._@:-]*/g) ?? []) {
    const word = raw.replace(/[._@:-]+$/, "");
    // "model:gpt-4o" and "openai:gpt-4o" name the model after the colon.
    const names = [word, word.slice(word.lastIndexOf(":") + 1)];
    const hit = names.find((n) => byId.has(n));
    if (hit) byId.get(hit)!.forEach((s) => matches.add(s));
    else {
      const like = names.find((n) => MODEL_LIKE.test(n));
      if (like) unlisted.add(like);
    }
  }
  return { matches: [...matches], unlisted: [...unlisted] };
}
