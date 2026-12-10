import type { MetadataRoute } from "next";
import { modelHref, models, pricing, providers } from "@/lib/data";
import { allPosts } from "@/lib/blog";
import { site } from "@/lib/site";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date(pricing.updatedAt);
  const fixed = ["", "/models/", "/providers/", "/changes/", "/blog/", "/about/", "/contact/", "/privacy/", "/terms/", ...(site.alertsEnabled ? ["/alerts/"] : [])];
  return [
    ...fixed.map((p) => ({ url: `${site.url}${p}`, lastModified })),
    ...providers().map((p) => ({ url: `${site.url}/providers/${p.slug}/`, lastModified })),
    ...models.map((m) => ({ url: `${site.url}${modelHref(m)}`, lastModified })),
    ...allPosts().map((p) => ({ url: `${site.url}/blog/${p.slug}/`, lastModified: new Date(`${p.date}T12:00:00Z`) })),
  ];
}
