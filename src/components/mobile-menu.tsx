"use client";

import { RavenMark } from "./raven-mark";
import * as React from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { Button } from "./ui/button";
import { NAV } from "@/lib/nav";
import { KS, KS_TARGET, PRE, SHOP } from "@/lib/site";
import { Staged } from "@/components/staged";
import { STYLES } from "@/lib/styles";
import { useSagaStyle } from "./style-provider";

/** Phone-only menu: full-screen sheet, closes on link tap or Escape.
 *  Portaled to body: the header's backdrop-blur would otherwise trap the fixed overlay. */
export function MobileMenu({ sagas }: { sagas?: React.ReactNode }) {
  const [open, setOpen] = React.useState(false);
  const close = () => setOpen(false);
  const { style, setStyle } = useSagaStyle();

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
            <Link href="/" onClick={close} className="logo flex items-center gap-2 text-3xl" aria-label="Sagas home"><RavenMark className="size-[1.05em] shrink-0 text-primary" />Sagas</Link>
            <button type="button" onClick={close} className="grid size-10 place-items-center rounded-full hover:bg-muted" aria-label="Close menu">
              <X className="size-5" />
            </button>
          </div>
          <nav aria-label="Mobile" className="gutter flex flex-1 flex-col gap-1 overflow-y-auto py-5" onClick={(e) => (e.target as HTMLElement).closest("a") && close()}>
            {sagas}
            {NAV.filter((item) => !("dropdown" in item)).map((item) => (
              <Link key={item.href} href={item.href} className="border-b py-3 first:mt-3">
                <span className="display text-3xl hover:text-primary">{item.label}</span>
              </Link>
            ))}
          </nav>
          {/* Style lab: phones have no floating switcher, so the styles live here. Remove before launch. */}
          <div className="gutter flex flex-col gap-2 pb-4">
            <span className="label text-xs text-muted-foreground">Try a style ({STYLES.length})</span>
            <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
              {STYLES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setStyle(s.id)}
                  aria-pressed={style === s.id}
                  ref={style === s.id ? (el) => el?.scrollIntoView({ inline: "center", block: "nearest" }) : undefined}
                  className="flex shrink-0 items-center gap-2 rounded-full border px-3 py-1.5 font-[system-ui] text-[13px] aria-pressed:border-foreground aria-pressed:bg-foreground aria-pressed:text-background"
                >
                  <span className="flex overflow-hidden rounded-full ring-1 ring-current/30" aria-hidden>
                    {s.swatch.map((c) => (
                      <span key={c} className="size-2.5" style={{ background: c }} />
                    ))}
                  </span>
                  {s.name}
                </button>
              ))}
            </div>
          </div>
          <div className="gutter pb-8" style={{ paddingBottom: "max(2rem, env(safe-area-inset-bottom, 0px))" }}>
            <Staged
              pre={<Button asChild size="lg" className="w-full"><Link href="/#signup" onClick={close}>{PRE.notifyCta}</Link></Button>}
              ks={<Button asChild size="lg" className="w-full"><a href={KS.kickstarterUrl!} {...KS_TARGET} onClick={close}>{KS.notifyCta}</a></Button>}
              shop={<Button asChild size="lg" className="w-full"><Link href="/one-shots/day-zero" onClick={close}>{SHOP.notifyCta}</Link></Button>}
            />
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
