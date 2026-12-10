/**
 * Site-wide settings. Override in Cloudflare → your project → Settings → Build → Variables and secrets.
 * Nothing secret lives here: these values are public.
 */
export const site = {
  name: process.env.NEXT_PUBLIC_SITE_NAME || "AI Cost Per Token",
  url: (process.env.NEXT_PUBLIC_SITE_URL || "https://aicostpertoken.com").replace(/\/$/, ""),
  tagline: "Compare AI API costs per token",
  description:
    "Free AI API cost calculator. Compare token prices for OpenAI GPT, Anthropic Claude, Google Gemini, xAI Grok, DeepSeek, Mistral and more. See monthly cost for your workload with cached input, batch and long-context rates, updated daily.",
  keywords: [
    "AI API cost calculator",
    "LLM API pricing",
    "token cost calculator",
    "OpenAI API pricing",
    "Claude API pricing",
    "Gemini API pricing",
    "price per million tokens",
    "LLM cost comparison",
  ],
  contactEmail: process.env.NEXT_PUBLIC_CONTACT_EMAIL || "",
  owner: process.env.NEXT_PUBLIC_OWNER_NAME || "Manthan Kotadiya",
  /** AdSense publisher id, e.g. ca-pub-1234567890123456. Ads stay off until this is set. */
  adsenseClient: process.env.NEXT_PUBLIC_ADSENSE_CLIENT || "",
  /** Price-alert signup form. Set NEXT_PUBLIC_ALERTS=1 once email sending is set up (README → Price alerts). */
  alertsEnabled: process.env.NEXT_PUBLIC_ALERTS === "1",
  githubRepo: "https://github.com/manthankotadiya202/ai-api-cost-calculator",
};
