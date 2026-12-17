import { describe, expect, it } from "vitest";
import data from "../data/shutdowns.json";
import { daysUntil, findModels, shutdownState, sortShutdowns, type Shutdown } from "../lib/shutdowns";

const list = data.models as Shutdown[];
const names = (text: string) => findModels(text, list).matches.map((m) => m.name);

describe("finding models in pasted text", () => {
  it("matches whole ids only", () => {
    expect(names('model: "gpt-4o-mini"')).toEqual(["GPT-4o mini"]);
    expect(names("gpt-4o.")).toEqual(["GPT-4o"]);
    expect(names("my-gpt-4o-wrapper")).toEqual([]);
  });
  it("reads code, env files, prefixes and mixed case", () => {
    expect(names("MODEL=claude-opus-4-5-20251101\nFALLBACK=openai/GPT-4.1")).toEqual(["Claude Opus 4.5", "GPT-4.1"]);
    expect(names("{model:gpt-4o, x: 1}")).toEqual(["GPT-4o"]);
  });
  it("counts a repeated model once and keeps each platform's own entry", () => {
    expect(names("gpt-4o gpt-4o gpt-4o-2024-08-06")).toEqual(["GPT-4o"]);
    expect(findModels("gemini-3.7-flash", list).matches.map((m) => m.source).sort()).toEqual(["gemini", "google-cloud"]);
  });
  it("reports model names that aren't on the list, and ignores other words", () => {
    const r = findModels("use gpt-6.2-sol and claude-opus-4-5@20251101 with temperature 0.7", list);
    expect(r.matches).toEqual([]);
    expect(r.unlisted).toEqual(["gpt-6.2-sol", "claude-opus-4-5@20251101"]);
    expect(findModels("", list)).toEqual({ matches: [], unlisted: [] });
  });
});

describe("shutdown state", () => {
  it("changes on the shutdown date itself", () => {
    const s = { date: "2027-01-14", effect: "stops" as const };
    expect(shutdownState(s, "2027-01-13")).toBe("upcoming");
    expect(shutdownState(s, "2027-01-14")).toBe("stopped");
    expect(shutdownState({ date: null, effect: "reroutes" }, "2026-12-17")).toBe("rerouted");
    expect(daysUntil("2027-01-14", "2026-12-17")).toBe(28);
  });
  it("lists the soonest first and past ones last, newest first", () => {
    const s = (date: string) => ({ date, effect: "stops" as const });
    expect(sortShutdowns([s("2026-01-01"), s("2027-02-01"), s("2026-06-01"), s("2027-01-01")], "2026-12-17").map((x) => x.date)).toEqual(["2027-01-01", "2027-02-01", "2026-06-01", "2026-01-01"]);
  });
});

// These checks only use the hand-edited file, so the daily price sync can't break them.
describe("shutdown data", () => {
  it("has valid dates, a known source and no duplicate ids within a source", () => {
    const seen = new Set<string>();
    for (const m of list) {
      expect(Object.keys(data.sources), m.name).toContain(m.source);
      expect(m.date === null ? m.effect === "reroutes" : /^\d{4}-\d{2}-\d{2}$/.test(m.date), m.name).toBe(true);
      for (const id of m.ids) {
        expect(id).toBe(id.toLowerCase());
        expect(seen.has(`${m.source} ${id}`), id).toBe(false);
        seen.add(`${m.source} ${id}`);
        expect(m.to).not.toContain(id);
      }
    }
    for (const s of Object.values(data.sources)) expect(s.url).toMatch(/^https:\/\//);
  });
});
