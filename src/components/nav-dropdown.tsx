"use client";

import * as React from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";

/**
 * Desktop menu item with a panel, the Countdown way: hover or keyboard focus opens it,
 * leaving both the item and the panel closes it (with a short delay so the mouse can
 * cross the gap). The label itself is still a link for people who just click.
 */
export function NavDropdown({ href, label, children }: { href: string; label: string; children: React.ReactNode }) {
  const [open, setOpen] = React.useState(false);
  const timer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const cancel = () => { if (timer.current) clearTimeout(timer.current); timer.current = null; };
  const show = () => { cancel(); setOpen(true); };
  const hide = () => { cancel(); timer.current = setTimeout(() => setOpen(false), 120); };

  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div
      className="relative"
      onMouseEnter={show}
      onMouseLeave={hide}
      onFocusCapture={show}
      onBlurCapture={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOpen(false); }}
    >
      <Link href={href} aria-haspopup="true" aria-expanded={open} className="label inline-flex items-center gap-1 hover:text-primary">
        {label}
        <ChevronDown className={`size-3.5 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden />
      </Link>
      {/* pt bridges the gap between the item and the panel so hover doesn't drop. */}
      <div className={`absolute top-full left-1/2 z-50 -translate-x-1/2 pt-5 ${open ? "block" : "hidden"}`} onClick={() => setOpen(false)}>
        {children}
      </div>
    </div>
  );
}
