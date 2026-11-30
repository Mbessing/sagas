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

/** Each tier has its own look: Core plain, Deluxe in red, Collector's in bone. Only the frame, tint and button fill change. */
const LOOK = [
  { cell: "", btn: "border-foreground bg-transparent text-foreground hover:brightness-100 hover:bg-foreground hover:text-background" },
  { cell: "bg-primary/[0.06]", btn: "border-primary bg-primary text-primary-foreground" },
  { cell: "bg-foreground/[0.06]", btn: "border-foreground bg-foreground text-background" },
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

function PickTab({ className }: { className?: string }) {
  return <span className={cn("label absolute top-0 bg-primary px-2.5 py-1 text-[0.6rem] text-primary-foreground", className)}>Our pick</span>;
}

function TierPrice({ i }: { i: number }) {
  const t = TIERS[i];
  return (
    <div className="flex flex-col gap-1">
      <span className="display text-4xl leading-none tabular-nums"><Price dkk={t.earlyBird} /></span>
      <span className="text-xs opacity-70">Early bird, save <Saving from={t.price} to={t.earlyBird} /></span>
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
  /** Deluxe framed in red, Collector's in bone, so each column reads as one piece. */
  const edge = (i: number) => ["", "border-x-2 border-l-primary border-r-primary", "border-x-2 border-l-foreground border-r-foreground"][i];
  const top = ["border-t-2 border-t-transparent", "border-t-2 border-t-primary", "border-t-2 border-t-foreground"];
  const bottom = ["border-b-2 border-b-transparent", "border-b-2 border-b-primary", "border-b-2 border-b-foreground"];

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
        <div role="tabpanel" className={cn("surface flex flex-col overflow-hidden", active === PICK && "border-2 border-primary", active === 2 && "border-2 border-foreground")}>
          <div className={cn("relative px-4 pt-9 pb-4", LOOK[active].cell)}>
            {active === PICK && <PickTab className="left-4" />}
            <span className="display text-2xl leading-none">{TIERS[active].name}</span>
            <p className="mt-2 text-sm text-muted-foreground">{TIERS[active].desc}</p>
          </div>
          <dl className={LOOK[active].cell}>
            {ROWS.map((row) => (
              <div key={row[0]} className="grid grid-cols-[7rem_1fr] gap-3 border-t px-4 py-2.5">
                <dt className="label text-[0.7rem] text-muted-foreground">{row[0]}</dt>
                <dd className="text-sm">{row[active + 1]}</dd>
              </div>
            ))}
          </dl>
          <div className={cn("flex flex-col gap-4 border-t-2 border-t-foreground/40 p-4", LOOK[active].cell)}>
            <TierPrice i={active} />
            <TierButton i={active} />
          </div>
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
                <th key={t.name} scope="col" className={cn("relative px-5 pt-10 pb-5 text-left align-top font-normal", LOOK[i].cell, edge(i), top[i])}>
                  {i === PICK && <PickTab className="left-5" />}
                  <span className="display block text-2xl leading-none">{t.name}</span>
                  <p className="mt-2 max-w-[30ch] text-sm text-muted-foreground">{t.desc}</p>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ROWS.map((row) => (
              <tr key={row[0]}>
                <th scope="row" className="label border-t border-r px-5 py-3 text-xs font-normal text-muted-foreground">{row[0]}</th>
                {[0, 1, 2].map((i) => (
                  <td
                    key={i}
                    className={cn("border-t px-5 py-3", LOOK[i].cell, edge(i))}
                  >
                    {row[i + 1]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row" className="label border-t-2 border-t-foreground/40 border-r px-5 py-5 align-top text-xs font-normal text-foreground">Price</th>
              {[0, 1, 2].map((i) => (
                <td key={i} className={cn("border-t-2 border-t-foreground/40 px-5 pt-5 pb-3 align-top", LOOK[i].cell, edge(i))}>
                  <TierPrice i={i} />
                </td>
              ))}
            </tr>
            <tr>
              <td className="border-r" />
              {[0, 1, 2].map((i) => (
                <td key={i} className={cn("px-5 pt-3 pb-5", LOOK[i].cell, edge(i), bottom[i])}>
                  <TierButton i={i} />
                </td>
              ))}
            </tr>
          </tfoot>
        </table>
      </div>
      <p className="text-sm text-muted-foreground">No payment now. One email when the Kickstarter opens.</p>
    </div>
  );
}
