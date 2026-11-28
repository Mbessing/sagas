"use client";

import * as React from "react";
import { CURRENCIES, CURRENCY_STORAGE_KEY, formatMoney, guessCurrency, priceIn, type Currency } from "@/lib/currency";

const EVENT = "sagas-currency";

function read(): Currency {
  try {
    const saved = localStorage.getItem(CURRENCY_STORAGE_KEY);
    if (saved && (CURRENCIES as readonly string[]).includes(saved)) return saved as Currency;
  } catch {}
  return guessCurrency();
}

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

export function useCurrency() {
  const currency = React.useSyncExternalStore(subscribe, read, () => "DKK" as Currency);
  const setCurrency = React.useCallback((c: Currency) => {
    try {
      localStorage.setItem(CURRENCY_STORAGE_KEY, c);
    } catch {}
    window.dispatchEvent(new Event(EVENT));
  }, []);
  const format = React.useCallback((dkk: number) => formatMoney(priceIn(dkk, currency), currency), [currency]);
  return { currency, setCurrency, format };
}

/** A price given in DKK, shown in the visitor's currency. */
export function Price({ dkk, className }: { dkk: number; className?: string }) {
  const { format } = useCurrency();
  return <span className={className} suppressHydrationWarning>{format(dkk)}</span>;
}

/** The difference between two DKK prices, in the visitor's currency. */
export function Saving({ from, to, className }: { from: number; to: number; className?: string }) {
  const { currency } = useCurrency();
  return <span className={className} suppressHydrationWarning>{formatMoney(priceIn(from, currency) - priceIn(to, currency), currency)}</span>;
}

export function CurrencySelect({ className }: { className?: string }) {
  const { currency, setCurrency } = useCurrency();
  return (
    <label className={className}>
      <span className="sr-only">Currency</span>
      <select
        value={currency}
        onChange={(e) => setCurrency(e.target.value as Currency)}
        className="label h-7 cursor-pointer rounded-sm bg-transparent px-1 text-[0.65rem] text-muted-foreground hover:text-foreground"
        suppressHydrationWarning
      >
        {CURRENCIES.map((c) => <option key={c} value={c} className="bg-background text-foreground">{c}</option>)}
      </select>
    </label>
  );
}
