"use client";

import * as React from "react";
import { Check, Package, ShieldCheck, ShoppingBag, Truck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { type Edition, type Product } from "@/lib/products";
import { useCart } from "./cart";
import { useCurrency } from "./price";
import { SignupForm } from "./signup-form";

export function BuyBox({ product, initialEdition }: { product: Product; initialEdition?: string }) {
  const start = product.editions.find((e) => e.id === initialEdition) ?? product.editions[0];
  const [edition, setEdition] = React.useState<Edition>(start);
  const [reserving, setReserving] = React.useState(false);
  const boxRef = React.useRef<HTMLDivElement>(null);
  const { format: formatPrice } = useCurrency();
  const { add } = useCart();

  // Lift the floating style switcher above the sticky buy bar on this page.
  React.useEffect(() => {
    document.documentElement.style.setProperty("--switcher-lift", "76px");
    return () => {
      document.documentElement.style.removeProperty("--switcher-lift");
    };
  }, []);

  const price = edition.earlyBird ?? edition.price;

  return (
    <>
      <div ref={boxRef} id="buy" className="flex scroll-mt-28 flex-col gap-5">
        <fieldset className="flex flex-col gap-3">
          <legend className="label mb-3">Choose your edition</legend>
          {product.editions.map((ed) => {
            const selected = ed.id === edition.id;
            return (
              <label
                key={ed.id}
                className={cn(
                  "flex cursor-pointer items-start gap-3 rounded-lg border-2 p-4 transition-colors",
                  selected ? "border-primary bg-card" : "border-border hover:border-input",
                )}
              >
                <input type="radio" name="edition" value={ed.id} checked={selected} onChange={() => setEdition(ed)} className="mt-1.5 size-4 accent-[var(--primary)]" />
                <span className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="display text-2xl">{ed.name}</span>
                    <span className="label tabular-nums">
                      {ed.earlyBird ? formatPrice(ed.earlyBird) : formatPrice(ed.price)}
                      {ed.earlyBird && <s className="ml-2 font-normal opacity-60">{formatPrice(ed.price)}</s>}
                    </span>
                  </span>
                  <span className="text-sm text-muted-foreground">{ed.summary}</span>
                </span>
              </label>
            );
          })}
        </fieldset>

        <ul className="flex flex-col gap-1.5 text-[0.95rem]">
          {edition.includes.map((i) => (
            <li key={i} className="flex gap-2"><Check className="mt-1 size-4 shrink-0 text-primary" aria-hidden />{i}</li>
          ))}
        </ul>

        <div className="surface flex flex-col gap-3 p-4">
          {reserving ? (
            <SignupForm source="product" edition={edition.id} cta="Reserve my price" note={`We'll email your ${formatPrice(price)} early-bird link on launch day. No payment now.`} />
          ) : (
            <>
              <Button size="lg" onClick={() => add(product.handle, edition.id)}><ShoppingBag /> Add to basket · {formatPrice(price)}</Button>
              <button type="button" onClick={() => setReserving(true)} className="text-center text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
                Or reserve the early-bird price by email. No payment now.
              </button>
            </>
          )}
        </div>

        <ul className="grid gap-3 text-sm text-muted-foreground sm:grid-cols-3">
          <li className="flex gap-2"><Truck className="size-4 shrink-0" aria-hidden />Ships from EU, UK and US</li>
          <li className="flex gap-2"><ShieldCheck className="size-4 shrink-0" aria-hidden />Not charged unless it funds</li>
          <li className="flex gap-2"><Package className="size-4 shrink-0" aria-hidden />Under 1 kg, letterbox-friendly mailer</li>
        </ul>
      </div>

      {/* Sticky buy bar on phones */}
      <div
        className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-between gap-3 border-t bg-background/95 py-3 backdrop-blur md:hidden"
        style={{
          paddingLeft: "max(1rem, env(safe-area-inset-left, 0px))",
          paddingRight: "max(1rem, env(safe-area-inset-right, 0px))",
          paddingBottom: "max(0.75rem, env(safe-area-inset-bottom, 0px))",
        }}
      >
        <div className="min-w-0">
          <p className="label truncate">{edition.name}</p>
          <p className="display text-xl tabular-nums">{formatPrice(price)}</p>
        </div>
        <Button onClick={() => add(product.handle, edition.id)}>
          <ShoppingBag /> Add to basket
        </Button>
      </div>
    </>
  );
}
