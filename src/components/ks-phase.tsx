"use client";

import * as React from "react";
import { KICKSTARTER, KS_PHASE_KEY, ksPhaseNow } from "@/lib/site";

/**
 * Renders both Kickstarter phases; CSS on <html data-ks-phase> shows one (globals.css).
 * "bonus" = first 48 hours (coin), "after" = the rest of the campaign. See KICKSTARTER in src/lib/site.ts.
 */
export function KsPhase({ bonus, after, as: Tag = "span" }: { bonus: React.ReactNode; after: React.ReactNode; as?: "span" | "div" }) {
  return (
    <>
      <Tag className="ks-bonus contents">{bonus}</Tag>
      <Tag className="ks-after contents" data-nosnippet="">{after}</Tag>
    </>
  );
}

const pad = (n: number) => String(n).padStart(2, "0");

/** Time left until `end`, ticking every second. null before hydration. */
function useLeft(end: number) {
  const [left, setLeft] = React.useState<number | null>(null);
  React.useEffect(() => {
    const tick = () => {
      const l = Math.max(0, end - Date.now());
      setLeft(l);
      // At the 48-hour mark, flip the page to "after" (unless a phase was picked in the switcher).
      if (l === 0 && end === KICKSTARTER.bonusEndsAt) {
        let picked: string | null = null;
        try {
          picked = localStorage.getItem(KS_PHASE_KEY);
        } catch {}
        if (!picked) document.documentElement.dataset.ksPhase = ksPhaseNow();
      }
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [end]);
  return left;
}

function format(ms: number) {
  const s = Math.floor(ms / 1000);
  const d = Math.floor(s / 86400);
  const h = Math.floor(s / 3600);
  return d >= 2 ? `${d} days ${h % 24} h` : `${h} h ${pad(Math.floor((s % 3600) / 60))} m ${pad(s % 60)} s`;
}

/** "48-hour bonus ends in 23 h 04 m 12 s". */
export function BonusCountdown() {
  const left = useLeft(KICKSTARTER.bonusEndsAt);
  if (left === null) return <>48-hour bonus ends soon</>;
  if (left === 0) return <>Live on Kickstarter now</>;
  return <>48-hour bonus ends in <span className="tabular-nums">{format(left)}</span></>;
}

/** "Campaign ends in 27 days 4 h". */
export function CampaignCountdown() {
  const left = useLeft(KICKSTARTER.endsAt);
  if (left === null) return <>Live on Kickstarter now</>;
  if (left === 0) return <>The campaign has ended</>;
  return <>Campaign ends in <span className="tabular-nums">{format(left)}</span></>;
}

/** "1,284 backers · 245% funded" (PLACEHOLDER numbers in KICKSTARTER.progress). */
export function KsProgress() {
  const p = KICKSTARTER.progress;
  return <>{p.backers.toLocaleString("en-US")} backers · {p.percentFunded}% funded</>;
}
