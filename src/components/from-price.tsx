"use client";

import { ChevronDown } from "lucide-react";
import { type Product } from "@/lib/products";
import { Staged } from "./staged";
import { useCurrency } from "./price";

/** Phones: the lowest price on the first screen, jumping to the editions below the fold. */
export function FromPrice({ product, className }: { product: Product; className?: string }) {
  const { format } = useCurrency();
  const low = Math.min(...product.editions.map((e) => e.price));
  const lowEarly = Math.min(...product.editions.map((e) => e.earlyBird ?? e.price));
  return (
    <a href="#buy" className={`flex items-baseline gap-3 ${className ?? ""}`}>
      <span className="tabular-nums" suppressHydrationWarning>
        From <span className="display text-xl"><Staged pre={format(lowEarly)} ks={format(lowEarly)} shop={format(low)} /></span>
      </span>
      <span className="label flex items-center gap-1 text-sm text-primary">See 3 editions <ChevronDown className="size-4" aria-hidden /></span>
    </a>
  );
}
