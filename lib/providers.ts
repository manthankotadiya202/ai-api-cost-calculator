/** Colour for each provider, used for dots, chips and bars so lists are easy to scan. */
export const PROVIDER_COLORS: Record<string, string> = {
  openai: "#0EA5A4",
  anthropic: "#8B5CF6",
  google: "#3B82F6",
  xai: "#334155",
  deepseek: "#6366F1",
  mistral: "#F97316",
  cohere: "#EC4899",
  moonshot: "#65A30D",
  zai: "#0891B2",
  minimax: "#E11D48",
};

export function providerColor(slug: string): string {
  return PROVIDER_COLORS[slug] ?? "#64748B";
}
