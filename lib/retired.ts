/**
 * Models that have dropped out of the price data (retired by their provider). Their old URLs
 * redirect to the closest current model, so links and search rankings aren't lost to a 404.
 */
import retiredFile from "../data/retired.json";
import { modelHref, models } from "./data";
import { replacementFor } from "./retirement";
import type { Model } from "./types";

export interface RetiredEntry {
  removedOn: string;
  model: Model;
}

/** Retired models that are really gone (a model that came back is served normally). */
export function removedModels(): RetiredEntry[] {
  const live = new Set(models.map((m) => m.id));
  return (retiredFile.models as RetiredEntry[]).filter((e) => !live.has(e.model.id));
}

/** Old path → new path, for Cloudflare's _redirects file. */
export function redirectsFor(entries = removedModels()): { from: string; to: string }[] {
  return entries.map((e) => {
    const target = replacementFor(e.model);
    return { from: modelHref(e.model), to: target ? modelHref(target) : `/providers/${e.model.provider}/` };
  });
}

/** Plain name for a model id, even after it has been removed from the data. */
export function nameFor(id: string): string | undefined {
  return models.find((m) => m.id === id)?.name ?? (retiredFile.models as RetiredEntry[]).find((e) => e.model.id === id)?.model.name;
}
