"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { Button } from "./ui/button";
import { NAV } from "@/lib/nav";

/** Phone-only menu: full-screen sheet, closes on link tap or Escape.
 *  Portaled to body: the header's backdrop-blur would otherwise trap the fixed overlay. */
export function MobileMenu() {
  const [open, setOpen] = React.useState(false);
  const close = () => setOpen(false);

  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="grid size-10 place-items-center rounded-full hover:bg-muted md:hidden"
        aria-label="Open menu"
        aria-expanded={open}
      >
        <Menu className="size-5" />
      </button>
      {open && createPortal(
        <div role="dialog" aria-modal="true" aria-label="Menu" className="fixed inset-0 z-[60] flex flex-col bg-background md:hidden">
          <div className="gutter flex h-16 items-center justify-between border-b" style={{ marginTop: "env(safe-area-inset-top, 0px)" }}>
            <Link href="/" onClick={close} className="display text-3xl" aria-label="Sagas home">Sagas</Link>
            <button type="button" onClick={close} className="grid size-10 place-items-center rounded-full hover:bg-muted" aria-label="Close menu">
              <X className="size-5" />
            </button>
          </div>
          <nav aria-label="Mobile" className="gutter flex flex-1 flex-col justify-center gap-2">
            {NAV.map((item, i) => (
              <Link key={item.href} href={item.href} onClick={close} className="group flex items-baseline gap-4 border-b py-4">
                <span className="label text-xs text-primary">0{i + 1}</span>
                <span className="display text-4xl group-hover:text-primary">{item.label}</span>
              </Link>
            ))}
          </nav>
          <div className="gutter pb-8" style={{ paddingBottom: "max(2rem, env(safe-area-inset-bottom, 0px))" }}>
            <Button asChild size="lg" className="w-full">
              <Link href="/#signup" onClick={close}>Get launch news</Link>
            </Button>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
