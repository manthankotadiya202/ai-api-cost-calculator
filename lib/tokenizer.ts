/**
 * Exact token counts with OpenAI's o200k tokenizer (GPT-4o and newer), loaded lazily in the
 * browser the first time someone types. Other providers count slightly differently.
 */
type Encoder = { encode: (t: string) => number[] };
let encoderPromise: Promise<Encoder> | null = null;

export function loadEncoder(): Promise<Encoder> {
  encoderPromise ??= Promise.all([import("js-tiktoken/lite"), import("js-tiktoken/ranks/o200k_base")]).then(
    ([{ Tiktoken }, ranks]) => new Tiktoken(ranks.default),
  );
  return encoderPromise;
}

/** Exact count when the tokenizer loads, otherwise about 4 characters per token. */
export async function countTokens(text: string): Promise<number> {
  if (!text) return 0;
  try {
    const enc = await loadEncoder();
    return enc.encode(text).length;
  } catch {
    return Math.ceil(text.length / 4);
  }
}
