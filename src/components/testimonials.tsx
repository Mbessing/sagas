"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { TESTIMONIALS, type Testimonial } from "@/lib/content";

const N = TESTIMONIALS.length;
/** Copies of the first cards after the last one, so the row can glide past the end and wrap without a jump. */
const CLONES = Math.min(3, N);
const ITEMS = [...TESTIMONIALS, ...TESTIMONIALS.slice(0, CLONES)];
const AUTO_MS = 5000;

function Card({ t, clone }: { t: Testimonial; clone?: boolean }) {
  return (
    <li aria-hidden={clone || undefined} className="flex w-[85%] shrink-0 snap-center flex-col gap-5 rounded-lg border bg-card p-6 select-none md:w-[calc((100%-2.5rem)/3)] md:snap-start md:p-7">
      <p className="text-[1.05rem] leading-relaxed">{t.quote}</p>
      <div className="mt-auto flex items-center gap-3">
        <span className="label grid size-11 shrink-0 place-items-center rounded-full bg-primary text-lg text-primary-foreground" aria-hidden>
          {t.name[0]}
        </span>
        <div className="flex flex-col">
          <span className="label text-sm">{t.name}</span>
          <span className="label text-xs text-muted-foreground">{t.role === "dm" ? "DM" : "Player"}, {t.game}</span>
        </div>
      </div>
    </li>
  );
}

/**
 * Customer reviews (shop stage) as one endless row on every screen, with one dot per quote below.
 * It moves on by itself every 5 seconds and wraps from the last quote back to the first.
 * Swipe on phones and trackpads, drag with a mouse. It pauses while hovered, touched or
 * focused, when it is off screen, and never auto-moves for people who prefer reduced motion.
 */
export function Testimonials() {
  const row = React.useRef<HTMLUListElement>(null);
  const [active, setActive] = React.useState(0);
  const paused = React.useRef(false);
  const visible = React.useRef(false);
  const drag = React.useRef<{ x: number; left: number; moved: boolean } | null>(null);

  const step = () => {
    const el = row.current;
    const card = el?.children[0] as HTMLElement | undefined;
    if (!el || !card) return 0;
    return card.offsetWidth + (parseFloat(getComputedStyle(el).columnGap) || 0);
  };
  const index = () => {
    const el = row.current, s = step();
    return el && s ? Math.round(el.scrollLeft / s) : 0;
  };
  const go = (i: number, smooth = true) => row.current?.scrollTo({ left: i * step(), behavior: smooth ? "smooth" : "instant" });

  /** Once the row comes to rest on a copy, jump back to the real card: it looks identical, so the loop is seamless. */
  const settle = React.useCallback(() => {
    if (drag.current) return;
    const i = index();
    if (i >= N) go(i - N, false);
  }, []);

  const onScroll = () => {
    setActive(index() % N);
    if (!("onscrollend" in window)) {
      clearTimeout(settleTimer.current);
      settleTimer.current = setTimeout(settle, 150);
    }
  };
  const settleTimer = React.useRef<ReturnType<typeof setTimeout>>(undefined);

  React.useEffect(() => {
    const el = row.current;
    if (!el) return;
    el.addEventListener("scrollend", settle);
    const io = new IntersectionObserver(([e]) => { visible.current = e.isIntersecting; }, { threshold: 0.4 });
    io.observe(el);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const timer = setInterval(() => {
      if (reduce.matches || paused.current || !visible.current || document.hidden) return;
      go(index() + 1);
    }, AUTO_MS);
    return () => { el.removeEventListener("scrollend", settle); io.disconnect(); clearInterval(timer); };
  }, [settle]);

  /** Mouse drag (touch and trackpads scroll natively). Snapping is off while dragging, then it settles on the nearest card. */
  const onPointerDown = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" || !row.current) return;
    drag.current = { x: e.clientX, left: row.current.scrollLeft, moved: false };
    row.current.style.scrollSnapType = "none";
    row.current.setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current, el = row.current;
    if (!d || !el) return;
    const dx = e.clientX - d.x;
    if (Math.abs(dx) > 4) d.moved = true;
    el.scrollLeft = d.left - dx;
  };
  const endDrag = () => {
    const d = drag.current, el = row.current;
    if (!d || !el) return;
    drag.current = null;
    const target = index();
    go(target);
    setTimeout(() => { el.style.scrollSnapType = ""; }, 400);
  };

  if (N === 0) return null;
  return (
    <div
      className="flex flex-col gap-4"
      onMouseEnter={() => { paused.current = true; }}
      onMouseLeave={() => { paused.current = false; endDrag(); }}
      onTouchStart={() => { paused.current = true; }}
      onTouchEnd={() => { setTimeout(() => { paused.current = false; }, AUTO_MS); }}
      onFocusCapture={() => { paused.current = true; }}
      onBlurCapture={() => { paused.current = false; }}
    >
      <ul
        ref={row}
        onScroll={onScroll}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onClickCapture={(e) => { if (drag.current?.moved) e.preventDefault(); }}
        aria-roledescription="carousel"
        className="-mx-4 flex cursor-grab snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 pb-1 [scrollbar-width:none] active:cursor-grabbing md:mx-0 md:scroll-px-0 md:gap-5 md:px-0"
      >
        {ITEMS.map((t, i) => <Card key={i} t={t} clone={i >= N} />)}
      </ul>
      <div className="flex justify-center">
        {TESTIMONIALS.map((t, i) => (
          <button
            key={t.quote}
            type="button"
            onClick={() => go(i)}
            aria-label={`Go to quote ${i + 1} of ${N}`}
            aria-current={active === i}
            className="group grid size-6 place-items-center"
          >
            <span className={cn("size-2 rounded-full transition-colors", active === i ? "bg-primary" : "bg-foreground/25 group-hover:bg-foreground/50")} />
          </button>
        ))}
      </div>
    </div>
  );
}
