"use client";

import * as React from "react";
import { Dices, ScrollText } from "lucide-react";
import { cn } from "@/lib/utils";
import { TESTIMONIALS } from "@/lib/content";

/**
 * Playtest quotes. Phones: a swipe row (snap, next card peeks in) with dots below.
 * Tablet and up: a grid, three across.
 */
export function Testimonials() {
  const row = React.useRef<HTMLUListElement>(null);
  const [active, setActive] = React.useState(0);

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
  }, []);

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
        className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-1 [scrollbar-width:none] md:mx-0 md:grid md:grid-cols-3 md:gap-5 md:overflow-visible md:px-0 md:pb-0"
      >
        {TESTIMONIALS.map((t) => (
          <li key={t.quote} className="flex w-[85%] shrink-0 snap-center flex-col gap-5 rounded-lg border bg-card p-6 md:w-auto md:p-7">
            <p className="text-[1.05rem] leading-relaxed">{t.quote}</p>
            <div className="mt-auto flex items-center gap-3">
              <span className="grid size-11 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground" aria-hidden>
                {t.role === "dm" ? <ScrollText className="size-5" /> : <Dices className="size-5" />}
              </span>
              <div className="flex flex-col">
                <span className="label text-sm">{t.who}</span>
                <span className="label text-xs text-muted-foreground">{t.context}</span>
              </div>
            </div>
          </li>
        ))}
      </ul>
      {/* Dots: phones only. */}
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
    </div>
  );
}
