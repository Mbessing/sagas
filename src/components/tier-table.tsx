"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { notifyHref, SITE } from "@/lib/site";
import { Button } from "./ui/button";
import { Price } from "./price";
import { setTierPick } from "@/lib/tier-pick";
import { type SlotName } from "@/lib/images";
import { SlotImage, hasImage } from "./slot-image";
import { Backpack, BookOpen, Coins, Columns3, Dices, Download, Grid3x3, Layers, Map, Music, Package, Users, type LucideIcon } from "lucide-react";

/** One icon per part, same order as ROWS. */
const ICONS: LucideIcon[] = [Package, BookOpen, Columns3, Map, Grid3x3, Coins, Users, Dices, Backpack, Layers, Music];

/** Kickstarter tiers: the same adventure as a download, a box, or a collector's box. Prices in DKK incl. VAT. */
const TIERS = [
  { id: "digital", name: "Digital", price: 199, earlyBird: 149, desc: "Print it or play it online.", slot: null },
  { id: "core", name: "Core", price: 549, earlyBird: 449, desc: "Unbox it, play it tonight.", slot: "boxCore" },
  { id: "collectors", name: "Collector's", price: 1199, earlyBird: 999, desc: "A shelf piece worth showing off.", slot: "boxCollectors" },
] as const satisfies readonly { id: string; name: string; price: number; earlyBird: number; desc: string; slot: SlotName | null }[];

/** The tier we point most people to. */
const PICK = 1;

/** Digital is a light outlined card; Core is the red one; Collector's is bone. Each column gets a faint matching tint. */
const LOOK = [
  { head: "border-b-2 border-dashed border-foreground/25 text-foreground", cell: "", btn: "border-foreground bg-transparent text-foreground hover:brightness-100 hover:bg-foreground hover:text-background" },
  { head: "bg-primary text-primary-foreground", cell: "bg-primary/[0.07]", btn: "border-primary bg-primary text-primary-foreground hover:brightness-90" },
  { head: "bg-foreground/85 text-background", cell: "bg-foreground/[0.06]", btn: "border-foreground bg-foreground text-background hover:brightness-90" },
];


const ROWS: [string, string, string, string][] = [
  ["Box", "Instant download", "Full-art mailer box", "Magnetic book box"],
  ["DM's manual", "64-page digital manual", "64-page full-colour manual", "64-page hardcover manual"],
  ["DM screen", "Printable DM screen", "3-panel DM screen", "4-panel foil DM screen"],
  ["Region map", "Printable region map", "Fold-out region map", "Cloth region map"],
  ["Battle maps", "3× printable + online battle maps", "3× battle maps on heavy paper", "3× linen board battle maps"],
  ["Tokens", "Printable + online tokens", "Punch-out tokens", "Acrylic hero tokens"],
  ["Characters", "6× printable character sheets", "6× full-colour character sheets", "6× character boards"],
  ["Dice", "No dice", "7× branded dice", "7× engraved resin dice"],
  ["Dice bag", "No dice bag", "Drawstring dice bag", "Velvet dice bag"],
  ["Insert", "No insert", "Fitted card insert", "Moulded tray insert"],
  ["Soundtrack", "Soundtrack playlist", "Soundtrack playlist", "Soundtrack playlist"],
];

/** A cell value; parts a tier lacks are dimmed and read as "not included". */
function Value({ v }: { v: string }) {
  if (v.startsWith("No ")) return <span className="opacity-40">{v}</span>;
  const m = v.match(/^(\d+)× (.*)$/);
  if (m) return <span><span className="mr-1.5 font-light tabular-nums opacity-60">{m[1]}×</span>{m[2]}</span>;
  return <span>{v}</span>;
}

/** Square box photo; until one is set, a hatched tile marked as a placeholder. */
function BoxThumb({ slot, label }: { slot: SlotName | null; label: string }) {
  if (!slot) {
    return (
      <div className="grid size-[4.5rem] shrink-0 place-items-center border-2 border-dashed border-current/30" aria-hidden>
        <Download className="size-7 opacity-70" strokeWidth={1.5} />
      </div>
    );
  }
  if (hasImage(slot)) return <SlotImage slot={slot} sizes="80px" className="size-[4.5rem] shrink-0 rounded-none" />;
  return (
    <div
      role="img"
      aria-label={`${label} (photo coming)`}
      className="label grid size-[4.5rem] shrink-0 place-items-center border border-current/25 p-1 text-center text-[0.55rem] leading-tight opacity-60"
      style={{ background: "repeating-linear-gradient(135deg, transparent 0 6px, color-mix(in oklab, currentColor 10%, transparent) 6px 12px)" }}
    >
      Photo soon
    </div>
  );
}

