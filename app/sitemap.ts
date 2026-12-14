import type { MetadataRoute } from "next";
import { isIndexable, modelHref, models, pricing, providers } from "@/lib/data";
import { allPosts } from "@/lib/blog";
import { site } from "@/lib/site";
import { compareHref, pairs } from "@/lib/compare";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date(pricing.updatedAt);
  const fixed = ["", "/models/", "/providers/", "/compare/", "/token-counter/", "/changes/", "/blog/", "/about/", "/contact/", "/privacy/", "/terms/", ...(site.alertsEnabled ? ["/alerts/"] : [])];
  return [
    ...fixed.map((p) => ({ url: `${site.url}${p}`, lastModified })),
    ...providers().map((p) => ({ url: `${site.url}/providers/${p.slug}/`, lastModified })),
    ...models.filter(isIndexable).map((m) => ({ url: `${site.url}${modelHref(m)}`, lastModified })),
    ...pairs.map((p) => ({ url: `${site.url}${compareHref(p)}`, lastModified })),
    ...allPosts().map((p) => ({ url: `${site.url}/blog/${p.slug}/`, lastModified: new Date(`${p.date}T12:00:00Z`) })),
  ];
}
