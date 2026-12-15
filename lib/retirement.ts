/**
 * Model retirement (deprecation) helpers. Providers publish a date after which a model stops
 * working. Retired models keep their page (with a clear notice and a replacement), but leave the
 * calculator, tools, rankings and sitemap.
 */
import { featuredIds, isIndexable, models } from "./data";
import type { Model } from "./types";

export const todayUtc = () => new Date().toISOString().slice(0, 10);

export function retirement(m: Model, on = todayUtc()) {
  if (!m.deprecationDate) return null;
  const days = Math.ceil((Date.parse(`${m.deprecationDate}T00:00:00Z`) - Date.parse(`${on}T00:00:00Z`)) / 86_400_000);
  return { date: m.deprecationDate, retired: m.deprecationDate <= on, days };
}

export const isRetired = (m: Model, on = todayUtc()) => Boolean(m.deprecationDate && m.deprecationDate <= on);

/** Models still in service: what the calculator and price tables offer. */
export const activeModels = (on = todayUtc()) => models.filter((m) => !isRetired(m, on));

const blend = (m: Model) => (3 * m.price.input + m.price.output) / 4;

/**
 * A suggested replacement: a current model from the same provider with at least the same key
 * features, closest in price. Popular models win ties, since they're the usual upgrade path.
 */
export function replacementFor(m: Model): Model | undefined {
  const target = blend(m);
  return models
    .filter(
      (o) =>
        o.id !== m.id &&
        o.provider === m.provider &&
        isIndexable(o) &&
        (o.price.input > 0 || o.price.output > 0) &&
        (!m.features.vision || o.features.vision) &&
        (!m.features.functionCalling || o.features.functionCalling) &&
        (!m.features.reasoning || o.features.reasoning),
    )
    .map((o) => ({ o, gap: Math.abs(Math.log(Math.max(blend(o), 1e-6) / Math.max(target, 1e-6))) - (featuredIds.includes(o.id) ? 0.25 : 0) }))
    .sort((a, b) => a.gap - b.gap)[0]?.o;
}
