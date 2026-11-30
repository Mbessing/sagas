"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { Price } from "./price";

/** Box tiers for the Kickstarter. Same parts in every box; each tier makes them finer. Prices in DKK incl. VAT. */
const TIERS = [
  { name: "Core", price: 599, earlyBird: 499 },
  { name: "Deluxe", price: 899, earlyBird: 799 },
  { name: "Collector's", price: 1399, earlyBird: 1199 },
] as const;

const ROWS: [string, string, string, string][] = [
  ["Box", "Printed cardboard mailer", "Sturdy lid-and-base box, foil title", "Magnetic book-style box, foil and emboss"],
  ["DM's manual", "Stapled, 48 pages", "Softcover book, 64 pages", "Hardcover book, 64 pages"],
  ["DM screen", "3 panels", "4 panels, linen finish", "4 panels, linen and foil"],
  ["Regional map", "Paper poster", "Heavier paper, art on the back", "Printed on cloth"],
  ["3 battle maps", "Paper, folded", "Folding boards", "Folding boards, linen finish"],
  ["Tokens", "Cardboard tokens", "Cardboard tokens with plastic stands", "Plus acrylic heroes and boss"],
  ["Dice", "Solid-colour set", "Marbled, logo on the d20", "Resin, engraved d20"],
  ["Dice bag", "Plastic bag", "Cotton bag, printed logo", "Velvet bag, embroidered logo"],
  ["6 characters", "Paper sheets", "Heavier paper", "Printed on board"],
  ["Insert", "Card divider", "Card insert with dice well", "Moulded tray"],
];

const upgraded = (row: (typeof ROWS)[number], tier: number) => tier > 0 && row[tier + 1] !== row[tier];

function Up() {
  return (
    <span className="label ml-2 inline-flex items-center gap-1 whitespace-nowrap text-[0.65rem] text-primary">
      <span aria-hidden>▲</span>Upgraded
    </span>
  );
}

function TierPrice({ tier, big }: { tier: (typeof TIERS)[number]; big?: boolean }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className={cn("display tabular-nums", big ? "text-3xl" : "text-2xl")}><Price dkk={tier.earlyBird} /></span>
      <span className="label text-[0.65rem] text-muted-foreground">
        Early bird · <s><Price dkk={tier.price} /></s> later
      </span>
    </div>
  );
}

/** Desktop: one comparison table. Phones: pick a tier, see its list. */
export function TierTable() {
  const [active, setActive] = React.useState(1);

  return (
    <>
      {/* Phones */}
      <div className="flex flex-col gap-4 md:hidden">
        <div role="tablist" aria-label="Box tier" className="grid grid-cols-3 border">
          {TIERS.map((t, i) => (
            <button
              key={t.name}
              role="tab"
              type="button"
              aria-selected={active === i}
              onClick={() => setActive(i)}
              className={cn("label py-3 text-xs transition-colors", active === i ? "bg-primary text-primary-foreground" : "hover:bg-muted")}
            >
              {t.name}
            </button>
          ))}
        </div>
        <div role="tabpanel" className="surface flex flex-col">
          <div className="flex items-end justify-between gap-4 border-b p-4">
            <span className="display text-3xl">{TIERS[active].name}</span>
            <TierPrice tier={TIERS[active]} />
          </div>
          <dl className="flex flex-col">
            {ROWS.map((row) => (
              <div key={row[0]} className="grid grid-cols-[7.5rem_1fr] gap-3 border-b px-4 py-3 last:border-b-0">
                <dt className="label text-xs text-muted-foreground">{row[0]}</dt>
                <dd className="text-sm">
                  {row[active + 1]}
                  {upgraded(row, active) && <Up />}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      {/* Laptop and up */}
      <div className="surface hidden overflow-hidden md:block">
        <table className="w-full border-collapse text-left text-sm">
          <caption className="sr-only">What each box tier contains</caption>
          <thead>
            <tr className="border-b">
              <th scope="col" className="w-[19%] p-5 align-bottom"><span className="label text-xs text-muted-foreground">Every box, same parts</span></th>
              {TIERS.map((t, i) => (
                <th key={t.name} scope="col" className={cn("w-[27%] p-5 align-bottom font-normal", i === 2 && "bg-primary/[0.06]")}>
                  <div className="flex flex-col gap-3">
                    <span className="display text-3xl">{t.name}</span>
                    <TierPrice tier={t} big />
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ROWS.map((row) => (
              <tr key={row[0]} className="border-b last:border-b-0">
                <th scope="row" className="label px-5 py-3.5 align-top text-xs font-normal text-muted-foreground">{row[0]}</th>
                {[0, 1, 2].map((i) => (
                  <td key={i} className={cn("px-5 py-3.5 align-top", i === 2 && "bg-primary/[0.06]")}>
                    {row[i + 1]}
                    {upgraded(row, i) && <Up />}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
