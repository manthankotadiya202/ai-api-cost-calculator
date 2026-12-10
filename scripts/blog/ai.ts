/**
 * Cloudflare Workers AI over its REST API. Free tier: 10,000 neurons a day,
 * enough for one digest and one image. Needs two GitHub secrets:
 *   CF_ACCOUNT_ID   your Cloudflare account id
 *   CF_API_TOKEN    an API token with "Workers AI: Read" and "Workers AI: Edit"
 */
const ACCOUNT = process.env.CF_ACCOUNT_ID ?? "";
const TOKEN = process.env.CF_API_TOKEN ?? "";
const TEXT_MODEL = process.env.CF_TEXT_MODEL || "@cf/meta/llama-3.3-70b-instruct-fp8-fast";
const IMAGE_MODEL = process.env.CF_IMAGE_MODEL || "@cf/black-forest-labs/flux-1-schnell";

export const aiAvailable = Boolean(ACCOUNT && TOKEN);

async function run(model: string, body: unknown): Promise<Record<string, unknown>> {
  const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${ACCOUNT}/ai/run/${model}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(120_000),
  });
  const json = (await res.json().catch(() => ({}))) as { success?: boolean; result?: Record<string, unknown>; errors?: unknown };
  if (!res.ok || !json.success || !json.result) throw new Error(`Workers AI ${model} failed: HTTP ${res.status} ${JSON.stringify(json.errors ?? "")}`);
  return json.result;
}

/** Chat completion. Returns the model's reply (a string, or an object in JSON mode). */
export async function chat(system: string, user: string, maxTokens = 1800): Promise<unknown> {
  const r = await run(TEXT_MODEL, {
    messages: [
      { role: "system", content: system },
      { role: "user", content: user },
    ],
    max_tokens: maxTokens,
    temperature: 0.4,
  });
  return r.response;
}

/** One image from a text prompt, as JPEG bytes, or null if the service fails. */
export async function image(prompt: string): Promise<Buffer | null> {
  try {
    const r = await run(IMAGE_MODEL, { prompt, steps: 6 });
    const b64 = typeof r.image === "string" ? r.image : "";
    return b64 ? Buffer.from(b64, "base64") : null;
  } catch (err) {
    console.warn(`Image generation skipped: ${(err as Error).message}`);
    return null;
  }
}
