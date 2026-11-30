"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { notifyHref, SITE } from "@/lib/site";
import { Button } from "./ui/button";
import { Price, Saving } from "./price";
import { setTierPick } from "@/lib/tier-pick";

/** Box tiers for the Kickstarter. Same parts in every box; each tier makes them finer. Prices in DKK incl. VAT. */
const TIERS = [
  { id: "core", name: "Core", price: 599, earlyBird: 499, desc: "Everything you need to run the night. Simple and ready to play." },
  { id: "deluxe", name: "Deluxe", price: 899, earlyBird: 799, desc: "Sturdier pieces for groups who play again and again." },
  { id: "collectors", name: "Collector's", price: 1399, earlyBird: 1199, desc: "The finest version of every part, made to keep on the shelf." },
] as const;

/** The tier we point most people to. */
const PICK = 1;

/** Each tier is a filled card on top (grey, red, bone) with a faint matching tint down its column. */
const LOOK = [
  { head: "bg-muted text-foreground", cell: "bg-muted/40", btn: "border-foreground bg-transparent text-foreground hover:brightness-100 hover:bg-foreground hover:text-background" },
  { head: "bg-primary text-primary-foreground", cell: "bg-primary/[0.07]", btn: "border-primary bg-primary text-primary-foreground" },
  { head: "bg-foreground text-background", cell: "bg-foreground/[0.06]", btn: "border-foreground bg-foreground text-background" },
];

const ROWS: [string, string, string, string][] = [
  ["Box", "Printed mailer", "Lid and base", "Magnetic book box"],
  ["DM's manual", "Stapled, 48 pp", "Softcover, 64 pp", "Hardcover, 64 pp"],
  ["DM screen", "3 panels", "4 panels, linen", "4 panels, foil"],
  ["Region map", "Paper", "Heavy paper", "Cloth"],
  ["3 battle maps", "Folded paper", "Folding boards", "Linen boards"],
  ["Tokens", "Cardboard", "With stands", "Acrylic heroes"],
  ["6 characters", "Paper", "Heavy paper", "Board"],
  ["Dice", "Solid colour", "Marbled", "Resin"],
  ["Dice bag", "Plastic", "Cotton", "Velvet"],
  ["Insert", "Card divider", "Dice well", "Moulded tray"],
];

/** The coloured tier card: name, price and saving, then one line on who it is for. */
function TierCard({ i, className }: { i: number; className?: string }) {
  const t = TIERS[i];
  return (
    <div className={cn("flex h-full flex-col gap-3 p-5 text-left", LOOK[i].head, className)}>
      <span className="label block text-xs">{t.name}</span>
      <div className="flex items-baseline gap-2.5">
        <span className="display text-5xl leading-none tabular-nums"><Price dkk={t.earlyBird} /></span>
        <span className="text-xs opacity-75">save <Saving from={t.price} to={t.earlyBird} /></span>
      </div>
      <p className="text-sm opacity-75">{t.desc}</p>
    </div>
  );
}

function TierButton({ i }: { i: number }) {
  const t = TIERS[i];
  return (
    <Button asChild className={cn("h-12 w-full border-2", LOOK[i].btn)}>
      <a href={notifyHref} onClick={() => setTierPick(t.id)}>{SITE.kickstarterUrl ? `Back ${t.name}` : "Get the early bird"}</a>
    </Button>
  );
}

/** Desktop: one comparison table. Phones: pick a tier, see its card. */
export function TierTable() {
  const [active, setActive] = React.useState(PICK);
  return (
    <div className="flex flex-col gap-3">
      {/* Phones */}
      <div className="flex flex-col gap-3 md:hidden">
        <div role="tablist" aria-label="Box tier" className="grid grid-cols-3 border-2 border-foreground bg-background">
          {TIERS.map((t, i) => (
            <button
              key={t.name}
              role="tab"
              type="button"
              aria-selected={active === i}
              onClick={() => setActive(i)}
              className={cn("label py-3 text-xs transition-colors", active === i ? "bg-foreground text-background" : "hover:bg-muted")}
            >
              {t.name}
            </button>
          ))}
        </div>
        <div role="tabpanel" className="surface flex flex-col overflow-hidden">
          <TierCard i={active} className="p-4" />
          <dl className={LOOK[active].cell}>
            {ROWS.map((row, r) => (
              <div key={row[0]} className={cn("flex flex-col gap-0.5 px-4 py-2", r > 0 && "border-t")}>
                <dt className="label text-[0.6rem] text-muted-foreground">{row[0]}</dt>
                <dd className="text-sm">{row[active + 1]}</dd>
              </div>
            ))}
          </dl>
          <div className={cn("flex flex-col gap-2 border-t px-4 pt-4 pb-3", LOOK[active].cell)}>
            <TierButton i={active} />
            <p className="text-xs text-muted-foreground">Early-bird price on Kickstarter. No payment now.</p>
          </div>
        </div>
      </div>

      {/* Laptop and up: three cards side by side. Subgrid keeps every part on the same line across cards. */}
      <div className="hidden grid-cols-3 grid-rows-[repeat(12,auto)] gap-x-3 md:grid">
        {TIERS.map((t, i) => (
          <section key={t.id} aria-label={`${t.name} box`} className={cn("row-span-12 grid grid-rows-subgrid bg-card")}>
            <TierCard i={i} />
            {ROWS.map((row, r) => (
              <div key={row[0]} className={cn("flex flex-col justify-end gap-0.5 px-5 py-2.5", LOOK[i].cell, r > 0 && "border-t")}>
                {/* Only the first card names the part; the others line up beside it. */}
                {i === 0 ? <span className="label text-[0.6rem] text-muted-foreground">{row[0]}</span> : <span className="sr-only">{row[0]}: </span>}
                <span>{row[i + 1]}</span>
              </div>
            ))}
            <div className={cn("border-t px-5 pt-4 pb-5", LOOK[i].cell)}>
              <TierButton i={i} />
            </div>
          </section>
        ))}
      </div>
      <p className="hidden text-sm text-muted-foreground md:block">Early-bird prices on Kickstarter. No payment now, one email when it opens.</p>
    </div>
  );
}
