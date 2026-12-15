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
  poweredByHeader: false,
};

export default nextConfig;
