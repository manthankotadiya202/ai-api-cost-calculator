/** All prices are USD per 1 million tokens. */
export interface Prices {
  input: number;
  output: number;
  cacheRead?: number;
  cacheWrite?: number;
  batchInput?: number;
  batchOutput?: number;
}

export interface LongContextPrices {
  /** Prompt size (tokens) above which these prices apply. */
  threshold: number;
  input: number;
  output: number;
  cacheRead?: number;
}

export interface CrossCheck {
  source: string;
  input: number;
  output: number;
  /** True when both input and output agree within 1%. */
  match: boolean;
}

export interface Model {
  /** Stable id: `${provider}/${model}` */
  id: string;
  provider: string;
  model: string;
  name: string;
  contextWindow?: number;
  maxOutput?: number;
  price: Prices;
  longContext?: LongContextPrices;
  features: {
    vision: boolean;
    functionCalling: boolean;
    reasoning: boolean;
    promptCaching: boolean;
    webSearch: boolean;
  };
  deprecationDate?: string;
  sourceKey: string;
  crossCheck?: CrossCheck;
}

export interface SourceInfo {
  id: string;
  name: string;
  url: string;
  license: string;
  ok: boolean;
}

export interface PricingData {
  /** When the prices last changed (ISO date-time). */
  updatedAt: string;
  sources: SourceInfo[];
  models: Model[];
}

export type Change =
  | { id: string; type: "added" }
  | { id: string; type: "removed" }
  | { id: string; type: "price"; field: string; from: number | null; to: number | null };

export interface ChangelogEntry {
  date: string;
  changes: Change[];
}

export interface ProviderInfo {
  name: string;
  pricingUrl: string;
}

export interface Overrides {
  providers: Record<string, ProviderInfo>;
  /** Well-known models highlighted as "Popular" in the calculator. */
  featured?: string[];
  /** Model ids to leave out of the site. */
  hide: string[];
  /** Model ids whose pages stay on the site but are kept out of search results and the sitemap. */
  noindex?: string[];
  /** Display-name corrections, keyed by model id. */
  rename: Record<string, string>;
  /** Manual price corrections, keyed by model id. Win over every source. Use null to remove a price a source added. */
  prices: Record<string, { [K in keyof Prices]?: Prices[K] | null }>;
  /** Long-context price corrections, keyed by model id. Use null to remove long-context prices a source added. */
  longContext?: Record<string, LongContextPrices | null>;
}
