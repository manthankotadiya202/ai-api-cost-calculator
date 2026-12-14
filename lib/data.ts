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

/**
 * Model ids that look like snapshots, betas or near-copies of another model's page.
 * Google files these as "Crawled - currently not indexed" and they dilute the main pages,
 * so they stay reachable for visitors but are kept out of search and the sitemap.
 */
const VARIANT = /(beta|experimental|preview|-\d{4}$|-\d{4}-\d{2}-\d{2}$|-0\d{3}-|-\d{4}-|-healthcare$|-law$)/;

/** Whether a model's page should be indexed by search engines. Popular models always are. */
export function isIndexable(m: Model): boolean {
  if (featuredIds.includes(m.id)) return true;
  if ((overrides.noindex ?? []).includes(m.id)) return false;
  if (m.deprecationDate) return false;
  return !VARIANT.test(m.model);
}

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
