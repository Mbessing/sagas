"use client";

import * as React from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { KS, KS_TARGET } from "@/lib/site";
import { Staged } from "@/components/staged";
import { Button } from "./ui/button";
import { Price } from "./price";
import { setTierPick } from "@/lib/tier-pick";
import { TIERS } from "@/lib/tiers";
import { useCssVars } from "./style-provider";
import { useCart } from "./cart";
import { Backpack, BookOpen, Coins, Crown, Dices, ScrollText, Swords, Earth, Grid3x3, Map, MonitorPlay, Music, Package, Users, type LucideIcon } from "lucide-react";

/** One icon per part, keyed by the row label so reordering ROWS never mismatches them. */
const ICON_BY_ROW: Record<string, LucideIcon> = {
  "DM's manual": BookOpen, Characters: Users, "World map": Earth, "Battle maps": Grid3x3, Tokens: Coins,
  "DM screen": Map, Dice: Dices, "Dice bag": Backpack, Box: Package, "Virtual tabletop": MonitorPlay, Soundtrack: Music,
};

/** The tier we point most people to. */
const PICK = 1;

/**
 * Tier colours come straight from the style's own token pairs, no invented colours:
 * Digital = the style's quiet surface (a faint wash of its text colour, mixed into the card colour so it stays opaque over the doodles), Core = its action colour (primary, like its buttons),
 * Collector's = its highlight (accent; in monochrome styles that is the ink, so the card inverts).
 * Bookmarks: see useRibbons (the class here is only the first-paint default).
 */
const LOOK = [
  { head: "bg-[color-mix(in_oklab,var(--foreground)_6%,var(--card))] text-foreground", ribbon: "bg-foreground text-background", cell: "bg-foreground/[0.03]", btn: "border-foreground bg-transparent text-foreground hover:brightness-100 hover:bg-foreground hover:text-background" },
  { head: "bg-primary text-primary-foreground", ribbon: "bg-primary-foreground text-primary", cell: "bg-primary/[0.07]", btn: "border-primary bg-primary text-primary-foreground" },
  { head: "bg-accent text-accent-foreground", ribbon: "bg-accent-foreground text-accent", cell: "bg-accent/[0.08]", btn: "border-accent bg-accent text-accent-foreground" },
];


// Rows with a quantity tag (1×, 25+, …) come first; the untagged soundtrack goes last.
// Token counts are not final yet, hence "25+".
const ROWS: [string, string, string, string][] = [
  ["DM's manual", "1× DM manual, PDF", "1× DM manual, softcover", "1× DM manual, hardcover"],
  ["Characters", "6× A5 character sheets, printable", "6× A5 character sheets, paper", "6× A5 character sheets, paper"],
  ["World map", "1× A2 world map, printable", "1× A2 world map, heavy paper", "1× A2 world map, cloth"],
  ["Battle maps", "3× A2 battle maps, printable", "3× A2 battle maps, heavy paper", "3× A2 battle maps, heavy paper"],
  ["Tokens", "25+ tokens, printable", "25+ tokens, punch-out card", "25+ tokens, glass with brass rim"],
  ["DM screen", "No DM screen", "1× 4-panel DM screen, sturdy card", "1× 4-panel DM screen, sturdy card"],
  ["Dice", "No dice", "1× themed 7-piece dice set, acrylic", "1× themed 7-piece dice set, resin"],
  ["Dice bag", "No dice bag", "1× dice bag, cotton", "1× dice bag, cotton"],
  ["Box", "No box", "1× printed box, cardboard", "1× book-style box, magnetic"],
  ["Virtual tabletop", "1× Foundry VTT module, digital", "1× Foundry VTT module, digital", "1× Foundry VTT module, digital"],
  ["Soundtrack", "1× Adaptive soundtrack, via Pocket Bard", "1× Adaptive soundtrack, via Pocket Bard", "1× Adaptive soundtrack, via Pocket Bard"],
];
const ICONS = ROWS.map(([label]) => ICON_BY_ROW[label]);

/** A cell value; parts a tier lacks are dimmed and read as "not included". */
function Value({ v }: { v: string }) {
  if (v.startsWith("No ")) return <span className="opacity-55">{v}</span>;
  const m = v.match(/^(\d+[×+]) (.*)$/);
  if (m) return <span><span className="mr-1.5 inline-block min-w-[3.4ch] font-light tabular-nums opacity-60">{m[1]}</span>{m[2]}</span>;
  return <span>{v}</span>;
}

/** One symbol per tier, on a bookmark ribbon in the card's colours flipped. The badge spot can take the box photo later. */
const TIER_ICONS: LucideIcon[] = [ScrollText, Swords, Crown];

/**
 * Early-bird price with the later price struck through beside it. Display fonts differ a lot in
 * width between styles, so the big price shrinks (in 2px steps) until both fit on one line.
 */
