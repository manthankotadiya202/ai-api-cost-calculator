/**
 * Site-wide settings. Set these in Cloudflare Pages → Settings → Variables and Secrets.
 * Nothing secret lives here: these values are public.
 */
export const site = {
  name: process.env.NEXT_PUBLIC_SITE_NAME ?? "AI API Cost Calculator",
  url: (process.env.NEXT_PUBLIC_SITE_URL || "https://ai-api-cost-calculator.manthankotadiya202.workers.dev").replace(/\/$/, ""),
  description:
    "Compare what OpenAI, Anthropic, Google Gemini, xAI, DeepSeek, Mistral and other AI APIs cost for your workload. Prices per 1M tokens, cached input, batch and long-context rates, checked daily.",
  contactEmail: process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "",
  owner: process.env.NEXT_PUBLIC_OWNER_NAME ?? "Manthan Kotadiya",
  /** AdSense publisher id, e.g. ca-pub-1234567890123456. Ads stay off until this is set. */
  adsenseClient: process.env.NEXT_PUBLIC_ADSENSE_CLIENT ?? "",
  githubRepo: "https://github.com/manthankotadiya202/ai-api-cost-calculator",
};
