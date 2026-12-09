import { site } from "@/lib/site";

export const dynamic = "force-static";

/** ads.txt is generated from the AdSense publisher id once it is set. */
export function GET() {
  const pub = site.adsenseClient.replace(/^ca-/, "");
  const body = pub ? `google.com, ${pub}, DIRECT, f08c47fec0942fa0\n` : "# Ads not enabled yet\n";
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
