/**
 * Display prices per currency. Prices are set by hand (not live exchange
 * rates) so they land on clean numbers. Keys are the DKK price.
 * Approximate conversions from Nov 2026: check before launch.
 */
export const CURRENCIES = ["DKK", "EUR", "GBP", "USD"] as const;
export type Currency = (typeof CURRENCIES)[number];
export const CURRENCY_STORAGE_KEY = "sagas-currency";

export const PRICE_TABLE: Record<number, Record<Exclude<Currency, "DKK">, number>> = {
  499: { EUR: 67, GBP: 59, USD: 75 },
  599: { EUR: 79, GBP: 69, USD: 89 },
  799: { EUR: 105, GBP: 95, USD: 119 },
  899: { EUR: 119, GBP: 105, USD: 135 },
  249: { EUR: 33, GBP: 29, USD: 39 },
  199: { EUR: 27, GBP: 23, USD: 29 },
  129: { EUR: 17, GBP: 15, USD: 19 },
};

export function priceIn(dkk: number, c: Currency): number {
  if (c === "DKK") return dkk;
  const row = PRICE_TABLE[dkk];
  if (row) return row[c];
  const rate = { EUR: 7.46, GBP: 8.6, USD: 6.7 }[c];
  return Math.round(dkk / rate);
}

export function formatMoney(amount: number, c: Currency): string {
  if (c === "DKK") return `DKK ${amount.toLocaleString("da-DK")}`;
  const symbol = { EUR: "€", GBP: "£", USD: "$" }[c];
  return `${symbol}${amount.toLocaleString("en-GB")}`;
}

/** Best guess from the visitor's time zone. */
export function guessCurrency(): Currency {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone ?? "";
    if (tz === "Europe/Copenhagen" || tz === "Atlantic/Faroe" || tz.startsWith("America/Godthab") || tz === "America/Nuuk") return "DKK";
    if (tz === "Europe/London" || tz === "Europe/Belfast") return "GBP";
    if (tz.startsWith("Europe/")) return "EUR";
    return "USD";
  } catch {
    return "DKK";
  }
}
