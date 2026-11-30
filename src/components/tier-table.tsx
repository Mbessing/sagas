"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { notifyHref, SITE } from "@/lib/site";
import { Button } from "./ui/button";
import { useCssVars } from "./style-provider";
import { Price } from "./price";
import { setTierPick } from "@/lib/tier-pick";
import { type SlotName } from "@/lib/images";
import { Backpack, BookOpen, Coins, Crown, Dices, ScrollText, Swords, Earth, Grid3x3, Map, Music, Package, Sparkles, Users, type LucideIcon } from "lucide-react";

/** One icon per part, same order as ROWS. */
const ICONS: LucideIcon[] = [BookOpen, Users, Earth, Grid3x3, Coins, Music, Map, Dices, Backpack, Package, Sparkles];

/** Kickstarter tiers: the same adventure as a download, a box, or a collector's box. Prices in DKK incl. VAT. */
const TIERS = [
  { id: "digital", name: "Digital", price: 199, earlyBird: 149, desc: "Print it or play it online.", slot: null },
  { id: "core", name: "Core", price: 549, earlyBird: 449, desc: "Everything for one epic night.", slot: "boxCore" },
  { id: "collectors", name: "Collector's", price: 1199, earlyBird: 999, desc: "A shelf piece worth showing off.", slot: "boxCollectors" },
] as const satisfies readonly { id: string; name: string; price: number; earlyBird: number; desc: string; slot: SlotName | null }[];

/** The tier we point most people to. */
const PICK = 1;

/** Digital is a quiet tinted card; Core is the brand red; Collector's is the style's premium tone (see useTierPalette). Each column gets a faint matching tint. */
const LOOK = [
  { head: "bg-foreground/[0.06] text-foreground", cell: "", btn: "border-foreground bg-transparent text-foreground hover:brightness-100 hover:bg-foreground hover:text-background" },
  { head: "bg-primary text-primary-foreground", cell: "bg-primary/[0.07]", btn: "border-primary bg-primary text-primary-foreground" },
  { head: "bg-[var(--premium,var(--accent))] text-[var(--premium-fg,var(--accent-foreground))]", cell: "bg-[color-mix(in_oklab,var(--premium,var(--accent))_8%,transparent)]", btn: "border-[var(--premium,var(--accent))] bg-[var(--premium,var(--accent))] text-[var(--premium-fg,var(--accent-foreground))]" },
];


const ROWS: [string, string, string, string][] = [
  ["DM's manual", "1× DM manual, PDF", "1× DM manual, softcover", "1× DM manual, hardcover"],
  ["Characters", "6× A5 character sheets, printable", "6× A5 character sheets, paper", "6× A5 character sheets, paper"],
  ["World map", "1× A2 world map, printable", "1× A2 world map, heavy paper", "1× A2 world map, cloth"],
  ["Battle maps", "3× A2 battle maps, printable", "3× A2 battle maps, heavy paper", "3× A2 battle maps, heavy paper"],
  ["Tokens", "Tokens, printable", "Tokens, punch-out", "Tokens, punch-out + 6 metal heroes"],
  ["Music", "Original composed soundtrack", "Original composed soundtrack", "Original composed soundtrack"],
  ["DM screen", "No DM screen", "1× 4-panel DM screen, sturdy card", "1× 4-panel DM screen, sturdy card"],
  ["Dice", "No dice", "1× themed 7-piece dice set, acrylic", "1× themed 7-piece dice set, resin"],
  ["Dice bag", "No dice bag", "1× dice bag, cotton", "1× dice bag, cotton"],
  ["Box", "No box, download", "Printed cardboard box", "Book-style box, magnetic"],
  ["Bonus", "No bonus", "No bonus", "3D-print files of the heroes"],
];

/** A cell value; parts a tier lacks are dimmed and read as "not included". */
function Value({ v }: { v: string }) {
  if (v.startsWith("No ")) return <span className="opacity-55">{v}</span>;
  const m = v.match(/^(\d+)× (.*)$/);
  if (m) return <span><span className="mr-1.5 font-light tabular-nums opacity-60">{m[1]}×</span>{m[2]}</span>;
  return <span>{v}</span>;
}

/** One symbol per tier, on a bookmark ribbon in the card's colours flipped. The badge spot can take the box photo later. */
const TIER_ICONS: LucideIcon[] = [ScrollText, Swords, Crown];
/** Ribbons: Digital quiet, Core bone on red, Collector's in the text colour so it shows above the accent card on any page. */
const BADGE = ["bg-foreground/25 text-foreground", "bg-primary-foreground text-primary", "bg-foreground text-background"];

/**
 * Early-bird price with the later price struck through beside it. Display fonts differ a lot in
 * width between styles, so the big price shrinks (in 2px steps) until both fit on one line.
 */
function FitPrice({ now, later }: { now: number; later: number }) {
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
        <span className="sr-only">later </span>
        <s><Price dkk={later} /></s>
      </span>
    </div>
  );
}