function FitPrice({ now, later }: { now: number; later?: number }) {
  const big = React.useRef<HTMLSpanElement>(null);
  const small = React.useRef<HTMLSpanElement>(null);
  React.useLayoutEffect(() => {
    const a = big.current, b = small.current;
    if (!a || !b) return;
    const fit = () => {
      a.style.fontSize = "";
      let size = parseFloat(getComputedStyle(a).fontSize);
      for (let n = 0; n < 16 && b.offsetTop > a.offsetTop + a.offsetHeight - 4 && size > 22; n++) {
        size -= 2;
        a.style.fontSize = `${size}px`;
      }
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(a.parentElement!);
    const mo = new MutationObserver(fit);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-style"] });
    document.fonts?.ready.then(fit);
    return () => { ro.disconnect(); mo.disconnect(); };
  }, []);
  return (
    <div className="flex flex-wrap items-baseline gap-x-2.5 whitespace-nowrap">
      <span ref={big} className="display text-5xl leading-none tabular-nums"><Price dkk={now} /></span>
      <span ref={small} className="text-sm tabular-nums opacity-60">
        {later !== undefined && (
          <>
            <span className="sr-only">later </span>
            <s><Price dkk={later} /></s>
          </>
        )}
      </span>
    </div>
  );
}

/** The coloured tier card: symbol, name, early-bird price with the later price struck through, then one line on who it is for. */
function TierCard({ i, className, ribbon }: { i: number; className?: string; ribbon?: Ribbon }) {
  const t = TIERS[i];
  const Icon = TIER_ICONS[i];
  return (
    <div className={cn("relative flex h-full items-center gap-4 px-5 py-3.5 text-left", LOOK[i].head, className)} style={ribbon?.card}>
      {/* Bookmark ribbon poking 6px above the card's top edge, like a real bookmark (-mt = card's py-3.5 + 6px). */}
      <div
        className={cn("-mt-5 flex h-[6.75rem] w-16 shrink-0 justify-center self-start pt-7", LOOK[i].ribbon)}
        style={{ clipPath: "polygon(0 0, 100% 0, 100% 100%, 50% 80%, 0 100%)", ...ribbon?.style }}
        aria-hidden
      >
        <Icon className="size-9" strokeWidth={1.5} />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="label flex items-baseline justify-between gap-2 text-xs">
          <span>{t.name}</span>
          {/* Phones and tablets keep it inline; from lg up it sits above the card. */}
          {i === PICK && <span className="opacity-80 lg:hidden">Most popular</span>}
        </div>
        {/* Early bird with the later price before and during the campaign; the regular price in the shop. */}
        <Staged pre={<FitPrice now={t.earlyBird} later={t.price} />} ks={<FitPrice now={t.earlyBird} later={t.price} />} shop={<FitPrice now={t.price} />} />
        <p className="truncate text-xs leading-snug opacity-75">{t.desc}</p>
      </div>
      {i === PICK && <span className="label absolute -top-6 right-0 hidden text-xs text-primary lg:block">★ Most popular</span>}
    </div>
  );
}

function TierButton({ i, saga }: { i: number; saga?: string }) {
  const t = TIERS[i];
  const { add } = useCart();
  const cls = cn("h-11 w-full border-2", LOOK[i].btn);
  return (
    <Staged
      pre={<Button asChild className={cls}><Link href={saga ? "#buy" : "/#signup"} onClick={() => setTierPick(t.id)}>Get the early bird</Link></Button>}
      ks={<Button asChild className={cls}><a href={KS.kickstarterUrl!} {...KS_TARGET} onClick={() => setTierPick(t.id)}>{`Back ${t.name}`}</a></Button>}
      shop={saga ? <Button className={cls} onClick={() => add(saga, t.id)}>Add to basket</Button> : <Button asChild className={cls}><Link href="/#one-shots">Choose a one-shot</Link></Button>}
    />
  );
}

/* ---------- Bookmark colours: never blend into the card or the page ---------- */

const rgb = (hex: string) => {
  const h = hex.replace("#", "").replace(/^(.)(.)(.)$/, "$1$1$2$2$3$3");
  return [0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16));
};
const toHex = (c: number[]) => "#" + c.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");
const mix = (a: string, b: string, t: number) => { const x = rgb(a), y = rgb(b); return toHex(x.map((v, i) => v * (1 - t) + y[i] * t)); };
/** WCAG contrast between two hex colours. */
function contrast(a: string, b: string) {
  const lum = (hex: string) => {
    const [r, g, b2] = rgb(hex).map((v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b2;
  };
  const [la, lb] = [lum(a), lum(b)];
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

const TOKENS = ["background", "foreground", "card", "muted", "muted-foreground", "primary", "primary-foreground", "accent", "accent-foreground", "lid-bg", "lid-line", "lid-band"] as const;
type Ribbon = { style: React.CSSProperties; card?: React.CSSProperties } | undefined;
/**
 * Black-and-red styles where the card/bookmark colour swap read as a checkerboard: every bookmark is
 * paper white with the icon in its card's colour, hanging flush from the card's top edge (a white tab
 * would vanish on the light page), and Digital's card steps down to the style's own border grey.
 */
const PAPER_BOOKMARK_STYLES = ["vanguardgothic", "dragonlight"];
/** Minimum contrast between the bookmark and both its card and the page behind the part that sticks up. */
const MIN_SEPARATION = 2;

/**
 * Each bookmark starts as its card's text colour. If that blends into the card or the page (the
 * section background), it takes the next of the style's own colours that stands apart from both;
 * if none does, a tint of the card's own colour picked for the best separation. The icon is the
 * card colour when it reads on the bookmark, otherwise the style's text or background colour.
 */
function useRibbons(): Ribbon[] {
  const v = useCssVars(TOKENS);
  return React.useMemo(() => {
    if (!TOKENS.every((t) => /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v[t] ?? ""))) return [];
    const page = v.background; // the section is plain (colours alternate; this one is unraised)
    const sep = (c: string, card: string) => Math.min(contrast(c, card), contrast(c, page));
    const best = (list: string[], card: string) => list.reduce((a, b) => (sep(b, card) > sep(a, card) ? b : a));
    const pairs: [string, string][] = [[mix(v.card, v.foreground, 0.06), v.foreground], [v.primary, v["primary-foreground"]], [v.accent, v["accent-foreground"]]];
    const style = typeof document === "undefined" ? "" : document.documentElement.dataset.style ?? "";
    if (PAPER_BOOKMARK_STYLES.includes(style)) {
      const flush: React.CSSProperties = { marginTop: "-0.875rem", height: "calc(6.75rem - 6px)", paddingTop: "1.375rem" };
      return [v.foreground, v.primary, v.accent].map((icon, i) => ({
        style: { background: v.card, color: icon, ...flush },
        card: i === 0 ? { background: "var(--border)" } : undefined,
      }));
    }
    return pairs.map(([card, fg]) => {
      const cands = [fg, v.foreground, v.background, v.primary, v.accent, v["muted-foreground"], v["lid-bg"], v["lid-line"], v["lid-band"]];
      let bg = cands.find((c) => sep(c, card) >= MIN_SEPARATION);
      if (!bg) bg = best([v.foreground, v.background].flatMap((e) => Array.from({ length: 17 }, (_, k) => mix(card, e, 0.1 + k * 0.05))), card);
      const icons = [card, v.foreground, v.background];
      const color = icons.find((c) => contrast(c, bg) >= 3) ?? icons.reduce((a, b) => (contrast(b, bg) > contrast(a, bg) ? b : a));
      return { style: { background: bg, color } };
    });
  }, [v]);
}

/** Desktop: one comparison table. Phones: pick a tier, see its card. */
export function TierTable({ saga }: { saga?: string } = {}) {
  const [active, setActive] = React.useState(PICK);
  const ribbons = useRibbons();
  return (
    <div className="flex flex-col gap-3">
      {/* Phones and tablets: one tier at a time, picked with tabs. */}
      <div className="flex flex-col gap-3 lg:hidden">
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
        <div role="tabpanel" className="flex flex-col">
          {/* The coloured card runs edge to edge with the frame's corner radius; the frame only wraps the parts below it, so no light rim shows around the colour. */}
          <TierCard i={active} className="rounded-t-[var(--radius)] px-4" ribbon={ribbons[active]} />
          <div className="surface rounded-t-none border-t-0 shadow-none">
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
              <TierButton i={active} saga={saga} />
            </div>
          </div>
        </div>
      </div>

      {/* Laptop and up: three cards side by side. Subgrid keeps every part on the same line across cards. */}
      <div className="hidden grid-cols-[2.5rem_repeat(3,minmax(0,1fr))] gap-x-3 lg:grid min-[86rem]:-ml-[3.25rem]" style={{ gridTemplateRows: `repeat(${ROWS.length + 2}, auto)` }}>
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
          <section key={t.id} aria-label={`${t.name} tier`} style={{ gridColumn: i + 2, gridRow: `1 / span ${ROWS.length + 2}` }} className="grid min-w-0 grid-cols-[minmax(0,1fr)] grid-rows-subgrid bg-card">
            <TierCard i={i} ribbon={ribbons[i]} />
            {ROWS.map((row, r) => (
              <div key={row[0]} className={cn("flex min-w-0 flex-col justify-center px-5 py-2 lg:max-xl:text-[0.8125rem]", LOOK[i].cell, r > 0 && "border-t")}>
                <span className="sr-only">{row[0]}: </span>
                <Value v={row[i + 1]} />
              </div>
            ))}
            <div className={cn("border-t px-5 py-3", LOOK[i].cell)}>
              <TierButton i={i} saga={saga} />
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
