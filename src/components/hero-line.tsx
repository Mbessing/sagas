"use client";

import * as React from "react";
import { Star } from "lucide-react";
import { HERO_LINE } from "@/lib/site";
import { Staged } from "./staged";

/** A small red pill above the hero headline. No icon: the hero's point row already has icons. */
const PILL = "label inline-flex w-fit items-center gap-2 rounded-full bg-primary/10 px-3 py-1.5 text-xs text-primary";

const pad = (n: number) => String(n).padStart(2, "0");

/** Live early-bird countdown, ticking every second. Days while 2 or more are left. */
function Countdown() {
  const end = HERO_LINE.earlyBirdEndsAt ? Date.parse(HERO_LINE.earlyBirdEndsAt) : null;
  const [left, setLeft] = React.useState<number | null>(null);
  React.useEffect(() => {
    if (end === null) return;
    const tick = () => setLeft(Math.max(0, end - Date.now()));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [end]);
  if (end === null || left === 0) return <>Live on Kickstarter now</>;
  if (left === null) return <>Early bird ends soon</>;
  const s = Math.floor(left / 1000);
  const d = Math.floor(s / 86400);
  const h = Math.floor(s / 3600);
  const text = d >= 2 ? `${d} days ${h % 24} h` : `${h} h ${pad(Math.floor((s % 3600) / 60))} m ${pad(s % 60)} s`;
  return <>Early bird ends in <span className="tabular-nums">{text}</span></>;
}

function Rating() {
  const r = HERO_LINE.rating;
  const body = (
    <>
      <span className="flex gap-0.5" aria-hidden>
        {[0, 1, 2, 3, 4].map((i) => <Star key={i} className="size-3 fill-current" />)}
      </span>
      <span>{r.score} on {r.source} · {r.count} reviews</span>
    </>
  );
  return r.url ? <a href={r.url} target="_blank" rel="noopener" className={`${PILL} hover:bg-primary/15`}>{body}</a> : <p className={PILL}>{body}</p>;
}

/** The pill above the hero headline: launch year, live early-bird countdown or shop rating. */
export function HeroLine() {
  return (
    <Staged
      pre={<p className={PILL}>{HERO_LINE.prelaunch}</p>}
      ks={<p className={PILL}><span><Countdown /></span></p>}
      shop={<Rating />}
    />
  );
}
