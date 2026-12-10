import modelsJson from "../data/models.json";
import changelogJson from "../data/changelog.json";
import overridesJson from "../data/overrides.json";
import type { ChangelogEntry, Model, Overrides, PricingData, ProviderInfo } from "./types";

export const pricing = modelsJson as unknown as PricingData;
export const changelog = changelogJson as unknown as ChangelogEntry[];
const overrides = overridesJson as unknown as Overrides;

export const models: Model[] = pricing.models;

/** Ids of well-known models, shown with a "Popular" tag and as a quick filter. */
export const featuredIds: string[] = (overrides.featured ?? []).filter((id) => models.some((m) => m.id === id));

export function providerInfo(slug: string): ProviderInfo {
  return overrides.providers[slug] ?? { name: slug, pricingUrl: "" };
}

export function providers(): { slug: string; info: ProviderInfo; count: number }[] {
  const counts = new Map<string, number>();
  for (const m of models) counts.set(m.provider, (counts.get(m.provider) ?? 0) + 1);
  return [...counts.entries()]
    .map(([slug, count]) => ({ slug, info: providerInfo(slug), count }))
    .sort((a, b) => b.count - a.count);
}

export function findModel(provider: string, model: string): Model | undefined {
  return models.find((m) => m.provider === provider && m.model === model);
}

export function modelHref(m: Pick<Model, "provider" | "model">): string {
  return `/models/${m.provider}/${encodeURIComponent(m.model)}/`;
}

/** Price history for one model, newest first, built from the changelog. */
export function historyFor(id: string) {
  return changelog.flatMap((entry) =>
    entry.changes
      .filter((c) => c.id === id)
      .map((c) => ({ date: entry.date, change: c })),
  );
}
