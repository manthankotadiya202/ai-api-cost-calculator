/**
 * Units people think in, converted to tokens. English averages:
 * 1 token ≈ 4 characters ≈ 0.75 words, and a typed page ≈ 500 words.
 */
export type Unit = "tokens" | "words" | "characters" | "pages";

export const UNITS: { id: Unit; label: string; tokensPer: number; hint: string }[] = [
  { id: "tokens", label: "Tokens", tokensPer: 1, hint: "What the API bills" },
  { id: "words", label: "Words", tokensPer: 4 / 3, hint: "1 word ≈ 1.33 tokens" },
  { id: "characters", label: "Characters", tokensPer: 0.25, hint: "4 characters ≈ 1 token" },
  { id: "pages", label: "Pages", tokensPer: 500 * (4 / 3), hint: "1 page ≈ 500 words" },
];

export function tokensPer(unit: Unit): number {
  return UNITS.find((u) => u.id === unit)?.tokensPer ?? 1;
}

/** Tokens -> value in the chosen unit, rounded for display. */
export function fromTokens(tokens: number, unit: Unit): number {
  const v = tokens / tokensPer(unit);
  return unit === "pages" ? Math.round(v * 10) / 10 : Math.round(v);
}

/** Value in the chosen unit -> whole tokens. */
export function toTokens(value: number, unit: Unit): number {
  return Math.round(value * tokensPer(unit));
}

/** Plain-language size of a token count, e.g. "about 15,000 words, or 30 pages". */
export function describeTokens(tokens: number): string {
  const words = tokens * 0.75;
  const pages = words / 500;
  if (pages >= 2000) return `about ${Math.round(words / 90_000).toLocaleString("en-US")} novels' worth of text`;
  if (pages >= 2) return `about ${Math.round(words).toLocaleString("en-US")} words, or ${Math.round(pages).toLocaleString("en-US")} pages`;
  return `about ${Math.round(words).toLocaleString("en-US")} words`;
}
