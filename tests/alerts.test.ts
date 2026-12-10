import { describe, expect, it } from "vitest";
import { alertEmail, changesSince, cleanProviders, forSubscriber, normalizeEmail } from "../worker/alerts";
import type { ChangelogEntry, Model } from "../lib/types";

const model = (id: string, input: number, output: number): Model => {
  const [provider, name] = id.split("/");
  return { id, provider, model: name, name: name.toUpperCase(), price: { input, output }, features: { vision: false, functionCalling: false, reasoning: false, promptCaching: false, webSearch: false }, sourceKey: id };
};

const log: ChangelogEntry[] = [
  { date: "2026-12-01", changes: [{ id: "openai/old", type: "removed" }] },
  { date: "2026-12-12", changes: [{ id: "openai/a", type: "price", field: "input", from: 2, to: 1 }] },
  { date: "2026-12-11", changes: [{ id: "anthropic/b", type: "added" }] },
];

describe("normalizeEmail", () => {
  it("accepts and lowercases real addresses", () => expect(normalizeEmail("  Me@Example.COM ")).toBe("me@example.com"));
  it("rejects junk", () => {
    for (const bad of ["", "me", "me@", "@x.com", "a b@x.com", "<a>@x.com", 42, null]) expect(normalizeEmail(bad)).toBeNull();
  });
});

describe("cleanProviders", () => {
  it("keeps only known providers, sorted, once", () => {
    expect(cleanProviders(["openai", "evil", "anthropic", "openai", 3], new Set(["openai", "anthropic"]))).toEqual(["anthropic", "openai"]);
    expect(cleanProviders("openai", new Set(["openai"]))).toEqual([]);
  });
});

describe("changesSince / forSubscriber", () => {
  const ch = changesSince(log, "2026-12-01");
  it("returns newer changes oldest first", () => expect(ch.map((c) => c.date)).toEqual(["2026-12-11", "2026-12-12"]));
  it("filters by provider, empty means all", () => {
    expect(forSubscriber(ch, [])).toHaveLength(2);
    expect(forSubscriber(ch, ["openai"]).map((c) => c.change.id)).toEqual(["openai/a"]);
    expect(forSubscriber(ch, ["mistral"])).toHaveLength(0);
  });
});

describe("alertEmail", () => {
  const byId = new Map([model("openai/a", 1, 4), model("anthropic/b", 3, 15)].map((m) => [m.id, m]));
  const mail = alertEmail({ changes: changesSince(log, "2026-12-01"), byId, providerName: (s) => s, unsubscribeUrl: "https://aicostpertoken.com/api/alerts/unsubscribe?t=abc", postalAddress: "PO Box 1, Toronto ON" });
  it("summarizes in the subject", () => expect(mail.subject).toBe("AI API prices changed: 1 price cut, 1 new model"));
  it("describes each change", () => {
    expect(mail.text).toContain("Price cut: A (openai), Input $2.00 → $1.00 per 1M tokens (-50%)");
    expect(mail.text).toContain("New model: B (anthropic): $3.00 input, $15.00 output per 1M tokens");
  });
  it("always has unsubscribe and address", () => {
    for (const body of [mail.text, mail.html]) {
      expect(body).toContain("unsubscribe?t=abc");
      expect(body).toContain("PO Box 1, Toronto ON");
    }
  });
  it("escapes HTML", () => {
    const evil = new Map([["openai/x", { ...model("openai/x", 1, 1), name: "<script>" }]]);
    const m = alertEmail({ changes: [{ date: "d", change: { id: "openai/x", type: "added" } }], byId: evil, providerName: (s) => s, unsubscribeUrl: "u", postalAddress: "" });
    expect(m.html).not.toContain("<script>");
  });
});
