"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { notifyHref, SITE } from "@/lib/site";
import { Button } from "./ui/button";
import { Price, Saving } from "./price";

/** Box tiers for the Kickstarter. Same parts in every box; each tier makes them finer. Prices in DKK incl. VAT. */
const TIERS = [
  { name: "Core", price: 599, earlyBird: 499, tagline: "Play it tonight" },
  { name: "Deluxe", price: 899, earlyBird: 799, tagline: "Built for the table" },
  { name: "Collector's", price: 1399, earlyBird: 1199, tagline: "Made to keep" },
] as const;

/** The tier we point most people to. */
const PICK = 1;

/** Each tier has its own look: Core plain, Deluxe in red, Collector's in solid bone. */
const LOOK = [
  { head: "", cell: "", button: "outline" as const, btn: "" },
  { head: "bg-primary/[0.08]", cell: "bg-primary/[0.06]", button: "default" as const, btn: "" },
  { head: "bg-foreground text-background", cell: "bg-foreground/[0.05]", button: "default" as const, btn: "bg-background text-foreground hover:brightness-100 hover:bg-background/85" },
];

const ROWS: [string, string, string, string][] = [
  ["Box", "Printed mailer", "Lid and base, foil", "Magnetic book box"],
  ["DM's manual", "Stapled, 48 pp", "Softcover, 64 pp", "Hardcover, 64 pp"],
  ["DM screen", "3 panels", "4 panels, linen", "4 panels, linen + foil"],
  ["Region map", "Paper", "Heavy paper, two-sided", "Cloth"],
  ["3 battle maps", "Folded paper", "Folding boards", "Linen boards"],
  ["Tokens", "Cardboard", "Cardboard + stands", "Acrylic heroes"],
  ["6 characters", "Paper", "Heavy paper", "Board"],
  ["Dice", "Solid colour", "Marbled", "Resin, engraved"],
  ["Dice bag", "Plastic", "Cotton", "Velvet, embroidered"],
  ["Insert", "Card divider", "Dice well", "Moulded tray"],
];

/** Line drawings of each box: mailer, lid and base, magnetic book box. */
function BoxArt({ tier, className }: { tier: number; className?: string }) {
  const ink = { stroke: "currentColor", strokeWidth: 2, fill: "none", strokeLinejoin: "round" as const };
  const foil = { fill: "var(--primary)" };
  return (
    <svg viewBox="0 0 120 80" className={cn("h-14 w-auto", className)} aria-hidden>
      {tier === 0 && (
        <g>
          <path d="M20 30 L60 20 L100 30 L60 40Z" {...ink} />
          <path d="M20 30 V62 L60 72 V40" {...ink} />
          <path d="M100 30 V62 L60 72" {...ink} />
          <path d="M28 38 L52 44" {...ink} strokeDasharray="3 3" strokeWidth={1.5} />
        </g>
      )}
      {tier === 1 && (
        <g>
          <path d="M18 34 L60 22 L102 34 L60 46Z" {...ink} />
          <path d="M18 34 V48 L60 60 V46" {...ink} />
          <path d="M102 34 V48 L60 60" {...ink} />
          <path d="M22 49 V60 L60 71 L98 60 V49" {...ink} />
          <path d="M44 32 L60 28 L76 32 L60 36Z" style={foil} />
        </g>
      )}
      {tier === 2 && (
        <g>
          <path d="M24 24 L72 14 L104 26 L56 36Z" {...ink} />
          <path d="M24 24 V60 L56 72 V36" {...ink} />
          <path d="M104 26 V62 L56 72" {...ink} />
          <path d="M28 26 V61" {...ink} strokeWidth={1.5} />
          <path d="M58 25 L72 22 L86 27 L72 30Z" style={foil} />
          <circle cx="80" cy="49" r="3" style={foil} />
          <path d="M60 15 L64 14 V4 L60 6Z" style={foil} />
        </g>
      )}
    </svg>
  );
}

/** Box, name, price, button. Shared by the phone card and the desktop column head. */
function TierHead({ i }: { i: number }) {
  const t = TIERS[i];
  return (
    <div className="flex h-full flex-col gap-3">
      <div className="flex items-start justify-between gap-2">
        <BoxArt tier={i} />
        {i === PICK && <span className="label bg-primary px-2 py-1 text-[0.6rem] text-primary-foreground">Our pick</span>}
      </div>
      <div className="flex flex-col">
        <span className="display text-3xl">{t.name}</span>
        <span className="text-sm opacity-70">{t.tagline}</span>
      </div>
      <div className="mt-auto flex flex-wrap items-baseline gap-x-2">
        <span className="display text-3xl tabular-nums"><Price dkk={t.earlyBird} /></span>
        <s className="text-sm opacity-60"><Price dkk={t.price} /></s>
        <span className="label text-[0.6rem] text-primary">Save <Saving from={t.price} to={t.earlyBird} /></span>
      </div>
      <Button asChild variant={LOOK[i].button} className={cn("w-full", LOOK[i].btn)}>
        <a href={notifyHref}>{SITE.kickstarterUrl ? `Back ${t.name}` : "Notify me"}</a>
      </Button>
    </div>
  );
}

/** Desktop: one comparison table. Phones: pick a tier, see its card. */
export function TierTable() {
  const [active, setActive] = React.useState(PICK);
  const edge = (i: number) => (i === PICK ? "border-x-2 border-l-primary border-r-primary" : "");

  return (
    <div className="flex flex-col gap-3">
      {/* Phones */}
      <div className="flex flex-col gap-3 md:hidden">
        <div role="tablist" aria-label="Box tier" className="grid grid-cols-3 border-2 border-foreground">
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
        <div role="tabpanel" className={cn("surface flex flex-col overflow-hidden", active === PICK && "border-2 border-primary")}>
          <div className={cn("p-4", LOOK[active].head)}>
            <TierHead i={active} />
          </div>
          <dl className={LOOK[active].cell}>
            {ROWS.map((row) => (
              <div key={row[0]} className="grid grid-cols-[7rem_1fr] gap-3 border-t px-4 py-2.5">
                <dt className="label text-[0.7rem] text-muted-foreground">{row[0]}</dt>
                <dd className="text-sm">{row[active + 1]}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      {/* Laptop and up */}
      <div className="surface hidden overflow-hidden md:block">
        <table className="w-full table-fixed border-collapse text-left text-sm">
          <caption className="sr-only">What each box tier contains</caption>
          <thead>
            <tr>
              <td className="w-[19%]" />
              {TIERS.map((t, i) => (
                <th key={t.name} scope="col" className={cn("p-5 align-top font-normal", LOOK[i].head, edge(i), i === PICK && "border-t-2 border-t-primary")}>
                  <TierHead i={i} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ROWS.map((row, r) => (
              <tr key={row[0]}>
                <th scope="row" className="label border-t px-5 py-3 text-xs font-normal text-muted-foreground">{row[0]}</th>
                {[0, 1, 2].map((i) => (
                  <td
                    key={i}
                    className={cn("border-t px-5 py-3", LOOK[i].cell, edge(i), i === PICK && r === ROWS.length - 1 && "border-b-2 border-b-primary")}
                  >
                    {row[i + 1]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-sm text-muted-foreground">No payment now. One email when the Kickstarter opens.</p>
    </div>
  );
}
