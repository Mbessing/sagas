"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { notifyHref, SITE } from "@/lib/site";
import { Button } from "./ui/button";
import { Price, Saving } from "./price";
import { Crown, Gem, Package, type LucideIcon } from "lucide-react";
import { setTierPick } from "@/lib/tier-pick";

/** Box tiers for the Kickstarter. Same parts in every box; each tier makes them finer. Prices in DKK incl. VAT. */
const TIERS = [
  { id: "core", name: "Core", price: 599, earlyBird: 499, tagline: "Play it tonight", Icon: Package },
  { id: "deluxe", name: "Deluxe", price: 899, earlyBird: 799, tagline: "Built for the table", Icon: Gem },
  { id: "collectors", name: "Collector's", price: 1399, earlyBird: 1199, tagline: "Made to keep", Icon: Crown },
] as const satisfies readonly { Icon: LucideIcon; [k: string]: unknown }[];

/** The tier we point most people to. */
const PICK = 1;

/** Each tier has its own look: Core plain, Deluxe in red, Collector's in solid bone. */
const LOOK = [
  { head: "", cell: "", button: "outline" as const, btn: "" },
  { head: "bg-primary/[0.08]", cell: "bg-primary/[0.06]", button: "default" as const, btn: "" },
  { head: "bg-foreground text-background", cell: "bg-foreground/[0.07]", button: "default" as const, btn: "bg-background text-foreground hover:brightness-100 hover:bg-background/85" },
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

/** Icon, name, price, button. Shared by the phone card and the desktop column head. */
function TierHead({ i }: { i: number }) {
  const t = TIERS[i];
  return (
    <div className="flex h-full flex-col gap-3">
      <div className="flex items-start justify-between gap-2">
        <span className={cn("grid size-11 place-items-center border-2 border-current", i === PICK && "text-primary")}><t.Icon className="size-5" strokeWidth={1.75} aria-hidden /></span>
        {i === PICK && <span className="label bg-primary px-2 py-1 text-[0.6rem] text-primary-foreground">Our pick</span>}
      </div>
      <div className="flex flex-col">
        <span className="display text-3xl">{t.name}</span>
        <span className="text-sm opacity-70">{t.tagline}</span>
      </div>
      <div className="mt-auto flex flex-col gap-1">
        <span className="flex items-baseline gap-2 whitespace-nowrap">
          <span className="display text-3xl tabular-nums"><Price dkk={t.earlyBird} /></span>
          <s className="text-sm opacity-60"><Price dkk={t.price} /></s>
        </span>
        <span className="label text-[0.65rem] text-primary">Early bird · save <Saving from={t.price} to={t.earlyBird} /></span>
      </div>
      <Button asChild variant={LOOK[i].button} className={cn("w-full", LOOK[i].btn)}>
        <a href={notifyHref} onClick={() => setTierPick(t.id)}>{SITE.kickstarterUrl ? `Back ${t.name}` : "Get the early bird"}</a>
      </Button>
    </div>
  );
}

/** Desktop: one comparison table. Phones: pick a tier, see its card. */
export function TierTable() {
  const [active, setActive] = React.useState(PICK);
  /** Deluxe framed in red, Collector's in bone, so each column reads as one piece. */
  const edge = (i: number) => ["", "border-x-2 border-l-primary border-r-primary", "border-x-2 border-l-foreground border-r-foreground"][i];
  const top = ["", "border-t-2 border-t-primary", "border-t-2 border-t-foreground"];
  const bottom = ["", "border-b-2 border-b-primary", "border-b-2 border-b-foreground"];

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
      <div className="surface hidden overflow-hidden bg-card md:block">
        <table className="w-full table-fixed border-collapse text-left text-sm">
          <caption className="sr-only">What each box tier contains</caption>
          <colgroup>
            <col className="w-[15%]" />
            <col className="w-[28.33%]" />
            <col className="w-[28.33%]" />
            <col className="w-[28.33%]" />
          </colgroup>
          <thead>
            <tr>
              <td className="border-r" />
              {TIERS.map((t, i) => (
                <th key={t.name} scope="col" className={cn("p-5 align-top font-normal", LOOK[i].head, edge(i), top[i])}>
                  <TierHead i={i} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ROWS.map((row, r) => (
              <tr key={row[0]}>
                <th scope="row" className="label border-t border-r px-5 py-3 text-xs font-normal text-muted-foreground">{row[0]}</th>
                {[0, 1, 2].map((i) => (
                  <td
                    key={i}
                    className={cn("border-t px-5 py-3", LOOK[i].cell, edge(i), r === ROWS.length - 1 && bottom[i])}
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
