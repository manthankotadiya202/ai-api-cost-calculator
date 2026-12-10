import { describe, expect, it } from "vitest";
import { describeTokens, fromTokens, toTokens } from "../lib/units";
import { guessCurrency, money } from "../lib/money";

describe("units", () => {
  it("converts words, characters and pages to tokens and back", () => {
    expect(toTokens(750, "words")).toBe(1000);
    expect(toTokens(4000, "characters")).toBe(1000);
    expect(toTokens(1, "pages")).toBe(667);
    expect(fromTokens(1000, "words")).toBe(750);
    expect(fromTokens(1333, "pages")).toBe(2);
  });

  it("describes token counts in plain words", () => {
    expect(describeTokens(1000)).toBe("about 750 words");
    expect(describeTokens(20_000)).toBe("about 15,000 words, or 30 pages");
    expect(describeTokens(1_000_000_000)).toMatch(/novels/);
  });
});

describe("money", () => {
  it("formats USD with sensible decimals", () => {
    expect(money(1234.5)).toBe("$1,235");
    expect(money(12.345)).toBe("$12.35");
    expect(money(0.0042)).toBe("$0.0042");
  });

  it("converts to other currencies", () => {
    expect(money(100, "EUR")).toMatch(/^€\d/);
    expect(money(1, "INR")).toMatch(/^₹/);
  });

  it("guesses currency from the browser language", () => {
    expect(guessCurrency("en-IN")).toBe("INR");
    expect(guessCurrency("de-DE")).toBe("EUR");
    expect(guessCurrency("en")).toBe("USD");
  });
});
