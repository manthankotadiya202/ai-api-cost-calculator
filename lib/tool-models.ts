/**
 * The slim, client-safe model list that the interactive tools receive as props.
 * Built on the server from the full data; only indexable models with a price are included.
 */
import { featuredIds, isIndexable, modelHref, models, providerInfo } from "./data";
import { providerColor } from "./providers";
import type { Model } from "./types";

export interface ToolModel {
  id: string;
  /** The provider's own model id, e.g. "gpt-6.2-sol". */
  model: string;
  provider: string;
  name: string;
  providerName: string;
  color: string;
  href: string;
  popular: boolean;
  contextWindow?: number;
  features: Model["features"];
  price: Model["price"];
  longContext?: Model["longContext"];
}

export function toolModels(): ToolModel[] {
  return models
    .filter((m) => isIndexable(m) && (m.price.input > 0 || m.price.output > 0))
    .map((m) => ({
      id: m.id,
      model: m.model,
      provider: m.provider,
      name: m.name,
      providerName: providerInfo(m.provider).name,
      color: providerColor(m.provider),
      href: modelHref(m),
      popular: featuredIds.includes(m.id),
      contextWindow: m.contextWindow,
      features: m.features,
      price: m.price,
      longContext: m.longContext,
    }));
}

/** costFor() only reads price and longContext, so a ToolModel can stand in for a Model. */
export const asModel = (t: Pick<ToolModel, "price" | "longContext">) => t as unknown as Model;
