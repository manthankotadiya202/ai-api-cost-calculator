import type { MetadataRoute } from "next";
import { isIndexable, modelHref, models, pricing, providers } from "@/lib/data";
import { allPosts } from "@/lib/blog";
import { site } from "@/lib/site";
import { compareHref, pairs } from "@/lib/compare";
import { TASKS } from "@/lib/cheapest";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date(pricing.updatedAt);
  const fixed = ["", "/models/", "/providers/", "/compare/", "/token-counter/", "/tools/", "/which-model/", "/bill-analyzer/", "/prompt-cost/", "/quiz/", "/price-increases/", "/deepseek-peak-hours/", "/model-shutdowns/", "/subscription-vs-api/", "/budget/", "/cost-per-user/", "/agent-cost/", "/prompt-caching/", "/reasoning-tokens/", "/long-context-pricing/", "/claude-tokenizer-cost/", "/fast-mode-cost/", "/batch-api-savings/", "/cheapest/", "/changes/", "/blog/", "/about/", "/contact/", "/privacy/", "/terms/", ...(site.alertsEnabled ? ["/alerts/"] : [])];
  return [
    ...fixed.map((p) => ({ url: `${site.url}${p}`, lastModified })),
    ...providers().map((p) => ({ url: `${site.url}/providers/${p.slug}/`, lastModified })),
    ...models.filter(isIndexable).map((m) => ({ url: `${site.url}${modelHref(m)}`, lastModified })),
    ...pairs.map((p) => ({ url: `${site.url}${compareHref(p)}`, lastModified })),
    ...TASKS.map((t) => ({ url: `${site.url}/cheapest/${t.slug}/`, lastModified })),
    ...allPosts().map((p) => ({ url: `${site.url}/blog/${p.slug}/`, lastModified: new Date(`${p.date}T12:00:00Z`) })),
  ];
}
