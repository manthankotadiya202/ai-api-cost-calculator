import type { NextConfig } from "next";

/**
 * Static export: `next build` writes plain HTML to `out/`, served as static assets by the
 * Cloudflare Worker in worker/index.ts (see wrangler.jsonc).
 * trailingSlash keeps model URLs with dots (e.g. /models/openai/gpt-4.1/) working
 * as folders with an index.html instead of being mistaken for file extensions.
 * Response headers live in public/_headers (Cloudflare's static-assets format), because
 * next.config headers() is not supported in a static export.
 */
const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  // Keep links exactly as written. Without this, <Link> drops the trailing slash from any path
  // whose last segment has a dot (e.g. /models/openai/gpt-5.4-mini/), so every such link took a
  // redirect hop on Cloudflare and showed up in Search Console as "Page with redirect".
  skipTrailingSlashRedirect: true,
  poweredByHeader: false,
};

export default nextConfig;