/** The coloured tier card: name, early-bird price with the later price struck through, then one line on who it is for. */
function TierCard({ i, className }: { i: number; className?: string }) {
  const t = TIERS[i];
  return (
    <div className={cn("flex h-full items-center gap-4 px-5 py-4 text-left", LOOK[i].head, className)}>
      <BoxThumb slot={t.slot} label={ROWS[0][i + 1]} />
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="label flex items-baseline justify-between gap-2 text-xs">
          <span>{t.name}</span>
          {i === PICK && <span className="opacity-80">Most popular</span>}
        </div>
        <div className="flex flex-wrap items-baseline gap-x-3">
          <span className="display text-5xl leading-none tabular-nums"><Price dkk={t.earlyBird} /></span>
          <span className="text-sm tabular-nums opacity-60">
            <span className="sr-only">later </span>
            <s><Price dkk={t.price} /></s>
          </span>
        </div>
        <p className="text-xs leading-snug opacity-75">{t.desc}</p>
      </div>
    </div>
  );
}

function TierButton({ i }: { i: number }) {
  const t = TIERS[i];
  return (
    <Button asChild className={cn("h-11 w-full border-2 cursor-[url(/cursors/d20.svg)_14_14,pointer]", LOOK[i].btn)}>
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
        <div role="tablist" aria-label="Tier" className="grid grid-cols-3 border-2 border-foreground bg-background">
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
                <dt className="sr-only">{row[0]}</dt>
                <dd className="flex items-center gap-3 text-sm">
                  {React.createElement(ICONS[r], { className: "size-4 shrink-0 text-muted-foreground", strokeWidth: 1.5, "aria-hidden": true })}
                  <Value v={row[active + 1]} />
                </dd>
              </div>
            ))}
          </dl>
          <div className={cn("flex flex-col gap-2 border-t px-4 pt-4 pb-3", LOOK[active].cell)}>
            <TierButton i={active} />
          </div>
        </div>
      </div>

      {/* Laptop and up: three cards side by side. Subgrid keeps every part on the same line across cards. */}
      <div className="hidden grid-cols-[2.5rem_repeat(3,1fr)] gap-x-3 md:grid lg:-ml-[3.25rem]" style={{ gridTemplateRows: `repeat(${ROWS.length + 2}, auto)` }}>
        {/* Icon rail: only beside the part rows, not the coloured headers. */}
        {ROWS.map((row, r) => {
          const Icon = ICONS[r];
          return (
            <div key={row[0]} style={{ gridRow: r + 2 }} className="group relative col-start-1 flex cursor-help items-center justify-center text-muted-foreground outline-none hover:text-foreground focus-visible:text-foreground" aria-label={row[0]} role="img" tabIndex={0}>
              <Icon className="size-5 shrink-0" strokeWidth={1.5} aria-hidden />
              {/* Styled tooltip: shows the part name on hover or keyboard focus. */}
              <span className="label pointer-events-none absolute bottom-full left-1/2 z-20 mb-0.5 hidden -translate-x-1/2 whitespace-nowrap bg-foreground px-2 py-1 text-[0.65rem] text-background group-hover:block group-focus-visible:block">{row[0]}</span>
            </div>
          );
        })}
        {TIERS.map((t, i) => (
          <section key={t.id} aria-label={`${t.name} tier`} style={{ gridColumn: i + 2, gridRow: `1 / span ${ROWS.length + 2}` }} className="grid grid-rows-subgrid bg-card outline-1 outline-transparent transition-[translate,outline-color] duration-200 hover:-translate-y-1 hover:outline-foreground/40 motion-reduce:transition-none motion-reduce:hover:translate-y-0">
            <TierCard i={i} />
            {ROWS.map((row, r) => (
              <div key={row[0]} className={cn("flex flex-col justify-center px-5 py-2", LOOK[i].cell, r > 0 && "border-t")}>
                <span className="sr-only">{row[0]}: </span>
                <Value v={row[i + 1]} />
              </div>
            ))}
            <div className={cn("border-t px-5 py-3", LOOK[i].cell)}>
              <TierButton i={i} />
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
