"use client";

import * as React from "react";
import { Star } from "lucide-react";
import { HERO_LINE } from "@/lib/site";
import { Staged } from "./staged";
import { BonusCountdown, CampaignCountdown, KsPhase } from "./ks-phase";

/** A small red pill above the hero headline. No icon: the hero's point row already has icons. */
const PILL = "label inline-flex w-fit items-center gap-2 rounded-full bg-primary/10 px-3 py-1.5 text-xs text-primary";

function Rating() {
  const r = HERO_LINE.rating;
  const body = (
    <>
      <span className="flex gap-0.5" aria-hidden>
        {[0, 1, 2, 3, 4].map((i) => <Star key={i} className="size-3 fill-current" />)}
      </span>
      <span>{r.score} on {r.source}</span>
    </>
  );
  return r.url ? <a href={r.url} target="_blank" rel="noopener" className={`${PILL} hover:bg-primary/15`}>{body}</a> : <p className={PILL}>{body}</p>;
}

/** The pill above the hero headline: launch year, live 48-hour bonus or campaign countdown, or shop rating. */
export function HeroLine() {
  return (
    <Staged
      pre={<p className={PILL}>{HERO_LINE.prelaunch}</p>}
      ks={<p className={PILL}><span><KsPhase bonus={<BonusCountdown />} after={<CampaignCountdown />} /></span></p>}
      shop={<Rating />}
    />
  );
}
