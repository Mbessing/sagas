"use client";

import * as React from "react";
import { ArrowUpRight } from "lucide-react";
import { TERM_CSS, linkTerms, loadTerms, type Term } from "@/lib/manual/terms";

type Box = { left: number; top: number; bottom: number; width: number };
export type TermBind = (root: Element, toViewport: (r: DOMRect) => Box, blocks?: Element[], skip?: string) => () => void;

/**
 * Linked rules terms and the small card that explains one: hover (or tap, on a phone) a dotted word to see
 * its definition; "Open" shows the whole entry in the Library. `bind` links the terms under a root, in this
 * page or in a preview frame (`toViewport` turns the frame's coordinates into this page's).
 */
export function useTermPopover(version: "2014" | "2024", onOpen?: (t: Term) => void) {
  const [terms, setTerms] = React.useState<Term[]>([]);
  React.useEffect(() => {
    let live = true;
    loadTerms(version).then((t) => live && setTerms(t));
    return () => {
      live = false;
    };
  }, [version]);
  const [open, setOpen] = React.useState<{ t: Term; box: Box; el: HTMLElement } | null>(null);
  const hideT = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const stop = () => hideT.current && clearTimeout(hideT.current);
  const close = React.useCallback(() => setOpen(null), []);
  const later = React.useCallback(() => {
    if (hideT.current) clearTimeout(hideT.current);
    hideT.current = setTimeout(() => setOpen(null), 220);
  }, []);
  React.useEffect(() => {
    open?.el.setAttribute("data-open", "");
    return () => open?.el.removeAttribute("data-open");
  }, [open]);

  const bind: TermBind = React.useCallback(
    (root, toViewport, blocks, skip) => {
      if (!terms.length) return () => {};
      const d = root.ownerDocument;
      if (!d.getElementById("term-css")) {
        const st = d.createElement("style");
        st.id = "term-css";
        st.textContent = TERM_CSS;
        d.head.appendChild(st);
      }
      // An entry never links its own name (the Blinded card mentioning "blinded").
      linkTerms(root, skip ? terms.filter((t) => t.name.toLowerCase() !== skip.toLowerCase()) : terms, blocks);
      const byName = new Map<string, Term>();
      for (const t of terms) if (!byName.has(t.name)) byName.set(t.name, t);
      const show = (el: HTMLElement) => {
        const t = byName.get(el.dataset.term ?? "");
        if (!t) return;
        if (hideT.current) clearTimeout(hideT.current);
        setOpen({ t, box: toViewport(el.getBoundingClientRect()), el });
      };
      const term = (e: Event) => (e.target as Element | null)?.closest?.(".term") as HTMLElement | null;
      const over = (e: PointerEvent) => {
        if (e.pointerType === "touch") return;
        const el = term(e);
        if (el) show(el);
      };
      const out = (e: PointerEvent) => term(e) && e.pointerType !== "touch" && later();
      const click = (e: MouseEvent) => {
        const el = term(e);
        if (el) {
          e.preventDefault();
          e.stopPropagation();
          show(el);
        } else setOpen(null);
      };
      const key = (e: KeyboardEvent) => {
        const el = term(e);
        if (el && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          show(el);
        }
        if (e.key === "Escape") setOpen(null);
      };
      const focus = (e: FocusEvent) => {
        const el = term(e);
        if (el) show(el);
      };
      const r = root as HTMLElement;
      r.addEventListener("pointerover", over);
      r.addEventListener("pointerout", out);
      r.addEventListener("click", click, true);
      r.addEventListener("keydown", key);
      r.addEventListener("focusin", focus);
      const scroll = () => setOpen(null);
      root.ownerDocument.defaultView?.addEventListener("scroll", scroll, true);
      return () => {
        r.removeEventListener("pointerover", over);
        r.removeEventListener("pointerout", out);
        r.removeEventListener("click", click, true);
        r.removeEventListener("keydown", key);
        r.removeEventListener("focusin", focus);
        root.ownerDocument.defaultView?.removeEventListener("scroll", scroll, true);
      };
    },
    [terms, later],
  );

  // A tap or click anywhere else, a scroll or Escape closes it.
  React.useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => !(e.target as Element).closest?.("[data-term-card]") && e.target !== open.el && setOpen(null);
    const key = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
    const scroll = (e: Event) => !(e.target as Element).closest?.("[data-term-card]") && setOpen(null);
    document.addEventListener("pointerdown", down);
    document.addEventListener("keydown", key);
    document.addEventListener("scroll", scroll, true);
    return () => {
      document.removeEventListener("pointerdown", down);
      document.removeEventListener("keydown", key);
      document.removeEventListener("scroll", scroll, true);
    };
  }, [open]);

  const popover = open ? <TermCard t={open.t} box={open.box} onEnter={stop} onLeave={later} onOpen={onOpen && (() => (setOpen(null), onOpen(open.t)))} /> : null;
  return { terms, bind, popover, close };
}

function TermCard({ t, box, onEnter, onLeave, onOpen }: { t: Term; box: Box; onEnter: () => void; onLeave: () => void; onOpen?: () => void }) {
  const vw = typeof window === "undefined" ? 1024 : window.innerWidth;
  const vh = typeof window === "undefined" ? 768 : window.innerHeight;
  const w = Math.min(320, vw - 16);
  const left = Math.max(8, Math.min(box.left + box.width / 2 - w / 2, vw - w - 8));
  const below = box.bottom + 8;
  const room = vh - below;
  const style: React.CSSProperties = room > 180 ? { top: below } : { bottom: vh - box.top + 8 };
  return (
    <div
      data-term-card
      role="tooltip"
      onPointerEnter={onEnter}
      onPointerLeave={onLeave}
      className="fixed z-[60] rounded-lg border border-border bg-popover p-3 text-popover-foreground shadow-[0_12px_32px_-8px_rgb(0_0_0/0.3)]"
      style={{ left, width: w, ...style }}
    >
      <div className="flex items-baseline justify-between gap-2">
        <p className="text-[14px] font-semibold">{t.name}</p>
        <p className="shrink-0 text-[11.5px] text-muted-foreground">{t.meta}</p>
      </div>
      <p className="mt-1 whitespace-pre-line text-[13px] leading-snug text-muted-foreground">{t.text}</p>
      {onOpen && (
        <button type="button" onClick={onOpen} className="mt-2 inline-flex items-center gap-1 text-[12.5px] font-medium text-foreground underline-offset-2 hover:underline">
          Open in Library <ArrowUpRight className="size-3.5" />
        </button>
      )}
    </div>
  );
}
