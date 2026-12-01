"use client";

import * as React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { TESTIMONIALS } from "@/lib/content";

/**
 * Playtest quotes as one swipe row on every screen. Phones: one card plus a peek, dots below.
 * Tablet and up: three cards in view, arrows and dots below (trackpads can swipe too).
 */
export function Testimonials() {
  const row = React.useRef<HTMLUListElement>(null);
  const [active, setActive] = React.useState(0);
  const [edge, setEdge] = React.useState({ start: true, end: false });

  const onScroll = React.useCallback(() => {
    const el = row.current;
    if (!el) return;
    const cards = Array.from(el.children) as HTMLElement[];
    const mid = el.scrollLeft + el.clientWidth / 2;
    let best = 0;
    cards.forEach((c, i) => {
      if (Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid) < Math.abs(cards[best].offsetLeft + cards[best].offsetWidth / 2 - mid)) best = i;
    });
    setActive(best);
    setEdge({ start: el.scrollLeft < 4, end: el.scrollLeft + el.clientWidth > el.scrollWidth - 4 });
  }, []);
  React.useEffect(onScroll, [onScroll]);

  /** Arrows move by one card. */
  const step = (dir: 1 | -1) => {
    const el = row.current;
    const card = el?.children[0] as HTMLElement | undefined;
    if (!el || !card) return;
    const gap = parseFloat(getComputedStyle(el).columnGap) || 0;
    el.scrollBy({ left: dir * (card.offsetWidth + gap), behavior: "smooth" });
  };

  const go = (i: number) => {
    const card = row.current?.children[i] as HTMLElement | undefined;
    card?.scrollIntoView({ inline: "center", block: "nearest" });
  };

  if (TESTIMONIALS.length === 0) return null;
  return (
    <div className="flex flex-col gap-4">
      <ul
        ref={row}
        onScroll={onScroll}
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
      <div className="flex items-center justify-center gap-4 md:justify-end">
        <div className="flex justify-center gap-2 md:hidden">
          {TESTIMONIALS.map((t, i) => (
            <button
              key={t.quote}
              type="button"
              onClick={() => go(i)}
              aria-label={`Quote ${i + 1} of ${TESTIMONIALS.length}`}
              aria-current={active === i}
              className={cn("size-2 rounded-full", active === i ? "bg-primary" : "bg-foreground/25")}
            />
          ))}
        </div>
        <div className="hidden gap-2 md:flex">
          {([[-1, ChevronLeft, "Previous quotes", edge.start], [1, ChevronRight, "Next quotes", edge.end]] as const).map(([dir, Icon, label, off]) => (
            <button
              key={label}
              type="button"
              onClick={() => step(dir)}
              disabled={off}
              aria-label={label}
              className="grid size-11 place-items-center rounded-full border bg-card transition-colors hover:border-foreground disabled:opacity-35 disabled:hover:border-border"
            >
              <Icon className="size-5" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
