import { describe, expect, it } from "vitest";
import { isIndexable, models } from "../lib/data";
import { activeModels, isRetired, replacementFor, retirement } from "../lib/retirement";

describe("model retirement", () => {
  const retiring = models.filter((m) => m.deprecationDate);

  it("knows retired from upcoming by date", () => {
    for (const m of retiring) {
      expect(retirement(m, "2000-01-01")?.retired).toBe(false);
      expect(retirement(m, "2100-01-01")?.retired).toBe(true);
    }
    const live = models.find((m) => !m.deprecationDate)!;
    expect(retirement(live)).toBeNull();
  });

  it("drops retired models from the active list", () => {
    const later = "2100-01-01";
    expect(activeModels(later).some((m) => m.deprecationDate)).toBe(false);
    expect(activeModels(later).length).toBe(models.length - retiring.length);
    for (const m of retiring) expect(isRetired(m, later)).toBe(true);
  });

  it("suggests a current replacement from the same provider with the same key features", () => {
    for (const m of retiring) {
      const r = replacementFor(m);
      if (!r) continue;
      expect(r.provider).toBe(m.provider);
      expect(isIndexable(r)).toBe(true);
      if (m.features.vision) expect(r.features.vision).toBe(true);
      if (m.features.functionCalling) expect(r.features.functionCalling).toBe(true);
    }
  });
});

describe("removed models", () => {
  it("redirects each removed model's page to a current page, never to itself", async () => {
    const { redirectsFor } = await import("../lib/retired");
    const fake = { removedOn: "2026-12-16", model: { ...models.find((m) => m.provider === "google")!, id: "google/old-model", model: "old-model", name: "Old Model" } };
    const [r] = redirectsFor([fake]);
    expect(r.from).toBe("/models/google/old-model/");
    expect(r.to).not.toBe(r.from);
    expect(r.to.startsWith("/models/google/") || r.to === "/providers/google/").toBe(true);
  });
});
