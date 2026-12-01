"use client";

import * as React from "react";
import { Check, Package, ShieldCheck, ShoppingBag, Truck } from "lucide-react";
import { useCart } from "./cart";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { type Edition, type Product } from "@/lib/products";
import { KS, KS_TARGET, PRE } from "@/lib/site";
import { Staged } from "@/components/staged";
import { useCurrency } from "./price";
import { SignupForm } from "./signup-form";

export function BuyBox({ product, initialEdition }: { product: Product; initialEdition?: string }) {
  const start = product.editions.find((e) => e.id === initialEdition) ?? product.editions.find((e) => e.id === "core") ?? product.editions[0];
  const [edition, setEdition] = React.useState<Edition>(start);
  // A pick in the "What's in the box" table further down selects that edition here too.
  React.useEffect(() => {
    const onPick = () => {
      let id: string | null = null;
      try { id = sessionStorage.getItem("sagas-tier"); } catch {}
      const ed = id && product.editions.find((e) => e.id === id);
      if (ed) setEdition(ed);
    };
    window.addEventListener("sagas-tier", onPick);
    return () => window.removeEventListener("sagas-tier", onPick);
  }, [product.editions]);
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
                      <Staged
                        pre={<>{ed.earlyBird ? formatPrice(ed.earlyBird) : formatPrice(ed.price)}{ed.earlyBird && <s className="ml-2 font-normal opacity-60">{formatPrice(ed.price)}</s>}</>}
                        ks={<>{ed.earlyBird ? formatPrice(ed.earlyBird) : formatPrice(ed.price)}{ed.earlyBird && <s className="ml-2 font-normal opacity-60">{formatPrice(ed.price)}</s>}</>}
                        shop={formatPrice(ed.price)}
                      />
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
          <Staged
            as="div"
            pre={<SignupForm source="product" edition={edition.id} cta={PRE.notifyCta} note={`Early bird ${formatPrice(price)} on Kickstarter. One email when it opens. No payment now.`} />}
            ks={<Button asChild size="lg"><a href={KS.kickstarterUrl!} {...KS_TARGET}>{KS.notifyCta}</a></Button>}
            shop={<Button size="lg" onClick={() => add(product.handle, edition.id)}><ShoppingBag className="size-4" aria-hidden />Add to basket · {formatPrice(edition.price)}</Button>}
          />
        </div>

        <ul className="grid gap-3 text-sm text-muted-foreground sm:grid-cols-3">
          <li className="flex gap-2"><Truck className="size-4 shrink-0" aria-hidden />Ships worldwide</li>
          <Staged
            pre={<li className="flex gap-2"><ShieldCheck className="size-4 shrink-0" aria-hidden />Not charged unless it funds</li>}
            ks={<li className="flex gap-2"><ShieldCheck className="size-4 shrink-0" aria-hidden />Not charged unless it funds</li>}
            shop={<li className="flex gap-2"><ShieldCheck className="size-4 shrink-0" aria-hidden />14-day right to return</li>}
          />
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
          <p className="label truncate"><Staged pre="Early bird" ks="Early bird" shop="Price" /> · {edition.name}</p>
          <p className="display text-xl tabular-nums"><Staged pre={formatPrice(price)} ks={formatPrice(price)} shop={formatPrice(edition.price)} /></p>
        </div>
        <Staged
          pre={<Button asChild><a href="#buy">{PRE.ctaShort}</a></Button>}
          ks={<Button asChild><a href={KS.kickstarterUrl!} {...KS_TARGET}>{KS.ctaShort}</a></Button>}
          shop={<Button onClick={() => add(product.handle, edition.id)}>Add to basket</Button>}
        />
      </div>
    </>
  );
}
