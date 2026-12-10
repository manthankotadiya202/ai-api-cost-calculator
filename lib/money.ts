import fx from "../data/fx.json";

export type Currency = keyof typeof fx.rates;

export const CURRENCIES = Object.keys(fx.rates) as Currency[];
export const fxDate = fx.date;
export const fxSource = fx.source;

const NAMES: Partial<Record<Currency, string>> = {
  USD: "US dollar",
  EUR: "Euro",
  GBP: "British pound",
  INR: "Indian rupee",
  CAD: "Canadian dollar",
  AUD: "Australian dollar",
  JPY: "Japanese yen",
  CNY: "Chinese yuan",
  BRL: "Brazilian real",
  MXN: "Mexican peso",
  SGD: "Singapore dollar",
  CHF: "Swiss franc",
  KRW: "South Korean won",
  ZAR: "South African rand",
  IDR: "Indonesian rupiah",
  PHP: "Philippine peso",
  TRY: "Turkish lira",
  SEK: "Swedish krona",
  PLN: "Polish zloty",
  NZD: "New Zealand dollar",
  HKD: "Hong Kong dollar",
  MYR: "Malaysian ringgit",
  THB: "Thai baht",
};

export function currencyName(c: Currency): string {
  return NAMES[c] ?? c;
}

export function isCurrency(c: string | null | undefined): c is Currency {
  return Boolean(c && c in fx.rates);
}

/** Convert a USD amount and format it in the currency, with enough decimals for tiny per-request costs. */
export function money(usdAmount: number, cur: Currency = "USD"): string {
  if (!Number.isFinite(usdAmount)) return "—";
  const v = usdAmount * (fx.rates[cur] ?? 1);
  if (v === 0) return new Intl.NumberFormat("en-US", { style: "currency", currency: cur, maximumFractionDigits: 0 }).format(0);
  const abs = Math.abs(v);
  // Currencies with big unit values (yen, won, rupiah) need fewer decimals.
  const big = (fx.rates[cur] ?? 1) > 50;
  const max = abs >= 100 ? 0 : abs >= 1 ? 2 : big ? (abs >= 0.1 ? 2 : 4) : abs >= 0.01 ? 4 : 6;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: cur,
    currencyDisplay: "narrowSymbol",
    minimumFractionDigits: abs >= 100 ? 0 : Math.min(max, 2),
    maximumFractionDigits: max,
  }).format(v);
}

/** Guess a visitor's currency from their browser language, e.g. en-IN -> INR. */
export function guessCurrency(locale: string | undefined): Currency {
  const region = (locale ?? "").split("-")[1]?.toUpperCase();
  const map: Record<string, Currency> = {
    US: "USD", GB: "GBP", IN: "INR", CA: "CAD", AU: "AUD", JP: "JPY", CN: "CNY", BR: "BRL", MX: "MXN", SG: "SGD",
    CH: "CHF", KR: "KRW", ZA: "ZAR", ID: "IDR", PH: "PHP", TR: "TRY", SE: "SEK", PL: "PLN", NZ: "NZD", HK: "HKD",
    MY: "MYR", TH: "THB", DE: "EUR", FR: "EUR", ES: "EUR", IT: "EUR", NL: "EUR", IE: "EUR", PT: "EUR", AT: "EUR",
    BE: "EUR", FI: "EUR", GR: "EUR",
  };
  return (region && map[region]) || "USD";
}

/** A round amount of local money (1 dollar/euro, 100 rupees/yen) expressed in USD, for "X buys N requests". */
export function roundLocalAmountInUsd(cur: Currency): number {
  const rate = fx.rates[cur] ?? 1;
  const local = rate > 500 ? 1000 : rate > 50 ? 100 : 1;
  return local / rate;
}
