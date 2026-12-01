"use client";

import * as React from "react";
import { CalendarClock, Clock, Star } from "lucide-react";
import { HERO_LINE } from "@/lib/site";
import { Staged } from "./staged";

const LINE = "label flex items-center gap-2 text-xs text-muted-foreground";

/** Time left until the early bird ends: days while there are 2 or more, then hours and minutes. */
function Countdown() {
  const [left, setLeft] = React.useState<number | null>(null);
  React.useEffect(() => {
    // PLACEHOLDER demo: with no end time set, count down 36 hours from when the page opens.
    const end = HERO_LINE.earlyBirdEndsAt ? Date.parse(HERO_LINE.earlyBirdEndsAt) : Date.now() + 36 * 3600e3;
    const tick = () => setLeft(Math.max(0, end - Date.now()));
    tick();
    const id = setInterval(tick, 30e3);
    return () => clearInterval(id);
  }, []);
  if (left === null) return <>Live on Kickstarter now</>;
  if (left === 0) return <>Live on Kickstarter now</>;
  const h = Math.floor(left / 3600e3);
  const m = Math.floor((left % 3600e3) / 60e3);
  const text = h >= 48 ? `${Math.floor(h / 24)} days` : `${h} h ${String(m).padStart(2, "0")} m`;
  return <>Live on Kickstarter · early bird ends in <span className="tabular-nums">{text}</span></>;
}

function Rating() {
  const r = HERO_LINE.rating;
  const body = (
    <>
      <span className="flex gap-0.5 text-primary" aria-hidden>
        {[0, 1, 2, 3, 4].map((i) => <Star key={i} className="size-3.5 fill-current" />)}
      </span>
      <span>
        {r.score} on {r.source} · {r.count} reviews
      </span>
    </>
  );
  return r.url ? <a href={r.url} target="_blank" rel="noopener" className={`${LINE} hover:text-foreground`}>{body}</a> : <p className={LINE}>{body}</p>;
}

/** The small line above the hero headline: launch date, Kickstarter countdown or shop rating. */
export function HeroLine() {
  return (
    <Staged
      pre={<p className={LINE}><CalendarClock className="size-3.5 text-primary" aria-hidden />{HERO_LINE.prelaunch}</p>}
      ks={<p className={LINE}><Clock className="size-3.5 text-primary" aria-hidden /><Countdown /></p>}
      shop={<Rating />}
    />
  );
}
