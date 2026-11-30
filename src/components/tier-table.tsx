"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { notifyHref, SITE } from "@/lib/site";
import { Button } from "./ui/button";
import { Price, Saving } from "./price";

/** Box tiers for the Kickstarter. Same parts in every box; each tier makes them finer. Prices in DKK incl. VAT. */
const TIERS = [
  { name: "Core", price: 599, earlyBird: 499, forWho: "Play it tonight.", pitch: "Everything you need to run the night, in a printed mailer box." },
  { name: "Deluxe", price: 899, earlyBird: 799, forWho: "Built for the table.", pitch: "A real book, folding boards and tokens that stand up." },
  { name: "Collector's", price: 1399, earlyBird: 1199, forWho: "A shelf piece to keep.", pitch: "Hardcover, a cloth map, acrylic heroes and a magnetic box." },
] as const;

/** The tier we point most people to. */
const PICK = 1;

type Row = [string, string, string, string];

/** The same ten parts, grouped the way you meet them at the table. */
const GROUPS: { name: string; rows: Row[] }[] = [
  {
    name: "For the DM",
    rows: [
      ["DM's manual", "Stapled, 48 pages", "Softcover book, 64 pages", "Hardcover book, 64 pages"],
      ["DM screen", "3 panels", "4 panels, linen finish", "4 panels, linen and foil"],
    ],
  },
  {
    name: "On the table",
    rows: [
      ["Regional map", "Paper poster", "Heavier paper, art on the back", "Printed on cloth"],
      ["3 battle maps", "Paper, folded", "Folding boards", "Folding boards, linen finish"],
      ["Tokens", "Cardboard tokens", "Cardboard tokens with plastic stands", "Plus acrylic heroes and boss"],
      ["6 characters", "Paper sheets", "Heavier paper", "Printed on board"],
    ],
  },
  {
    name: "Dice",
    rows: [
      ["Dice", "Solid-colour set", "Marbled, logo on the d20", "Resin, engraved d20"],
      ["Dice bag", "Plastic bag", "Cotton bag, printed logo", "Velvet bag, embroidered logo"],
    ],
  },
  {
    name: "The box",
    rows: [
      ["Box", "Printed cardboard mailer", "Sturdy lid-and-base box, foil title", "Magnetic book-style box, foil and emboss"],
      ["Insert", "Card divider", "Card insert with dice well", "Moulded tray"],
    ],
  },
];

/** Three filled marks for the finest version, one for the plainest. */
function Grade({ level, className }: { level: number; className?: string }) {
  return (
    <span className={cn("inline-flex gap-1", className)} aria-label={`Grade ${level + 1} of 3`} role="img">
      {[0, 1, 2].map((i) => (
        <span key={i} className={cn("size-1.5 rotate-45", i <= level ? "bg-primary" : "border border-foreground/30")} />
      ))}
    </span>
  );
}

