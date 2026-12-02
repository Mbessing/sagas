"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PRODUCTS } from "@/lib/products";
import { useCurrency } from "./price";

/**
 * Mock basket for the concept site. Lives in localStorage; checkout is not
 * wired up (it explains that launch comes first).
 */
type Line = { handle: string; edition: string; qty: number };

const KEY = "sagas-cart";
const CHANGE = "sagas-cart";
const OPEN = "sagas-cart-open";
const EMPTY: Line[] = [];

let cacheRaw: string | null = null;
let cacheLines: Line[] = EMPTY;

function read(): Line[] {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {}
  if (raw === cacheRaw) return cacheLines;
  cacheRaw = raw;
  try {
    const parsed = raw ? JSON.parse(raw) : [];
    cacheLines = Array.isArray(parsed) ? parsed : EMPTY;
  } catch {
    cacheLines = EMPTY;
  }
  return cacheLines;
}

function write(lines: Line[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(lines));
  } catch {}
  window.dispatchEvent(new Event(CHANGE));
}

function subscribe(cb: () => void) {
  window.addEventListener(CHANGE, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(CHANGE, cb);
    window.removeEventListener("storage", cb);
  };
}

export function useCart() {
  const lines = React.useSyncExternalStore(subscribe, read, () => EMPTY);
  const add = React.useCallback((handle: string, edition: string) => {
    const current = read();
    const hit = current.find((l) => l.handle === handle && l.edition === edition);
    write(hit ? current.map((l) => (l === hit ? { ...l, qty: l.qty + 1 } : l)) : [...current, { handle, edition, qty: 1 }]);
    window.dispatchEvent(new Event(OPEN));
  }, []);
  const setQty = React.useCallback((i: number, qty: number) => {
    const current = read();
    write(qty <= 0 ? current.filter((_, j) => j !== i) : current.map((l, j) => (j === i ? { ...l, qty } : l)));
  }, []);
  const count = lines.reduce((n, l) => n + l.qty, 0);
  return { lines, add, setQty, count };
}

function lineInfo(l: Line) {
  const product = PRODUCTS.find((p) => p.handle === l.handle);
  const edition = product?.editions.find((e) => e.id === l.edition);
  if (!product || !edition) return null;
  return { product, edition, unit: edition.price }; // the basket only exists in the shop stage: regular prices
}

/** Header basket icon with a count; opens the basket drawer. */
export function CartButton() {
  const { count } = useCart();
  const [open, setOpen] = React.useState(false);

  React.useEffect(() => {
    const onOpen = () => setOpen(true);
    window.addEventListener(OPEN, onOpen);
    return () => window.removeEventListener(OPEN, onOpen);
  }, []);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="relative grid size-10 place-items-center rounded-full hover:bg-muted" aria-label={`Basket, ${count} item${count === 1 ? "" : "s"}`}>
        <ShoppingBag className="size-5" />
        {count > 0 && (
          <span className="absolute -top-0.5 -right-0.5 grid min-w-5 place-items-center rounded-full bg-primary px-1 text-[0.65rem] font-bold text-primary-foreground tabular-nums" suppressHydrationWarning>
            {count}
          </span>
        )}
      </button>
      {open && <CartDrawer onClose={() => setOpen(false)} />}
    </>
  );
}

function CartDrawer({ onClose }: { onClose: () => void }) {
  const { lines, setQty } = useCart();
  const { format } = useCurrency();
  const [checkout, setCheckout] = React.useState(false);
  // EU law: for downloads, the buyer must ask for immediate delivery and accept losing the 14-day
  // right of withdrawal, with an unticked box, before paying. Carry this into the real checkout.
  const hasDigital = lines.some((l) => l.edition === "digital");
  const [waiver, setWaiver] = React.useState(false);
  const total = lines.reduce((sum, l) => sum + (lineInfo(l)?.unit ?? 0) * l.qty, 0);

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [onClose]);

  return createPortal(
    <div className="fixed inset-0 z-[90] flex justify-end bg-black/60" onClick={onClose}>
      <aside role="dialog" aria-modal="true" aria-label="Basket" className="flex h-full w-full max-w-md flex-col border-l bg-background text-foreground" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b p-5">
          <p className="display text-3xl">Basket</p>
          <button type="button" onClick={onClose} aria-label="Close basket" className="grid size-10 place-items-center rounded-full hover:bg-muted">
            <X className="size-5" />
          </button>
        </div>

        {lines.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
            <ShoppingBag className="size-10 text-muted-foreground" />
            <p className="text-muted-foreground">Your basket is empty.</p>
            <Button asChild variant="outline" onClick={onClose}>
              <Link href="/#one-shots">Pick a one-shot</Link>
            </Button>
          </div>
        ) : (
          <>
            <ul className="flex flex-1 flex-col divide-y overflow-y-auto px-5">
              {lines.map((l, i) => {
                const info = lineInfo(l);
                if (!info) return null;
                return (
                  <li key={`${l.handle}-${l.edition}`} className="flex gap-4 py-4">
                    <div className="flex min-w-0 flex-1 flex-col gap-1">
                      <p className="display text-xl">{info.product.title}</p>
                      <p className="label text-xs text-muted-foreground">{info.edition.name}</p>
                      <div className="mt-2 flex items-center gap-2">
                        <button type="button" aria-label="One less" onClick={() => setQty(i, l.qty - 1)} className="grid size-8 place-items-center rounded-sm border hover:bg-muted">
                          {l.qty === 1 ? <Trash2 className="size-3.5" /> : <Minus className="size-3.5" />}
                        </button>
                        <span className="w-6 text-center tabular-nums">{l.qty}</span>
                        <button type="button" aria-label="One more" onClick={() => setQty(i, l.qty + 1)} className="grid size-8 place-items-center rounded-sm border hover:bg-muted">
                          <Plus className="size-3.5" />
                        </button>
                      </div>
                    </div>
                    <p className="label tabular-nums">{format(info.unit * l.qty)}</p>
                  </li>
                );
              })}
            </ul>
            <div className="flex flex-col gap-3 border-t p-5">
              <div className="flex items-baseline justify-between">
                <span className="label">Subtotal</span>
                <span className="display text-2xl tabular-nums">{format(total)}</span>
              </div>
              <p className="text-xs text-muted-foreground">Prices include VAT. Shipping is calculated at checkout.</p>
              {hasDigital && (
                <label className="flex cursor-pointer gap-3 text-sm">
                  <input type="checkbox" checked={waiver} onChange={(e) => setWaiver(e.target.checked)} className="mt-1 size-4 shrink-0 accent-[var(--primary)]" />
                  <span>Send me the Digital files right away. I understand I lose my 14-day right of withdrawal for them once they&apos;re available.</span>
                </label>
              )}
              <p className="text-xs text-muted-foreground">
                By checking out you accept our <Link href="/terms" onClick={onClose} className="underline underline-offset-2 hover:text-foreground">terms of sale</Link>. Boxes have <Link href="/returns" onClick={onClose} className="underline underline-offset-2 hover:text-foreground">14 days to return</Link>.
              </p>
              {checkout ? (
                <div className="surface flex flex-col gap-2 p-4 text-sm">
                  <p>This is a preview of the shop: checkout isn&apos;t open yet.</p>
                  <Link href="/#signup" onClick={onClose} className="label text-primary hover:underline">Get the email when it opens</Link>
                </div>
              ) : (
                <Button size="lg" disabled={hasDigital && !waiver} onClick={() => setCheckout(true)}>Checkout</Button>
              )}
            </div>
          </>
        )}
      </aside>
    </div>,
    document.body,
  );
}
