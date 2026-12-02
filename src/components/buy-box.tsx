"use client";

import * as React from "react";
import { ShoppingBag } from "lucide-react";
import { announceEdition } from "@/lib/tier-pick";
import { useCart } from "./cart";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { type Edition, type Product } from "@/lib/products";
import { KS, KS_TARGET, MAKER, PRE, SAFETY_LINE } from "@/lib/site";
import Link from "next/link";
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
  // Tell the gallery which edition's pictures to show.
  React.useEffect(() => { announceEdition(edition.id); }, [edition.id]);
  const boxRef = React.useRef<HTMLDivElement>(null);
  const { format: formatPrice } = useCurrency();
  const { add } = useCart();
  // The phone sticky bar only shows once the main button has scrolled away, so there is never two at once.
  const ctaRef = React.useRef<HTMLDivElement>(null);
  const [ctaVisible, setCtaVisible] = React.useState(true);
  React.useEffect(() => {
    const el = ctaRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setCtaVisible(e.isIntersecting || e.boundingClientRect.top > 0));
    io.observe(el);
    return () => io.disconnect();
  }, []);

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
      <div ref={boxRef} id="buy" className="flex scroll-mt-28 flex-col gap-4">
        <fieldset className="flex flex-col gap-2">
          <legend className="sr-only">Choose your edition</legend>
          {product.editions.map((ed) => {
            const selected = ed.id === edition.id;
            return (
              <label
                key={ed.id}
                className={cn(
                  "flex cursor-pointer items-center gap-3 rounded-lg border-2 px-4 py-3 transition-colors",
                  selected ? "border-primary bg-card" : "border-border hover:border-input",
                )}
              >
                <input type="radio" name="edition" value={ed.id} checked={selected} onChange={() => setEdition(ed)} className="size-4 shrink-0 accent-[var(--primary)]" />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="display text-xl leading-tight">{ed.name}</span>
                  <span className="text-sm text-muted-foreground">{ed.summary}</span>
                </span>
                <span className="shrink-0 text-right tabular-nums">
                  <Staged
                    pre={<>{formatPrice(ed.earlyBird ?? ed.price)}{ed.earlyBird && <s className="block text-xs text-muted-foreground">{formatPrice(ed.price)}</s>}</>}
                    ks={<>{formatPrice(ed.earlyBird ?? ed.price)}{ed.earlyBird && <s className="block text-xs text-muted-foreground">{formatPrice(ed.price)}</s>}</>}
                    shop={formatPrice(ed.price)}
                  />
                </span>
              </label>
            );
          })}
        </fieldset>

        <div ref={ctaRef} className="flex flex-col gap-3">
          <Staged
            as="div"
            pre={<SignupForm source="product" edition={edition.id} cta={PRE.notifyCta} note={`Early bird ${formatPrice(price)} on Kickstarter. One email when it opens. No payment now.`} />}
            ks={<Button asChild size="lg" className="w-full"><a href={KS.kickstarterUrl!} {...KS_TARGET}>{KS.notifyCta}</a></Button>}
            shop={<Button size="lg" className="w-full" onClick={() => add(product.handle, edition.id)}><ShoppingBag className="size-4" aria-hidden />Add to basket</Button>}
          />
          {/* Answers the top abandonment reasons in Baymard's survey: delivery speed, card trust, returns. Text only, so the button's icon stands alone. */}
          {/* Digital loses the 14-day right once downloaded (EU), so it never promises returns. */}
          <p className="text-center text-xs text-muted-foreground">
            <Staged
              pre="Ships worldwide · Not charged unless it funds"
              ks="Ships worldwide · Not charged unless it funds"
              shop={edition.id === "digital" ? "Instant download · Secure checkout" : <>Delivery in 1–3 days · Secure checkout · <Link href="/returns" className="underline underline-offset-2 hover:text-foreground">14-day returns</Link></>}
            />
          </p>
          {/* GPSR safety info for the physical boxes, shop only. */}
          {edition.id !== "digital" && (
            <Staged as="div" pre={null} ks={null} shop={<p className="text-center text-xs text-muted-foreground">{SAFETY_LINE} Made by {MAKER.name}, {MAKER.address}.</p>} />
          )}
        </div>
      </div>

      {/* Sticky buy bar on phones */}
      <div
        className={cn("fixed inset-x-0 bottom-0 z-40 flex items-center justify-between gap-3 border-t bg-background/95 py-3 backdrop-blur transition-transform md:hidden", ctaVisible && "pointer-events-none translate-y-full")}
        aria-hidden={ctaVisible}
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