/** The coloured tier card: symbol, name, early-bird price with the later price struck through, then one line on who it is for. */
function TierCard({ i, className, ribbon }: { i: number; className?: string; ribbon?: Ribbon }) {
  const t = TIERS[i];
  const Icon = TIER_ICONS[i];
  return (
    <div className={cn("relative flex h-full items-center gap-4 px-5 py-3.5 text-left", LOOK[i].head, className)}>
      {/* Bookmark ribbon poking 6px above the card's top edge, like a real bookmark (-mt = card's py-3.5 + 6px). */}
      <div
        className={cn("-mt-5 flex h-[6.75rem] w-16 shrink-0 justify-center self-start pt-7", !ribbon && BADGE[i])}
        style={{ clipPath: "polygon(0 0, 100% 0, 100% 100%, 50% 80%, 0 100%)", ...ribbon }}
        aria-hidden
      >
        <Icon className="size-9" strokeWidth={1.5} />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="label flex items-baseline justify-between gap-2 text-xs">
          <span>{t.name}</span>
          {/* Phones keep it inline; from md up it sits above the card. */}
          {i === PICK && <span className="opacity-80 md:hidden">Most popular</span>}
        </div>
        <FitPrice now={t.earlyBird} later={t.price} />
        <p className="truncate text-xs leading-snug opacity-75">{t.desc}</p>
      </div>
      {i === PICK && <span className="label absolute -top-6 right-0 hidden text-xs text-primary md:block">★ Most popular</span>}
    </div>
  );
}

function TierButton({ i }: { i: number }) {
  const t = TIERS[i];
  return (
    <Button asChild className={cn("h-11 w-full border-2", LOOK[i].btn)}>
      <a href={notifyHref} onClick={() => setTierPick(t.id)}>{SITE.kickstarterUrl ? `Back ${t.name}` : "Get the early bird"}</a>
    </Button>
  );
}

/** WCAG contrast between two hex colours; 0 if either can't be parsed. */
function contrast(a: string, b: string) {
  const lum = (hex: string) => {
    const m = hex.trim().match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
    if (!m) return NaN;
    const h = m[1].length === 3 ? m[1].replace(/./g, "$&$&") : m[1];
    const [r, g, b2] = [0, 2, 4].map((k) => {
      const c = parseInt(h.slice(k, k + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b2;
  };
  const [la, lb] = [lum(a), lum(b)];
  return Number.isNaN(la) || Number.isNaN(lb) ? 0 : (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

const TOKENS = ["background", "foreground", "primary", "accent", "card"] as const;
type Ribbon = { background: string; color: string } | undefined;
/** Fallback premium tones (deep gold, then royal purple, then deep green) for styles whose accent can't carry the Collector's card. */
const PREMIUM_FALLBACKS = ["#a8842f", "#5b3f8c", "#2f5d50"];

const rgb = (hex: string) => {
  const h = hex.replace("#", "").replace(/^(.)(.)(.)$/, "$1$1$2$2$3$3");
  return [0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16));
};
const isReddish = (hex: string) => { const [r, g, b] = rgb(hex); return r > 140 && r > g * 1.8 && r > b * 1.8; };
const near = (a: string, b: string, d = 90) => { const x = rgb(a), y = rgb(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]) < d; };

/**
 * One rule for every style:
 * - Ribbons are "paper" (the lighter of the style's text/background colours), so Core and Collector's
 *   read as one family of markers. Only if the card itself is paper-pale does the ribbon flip to ink.
 * - Red is only ever Core's card. Collector's uses the style's accent as its premium tone, unless that
 *   accent is black/near-text, red, or too close to paper; then it gets a deep gold.
 * Returns CSS variables for the table plus the two ribbon colour sets.
 */
function useTierPalette(): { vars: React.CSSProperties; ribbons: Ribbon[] } {
  const v = useCssVars(TOKENS);
  return React.useMemo(() => {
    if (!TOKENS.every((t) => /^#[0-9a-f]{3,6}$/i.test(v[t] ?? ""))) return { vars: {}, ribbons: [] };
    const [paper, ink] = contrast(v.foreground, "#000") > contrast(v.background, "#000") ? [v.foreground, v.background] : [v.background, v.foreground];
    const a = v.accent;
    const accentOk = contrast(a, paper) >= 1.5 && contrast(a, ink) >= 1.8 && !isReddish(a) && !near(a, v.primary);
    const premium = accentOk ? a : PREMIUM_FALLBACKS.find((c) => !near(c, v.primary, 110) && contrast(c, paper) >= 1.8) ?? PREMIUM_FALLBACKS[0];
    const premiumFg = contrast(ink, premium) >= contrast(paper, premium) ? ink : paper;
    const ribbon = (card: string): Ribbon => {
      const bg = contrast(paper, card) >= 1.5 ? paper : ink;
      const color = contrast(card, bg) >= 3 ? card : bg === paper ? ink : paper;
      return { background: bg, color };
    };
    return {
      vars: { "--premium": premium, "--premium-fg": premiumFg } as React.CSSProperties,
      ribbons: [ribbon(v.card), ribbon(v.primary), ribbon(premium)],
    };
  }, [v]);
}

/** Desktop: one comparison table. Phones: pick a tier, see its card. */
export function TierTable() {
  const [active, setActive] = React.useState(PICK);
  const { vars, ribbons } = useTierPalette();
  return (
    <div className="flex flex-col gap-3" style={vars}>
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
        <div role="tabpanel" className="surface flex flex-col">
          <TierCard i={active} className="px-4" ribbon={ribbons[active]} />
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
          <section key={t.id} aria-label={`${t.name} tier`} style={{ gridColumn: i + 2, gridRow: `1 / span ${ROWS.length + 2}` }} className="grid grid-rows-subgrid bg-card">
            <TierCard i={i} ribbon={ribbons[i]} />
            {ROWS.map((row, r) => (
              <div key={row[0]} className={cn("flex flex-col justify-center px-5 py-2 md:max-xl:text-[0.8125rem]", LOOK[i].cell, r > 0 && "border-t")}>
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
