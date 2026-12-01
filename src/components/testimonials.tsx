"use client";

import * as React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { TESTIMONIALS } from "@/lib/content";

/**
 * Playtest quotes as one swipe row on every screen, with dots below.
 * Phones: one card plus a peek. Tablet and up: three in view, with arrows on each side
 * (trackpads can swipe too). One dot per stop: six on phones, four with three in view.
 */
export function Testimonials() {
  const row = React.useRef<HTMLUListElement>(null);
  const [state, setState] = React.useState({ active: 0, stops: TESTIMONIALS.length });

  /** Distance from one card to the next. */
  const stepSize = () => {
    const el = row.current;
    const card = el?.children[0] as HTMLElement | undefined;
    if (!el || !card) return 0;
    return card.offsetWidth + (parseFloat(getComputedStyle(el).columnGap) || 0);
  };

  const measure = React.useCallback(() => {
    const el = row.current;
    const step = stepSize();
    if (!el || !step) return;
    const perView = Math.max(1, Math.round(el.clientWidth / step));
    const stops = TESTIMONIALS.length - perView + 1;
    const atEnd = el.scrollLeft + el.clientWidth > el.scrollWidth - 4;
    const active = atEnd ? stops - 1 : Math.min(stops - 1, Math.round(el.scrollLeft / step));
    setState((s) => (s.active === active && s.stops === stops ? s : { active, stops }));
  }, []);

  React.useEffect(() => {
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [measure]);

  const go = (i: number) => row.current?.scrollTo({ left: i * stepSize(), behavior: "smooth" });
  const { active, stops } = state;

  if (TESTIMONIALS.length === 0) return null;
  return (
    <div className="flex flex-col gap-4">
      <div className="relative">
        <ul
          ref={row}
          onScroll={measure}
          className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 pb-1 [scrollbar-width:none] md:mx-0 md:scroll-px-0 md:gap-5 md:px-0"
        >
          {TESTIMONIALS.map((t) => (
            <li key={t.quote} className="flex w-[85%] shrink-0 snap-center flex-col gap-5 rounded-lg border bg-card p-6 md:w-[calc((100%-2.5rem)/3)] md:snap-start md:p-7">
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
          ))}
        </ul>
        {/* Arrows on each side, vertically centred. They overlap the card edge, and sit half outside where the margin allows. */}
        {([[-1, ChevronLeft, "Previous quote", active === 0, "left-2 xl:left-0 xl:-translate-x-1/2"], [1, ChevronRight, "Next quote", active >= stops - 1, "right-2 xl:right-0 xl:translate-x-1/2"]] as const).map(([dir, Icon, label, off, pos]) => (
          <button
            key={label}
            type="button"
            onClick={() => go(active + dir)}
            disabled={off}
            aria-label={label}
            className={cn("absolute top-1/2 z-10 hidden size-11 -translate-y-1/2 place-items-center rounded-full border bg-card shadow-md transition-[opacity,border-color] hover:border-foreground disabled:pointer-events-none disabled:opacity-0 md:grid", pos)}
          >
            <Icon className="size-5" />
          </button>
        ))}
      </div>
      <div className="flex justify-center gap-2">
        {Array.from({ length: stops }, (_, i) => (
          <button
            key={i}
            type="button"
            onClick={() => go(i)}
            aria-label={`Go to quote ${i + 1}`}
            aria-current={active === i}
            className={cn("size-2 rounded-full", active === i ? "bg-primary" : "bg-foreground/25")}
          />
        ))}
      </div>
    </div>
  );
}
