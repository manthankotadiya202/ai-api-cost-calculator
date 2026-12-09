import type { MetadataRoute } from "next";
import { modelHref, models, pricing, providers } from "@/lib/data";
import { site } from "@/lib/site";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date(pricing.updatedAt);
  const fixed = ["", "/models/", "/providers/", "/changes/", "/about/", "/contact/", "/privacy/", "/terms/"];
  return [
    ...fixed.map((p) => ({ url: `${site.url}${p}`, lastModified })),
    ...providers().map((p) => ({ url: `${site.url}/providers/${p.slug}/`, lastModified })),
    ...models.map((m) => ({ url: `${site.url}${modelHref(m)}`, lastModified })),
  ];
}