/** Line drawings of each box: mailer, lid and base, magnetic book box. */
function BoxArt({ tier, className }: { tier: number; className?: string }) {
  const ink = { stroke: "currentColor", strokeWidth: 2, fill: "none", strokeLinejoin: "round" as const };
  const foil = { fill: "var(--primary)" };
  return (
    <svg viewBox="0 0 120 80" className={cn("h-16 w-auto text-foreground", className)} aria-hidden>
      {tier === 0 && (
        <g>
          {/* mailer: box with tuck lid and dust flaps */}
          <path d="M20 30 L60 20 L100 30 L60 40Z" {...ink} />
          <path d="M20 30 V62 L60 72 V40" {...ink} />
          <path d="M100 30 V62 L60 72" {...ink} />
          <path d="M60 40 L60 72" {...ink} />
          <path d="M28 38 L52 44" {...ink} strokeDasharray="3 3" strokeWidth={1.5} />
        </g>
      )}
      {tier === 1 && (
        <g>
          {/* lid and base: base shows below a deeper lid, foil title on top */}
          <path d="M18 34 L60 22 L102 34 L60 46Z" {...ink} />
          <path d="M18 34 V48 L60 60 V46" {...ink} />
          <path d="M102 34 V48 L60 60" {...ink} />
          <path d="M22 49 V60 L60 71 L98 60 V49" {...ink} />
          <path d="M44 32 L60 28 L76 32 L60 36Z" style={foil} />
        </g>
      )}
      {tier === 2 && (
        <g>
          {/* book box: spine on the left, front cover flap with magnetic closure */}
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

function SaveBadge({ tier }: { tier: (typeof TIERS)[number] }) {
  return (
    <span className="label inline-flex w-fit items-center bg-foreground px-2 py-1 text-[0.6rem] text-background">
      Save&nbsp;<Saving from={tier.price} to={tier.earlyBird} />
    </span>
  );
}

function PickRibbon() {
  return <span className="label bg-primary px-2 py-1 text-[0.6rem] text-primary-foreground">Our pick</span>;
}

/** Name, who it is for, price and the button. Shared by the phone card and the desktop column head. */
function TierHead({ i, compact }: { i: number; compact?: boolean }) {
  const t = TIERS[i];
  return (
    <div className="flex h-full flex-col gap-3">
      <div className="flex min-h-6 items-center gap-2">
        {i === PICK && <PickRibbon />}
        <SaveBadge tier={t} />
      </div>
      <BoxArt tier={i} className={compact ? "h-14" : undefined} />
      <div className="flex flex-col gap-1">
        <span className="display text-3xl">{t.name}</span>
        <span className="font-medium">{t.forWho}</span>
        <span className="text-sm text-muted-foreground">{t.pitch}</span>
      </div>
      <div className="mt-auto flex flex-col gap-0.5 pt-1">
        <span className="label text-[0.65rem] text-primary">Kickstarter early bird</span>
        <span className="flex items-baseline gap-2">
          <span className="display text-3xl tabular-nums"><Price dkk={t.earlyBird} /></span>
          <s className="text-sm text-muted-foreground"><Price dkk={t.price} /></s>
        </span>
      </div>
      <Button asChild variant={i === PICK ? "default" : "outline"} className="w-full">
        <a href={notifyHref}>{SITE.kickstarterUrl ? `Back ${t.name}` : "Notify me"}</a>
      </Button>
    </div>
  );
}

/** Desktop: one comparison table. Phones: pick a tier, see its card. */
export function TierTable() {
  const [active, setActive] = React.useState(PICK);
  const pick = (i: number) => (i === PICK ? "border-x-2 border-primary bg-primary/[0.05]" : "");

  return (
    <>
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
              className={cn(
                "label flex flex-col items-center gap-0.5 py-2.5 text-xs transition-colors",
                active === i ? "bg-foreground text-background" : "hover:bg-muted",
              )}
            >
              {t.name}
              <span className={cn("text-[0.6rem] tabular-nums", active === i ? "opacity-80" : "text-muted-foreground")}>
                <Price dkk={t.earlyBird} />
              </span>
            </button>
          ))}
        </div>
        <div role="tabpanel" className={cn("surface flex flex-col", active === PICK && "border-2 border-primary")}>
          <div className="border-b p-4">
            <TierHead i={active} compact />
          </div>
          {GROUPS.map((g) => (
            <div key={g.name} className="border-b last:border-b-0">
              <div className="label bg-muted/60 px-4 py-2 text-[0.65rem] text-muted-foreground">{g.name}</div>
              <dl>
                {g.rows.map((row) => (
                  <div key={row[0]} className="grid grid-cols-[6.5rem_1fr_auto] items-baseline gap-3 px-4 py-2.5">
                    <dt className="label text-[0.7rem] text-muted-foreground">{row[0]}</dt>
                    <dd className="text-sm">{row[active + 1]}</dd>
                    <Grade level={active} />
                  </div>
                ))}
              </dl>
            </div>
          ))}
        </div>
      </div>

      {/* Laptop and up */}
      <div className="surface hidden overflow-hidden md:block">
        <table className="w-full border-collapse text-left text-sm">
          <caption className="sr-only">What each box tier contains</caption>
          <thead>
            <tr className="border-b-2 border-foreground">
              <th scope="col" className="w-[19%] p-5 align-bottom">
                <span className="flex flex-col gap-2 text-left">
                  <span className="label text-xs text-muted-foreground">Same ten parts in every box</span>
                  <span className="flex items-center gap-2 text-xs font-normal text-muted-foreground"><Grade level={2} /> finest</span>
                  <span className="flex items-center gap-2 text-xs font-normal text-muted-foreground"><Grade level={0} /> plainest</span>
                </span>
              </th>
              {TIERS.map((t, i) => (
                <th key={t.name} scope="col" className={cn("w-[27%] p-5 align-top font-normal", pick(i), i === PICK && "border-t-2")}>
                  <TierHead i={i} />
                </th>
              ))}
            </tr>
          </thead>
          {GROUPS.map((g) => (
            <tbody key={g.name}>
              <tr className="bg-muted/60">
                <th scope="colgroup" colSpan={1} className="label px-5 pt-4 pb-2 text-[0.7rem] font-normal text-foreground">{g.name}</th>
                {[0, 1, 2].map((i) => <td key={i} className={pick(i)} />)}
              </tr>
              {g.rows.map((row) => (
                <tr key={row[0]} className="border-b border-border/60">
                  <th scope="row" className="label px-5 py-3 align-top text-xs font-normal text-muted-foreground">{row[0]}</th>
                  {[0, 1, 2].map((i) => (
                    <td key={i} className={cn("px-5 py-3 align-top", pick(i))}>
                      <span className="flex items-baseline justify-between gap-3">
                        {row[i + 1]}
                        <Grade level={i} className="shrink-0" />
                      </span>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          ))}
          <tfoot>
            <tr>
              <td className="p-5 text-xs text-muted-foreground">No payment now. One email when the Kickstarter opens.</td>
              {[0, 1, 2].map((i) => (
                <td key={i} className={cn("p-5", pick(i), i === PICK && "border-b-2")}>
                  <Button asChild variant={i === PICK ? "default" : "outline"} size="sm" className="w-full">
                    <a href={notifyHref}>{SITE.kickstarterUrl ? `Back ${TIERS[i].name}` : "Notify me"}</a>
                  </Button>
                </td>
              ))}
            </tr>
          </tfoot>
        </table>
      </div>
      <p className="text-sm text-muted-foreground md:hidden">No payment now. One email when the Kickstarter opens.</p>
    </>
  );
}
