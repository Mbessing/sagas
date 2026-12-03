import Image from "next/image";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { Check } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { BOX_CONTENTS, FAQ, IN_THE_BOX, PLAYTEST_POINTS } from "@/lib/content";
import { KsPhase } from "./ks-phase";
import { Staged } from "@/components/staged";
import { SAGA_I, SAGAS, type Product } from "@/lib/products";
import { ChevronDown, ChevronRight, Clock, Download, Globe, GraduationCap, MapPin, Package, PencilLine, Truck, Users } from "lucide-react";
import { BoxLid } from "./box-lid";
import { SlotImage } from "./slot-image";
import { Zoom } from "./lightbox";
import { IMAGES } from "@/lib/images";
import { Price } from "./price";

/** Section title: the last word is outlined in the accent colour. No eyebrow above titles. */
export function AccentTitle({ title, className, stroke = "var(--primary)", as: Tag = "h2", accentWords = 1 }: { title: string; className?: string; stroke?: string; as?: "h1" | "h2"; accentWords?: number }) {
  // The outlined part is the last `accentWords` words.
  const words = title.trimEnd().split(" ");
  const i = words.length <= accentWords ? -1 : words.slice(0, -accentWords).join(" ").length;
  const head = i === -1 ? "" : title.slice(0, i + 1);
  const last = i === -1 ? title : title.slice(i + 1);
  return (
    <Tag className={cn("display accent-title text-5xl sm:text-6xl", className)}>
      {head}
      <span className="text-transparent" style={{ WebkitTextStroke: `1.5px ${stroke}` }}>{last}</span>
    </Tag>
  );
}

export function SectionHead({ title, intro }: { title: string; intro?: string }) {
  return (
    <div className="flex max-w-2xl flex-col gap-3">
      <AccentTitle title={title} />
      {intro && <p className="text-muted-foreground">{intro}</p>}
    </div>
  );
}

export function BoxContents() {
  return (
    <ul className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4">
      {BOX_CONTENTS.map((item) => (
        <li key={item.name} className="surface flex flex-col gap-2 p-5">
          <Check className="size-5 text-primary" aria-hidden />
          <h3 className="display text-2xl">{item.name}</h3>
          <p className="text-[0.95rem] text-muted-foreground">{item.detail}</p>
        </li>
      ))}
      <li className="flex flex-col justify-center gap-2 rounded-lg bg-primary p-5 text-primary-foreground">
        <p className="display text-3xl">Under 1 kg</p>
        <p className="text-[0.95rem] opacity-85">Square two-piece box, about 23 cm. Fits on any shelf.</p>
      </li>
    </ul>
  );
}

export function EditionCards() {
  return (
    <div className="grid gap-5 md:grid-cols-2">
      {SAGA_I.editions.map((ed) => {
        const featured = ed.id === "core";
        return (
          <Card key={ed.id} className={featured ? "border-2 border-primary" : undefined}>
            <div className="flex items-start justify-between gap-3">
              <CardTitle className="text-3xl">{ed.name}</CardTitle>
              <Badge variant={featured ? "default" : "secondary"}>{featured ? "Best value" : "Kickstarter"}</Badge>
            </div>
            <CardDescription>{ed.summary}</CardDescription>
            <ul className="flex flex-col gap-1.5 text-[0.95rem]">
              {ed.includes.map((i) => (
                <li key={i} className="flex gap-2"><Check className="mt-1 size-4 shrink-0 text-primary" aria-hidden />{i}</li>
              ))}
            </ul>
            <div className="mt-auto flex flex-wrap items-end justify-between gap-3 border-t pt-4">
              <div>
                <p className="label text-muted-foreground">Kickstarter price</p>
                <p className="display text-4xl tabular-nums"><Price dkk={ed.earlyBird ?? ed.price} /></p>
                {ed.earlyBird && <p className="text-sm text-muted-foreground"><s><Price dkk={ed.price} /></s> after launch</p>}
              </div>
              <Button asChild variant={featured ? "default" : "outline"}>
                <Link href={`/one-shots/${SAGA_I.handle}?edition=${ed.id}`}>Choose {ed.name}</Link>
              </Button>
            </div>
          </Card>
        );
      })}
    </div>
  );
}

/** Review cards in the Countdown layout: stars, quote, initial avatar, name and context. */

/** FAQ answers that depend on the launch stage carry both versions. */
function faqAnswer(f: (typeof FAQ)[number]) {
  if (!("staged" in f)) return f.a;
  const ks = "ksAfter" in f.staged ? <KsPhase bonus={f.staged.ks} after={f.staged.ksAfter} /> : f.staged.ks;
  return <Staged pre={f.staged.pre} ks={ks} shop={f.staged.shop} />;
}

export function FaqList({ limit }: { limit?: number }) {
  return (
    <div className="flex flex-col">
      {FAQ.slice(0, limit).map((f) => (
        <details key={f.q} className="group border-b py-4">
          <summary className="display flex cursor-pointer list-none items-center justify-between gap-4 text-2xl">
            {f.q}
            <span className="label shrink-0 text-primary transition-transform group-open:rotate-45" aria-hidden>+</span>
          </summary>
          <p className="mt-3 max-w-prose text-muted-foreground">{faqAnswer(f)}</p>
        </details>
      ))}
    </div>
  );
}

/**
 * Homepage FAQ, the Countdown way: native <details> accordions in two
 * independent columns (an open answer only pushes its own column). One column on phones.
 */
export function FaqGrid({ limit = 8 }: { limit?: number }) {
  const items = FAQ.slice(0, limit);
  const half = Math.ceil(items.length / 2);
  const item = (f: (typeof FAQ)[number]) => (
    <details key={f.q} className="group border-b">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 [&::-webkit-details-marker]:hidden">
        <span className="display text-xl leading-tight sm:text-2xl lg:text-xl xl:text-2xl">{f.q}</span>
        <ChevronDown className="size-5 shrink-0 text-primary transition-transform duration-300 group-open:rotate-180" aria-hidden />
      </summary>
      <p className="pb-5 leading-relaxed text-muted-foreground">{faqAnswer(f)}</p>
    </details>
  );
  return (
    <div className="grid gap-x-12 sm:grid-cols-2 sm:items-start">
      <div>{items.slice(0, half).map(item)}</div>
      <div>{items.slice(half).map(item)}</div>
    </div>
  );
}

/**
 * The signup band's picture: the Day Zero box with the raven backer coin (PLACEHOLDER AI render).
 * After the first 48 hours of the campaign the coin is no longer on offer, so the box shows alone (globals.css).
 */
export function LaunchBox() {
  const plain = IMAGES.gmScreen;
  return (
    <>
      <div className="launch-coin relative mx-auto my-6 w-full max-w-[20rem] sm:max-w-sm md:translate-x-6 lg:max-w-md" aria-hidden>
        <Image src="/images/day-zero-box-coin.png" alt="" width={1228} height={1213} sizes="(min-width: 1024px) 448px, 80vw" className="h-auto w-full drop-shadow-[0_24px_30px_rgba(0,0,0,0.45)]" />
      </div>
      <div className="launch-plain relative mx-auto my-6 w-full max-w-[16rem] -rotate-3 sm:max-w-xs md:translate-x-6 lg:max-w-sm" aria-hidden>
        <div className="relative aspect-square overflow-hidden rounded-md shadow-2xl ring-1 ring-black/40">
          <Image src={plain.src!} alt="" fill sizes="(min-width: 1024px) 384px, 70vw" className="origin-bottom scale-110 object-cover" />
        </div>
      </div>
    </>
  );
}

/** The three posters fanned out, for the signup band. */
export function PosterFan() {
  const fan = [
    { saga: SAGAS[1], cls: "-rotate-[9deg] -translate-x-[58%] translate-y-[4%]" },
    { saga: SAGAS[2], cls: "rotate-[9deg] translate-x-[58%] translate-y-[4%]" },
    { saga: SAGAS[0], cls: "z-10 -translate-y-[2%]" },
  ];
  return (
    <div className="relative mx-auto my-6 aspect-[8/5] w-full max-w-[18rem] sm:max-w-sm md:translate-x-6 lg:max-w-[26rem]" aria-hidden>
      {fan.map(({ saga, cls }) => (
        <div key={saga.handle} className={`absolute top-0 left-1/2 w-[50%] -ml-[25%] overflow-hidden rounded-md shadow-2xl ring-1 ring-black/40 ${cls}`}>
          <SagaPoster saga={saga} sizes="(min-width: 768px) 220px, 45vw" />
        </div>
      ))}
    </div>
  );
}

/** A one-shot's lid: the lid image once one is set, otherwise the drawn lid. */
export function SagaLid({ saga, priority, sizes }: { saga: Product; priority?: boolean; sizes?: string }) {
  return <SlotImage slot={saga.slot} priority={priority} sizes={sizes} fallback={<BoxLid title={saga.title} art={saga.lid} />} />;
}

/** 4:5 poster for a one-shot; falls back to the drawn lid until the poster is set. */
export function SagaPoster({ saga, priority, sizes, crop }: { saga: Product; priority?: boolean; sizes?: string; crop?: boolean }) {
  // crop: a square cut that keeps the title and emblem and drops the skyline, for the shop cards.
  return (
    <div className={`flex items-center bg-[oklch(0.17_0_0)] ${crop ? "aspect-square" : "aspect-[4/5]"}`}>
      {IMAGES[saga.poster].src ? (
        <SlotImage slot={saga.poster} priority={priority} sizes={sizes} className={`h-full rounded-none ${crop ? "object-top" : ""}`} />
      ) : (
        <SagaLid saga={saga} priority={priority} sizes={sizes} />
      )}
    </div>
  );
}

/** The line-up as shop tiles: poster, theme, play style, "See one-shot". */
export function SagaGrid() {
  return (
    // Phones: a swipeable row (the next card peeks in). Desktop: three columns.
    <ul className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 [scrollbar-width:none] md:mx-0 md:grid md:grid-cols-3 md:gap-6 md:overflow-visible md:px-0 md:pb-0">
      {SAGAS.map((saga) => (
        <li key={saga.handle} className="surface flex w-[80%] min-w-0 shrink-0 snap-center flex-col overflow-hidden md:w-auto">
          <Link href={`/one-shots/${saga.handle}`} className="group relative block overflow-hidden" aria-label={`See ${saga.title}`}>
            <div className="transition-transform duration-300 group-hover:scale-[1.03]">
              <SagaPoster saga={saga} crop sizes="(min-width: 768px) 33vw, 80vw" />
            </div>
          </Link>
          <div className="flex flex-1 flex-col gap-1.5 p-5">
            <div className="flex items-baseline justify-between gap-3">
              <span className="label text-xs text-primary">{saga.theme}</span>
            </div>
            <h3 className="display text-3xl leading-none">{saga.title}</h3>
            <p className="text-sm text-muted-foreground">{saga.hook}</p>
            <PlayStyle ratings={saga.ratings} compact className="mt-2 mb-4" />
            <Button asChild className="mt-auto w-full">
              <Link href={`/one-shots/${saga.handle}`}>See one-shot <ChevronRight /></Link>
            </Button>
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Three quick facts in the hero, as one slim line under the price (no boxes). */
type Point = { icon: typeof MapPin; label: string };
const POINTS_PRE: Point[] = [
  { icon: MapPin, label: "Designed in Denmark" },
  { icon: Clock, label: "Minimal prep" },
  { icon: Package, label: "Three tiers" },
];
/** Shop stage. PLACEHOLDER: "1–3 day delivery" until real fulfilment times are known. */
const POINTS_SHOP: Point[] = [
  { icon: Truck, label: "1–3 day delivery" },
  { icon: Download, label: "Instant download" },
  { icon: Globe, label: "Ships worldwide" },
];

function PointsRow({ items, className }: { items: Point[]; className?: string }) {
  // Phones: three equal columns, icon over a short label. From sm up: one row.
  return (
    <ul className={cn("hero-points label grid grid-cols-3 gap-3 text-xs text-muted-foreground sm:flex sm:flex-wrap sm:items-center sm:gap-x-6 sm:gap-y-2", className)}>
      {items.map(({ icon: Icon, label }) => (
        <li key={label} className="flex flex-col items-center gap-1.5 text-center leading-snug sm:flex-row sm:gap-2 sm:whitespace-nowrap sm:text-left">
          <Icon className="size-4 shrink-0 text-primary" aria-hidden />
          {label}
        </li>
      ))}
    </ul>
  );
}

export function HeroPoints() {
  return <Staged as="div" pre={<PointsRow items={POINTS_PRE} />} ks={<PointsRow items={POINTS_PRE} />} shop={<PointsRow items={POINTS_SHOP} className="hero-points-shop" />} />;
}

/** Real groups playing. Placeholders until playtest photos exist (never stock or AI people). */
/**
 * Phones: 2×2. Desktop: a bento. The big group shot (sharpest file) takes the
 * left half, the wide GM shot sits top right, and the two smaller, lower-res
 * photos share the bottom right so they never show big enough to look soft.
 */
const TABLE_LAYOUT = [
  { slot: "tablePhoto1", cell: "lg:relative lg:col-span-2 lg:row-span-2", fill: true, img: "lg:aspect-auto lg:h-full", sizes: "(min-width: 1024px) 50vw, 50vw" },
  { slot: "tablePhoto2", cell: "lg:relative lg:col-span-2", fill: true, img: "lg:aspect-auto lg:h-full", sizes: "(min-width: 1024px) 50vw, 50vw" },
  { slot: "tablePhoto3", cell: "", fill: false, img: "", sizes: "(min-width: 1024px) 25vw, 50vw" },
  { slot: "tablePhoto4", cell: "", fill: false, img: "", sizes: "(min-width: 1024px) 25vw, 50vw" },
] as const;

const PLAYTEST_ICONS = { users: Users, graduation: GraduationCap, clock: Clock, pencil: PencilLine } as const;

/** Playtest promises: one line each, icon first. Two columns on tablet, four on wide screens. */
export function PlaytestPoints() {
  return (
    <ul className="grid gap-3 sm:grid-cols-2 xl:flex xl:justify-between xl:gap-6">
      {PLAYTEST_POINTS.map((p) => {
        const Icon = PLAYTEST_ICONS[p.icon];
        return (
          <li key={p.text} className="flex items-center gap-3 whitespace-nowrap text-muted-foreground">
            <Icon className="size-5 shrink-0 text-primary" strokeWidth={1.5} aria-hidden />
            {p.text}
          </li>
        );
      })}
    </ul>
  );
}

export function TablePhotos() {
  const slots = TABLE_LAYOUT.map((t) => t.slot);
  return (
    <ul className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4 lg:grid-rows-2">
      {TABLE_LAYOUT.map((t, i) => (
        <li key={t.slot} className={t.cell}>
          {/* Big cells fill whatever height the small 3:2 photos give the rows. */}
          <Zoom slots={slots} index={i} className={t.fill ? "h-full lg:absolute lg:inset-0" : "h-full"}>
            <SlotImage
              slot={t.slot}
              sizes={t.sizes}
              className={`aspect-[3/2] ${t.img}`}
              fallback={
                <div className="grid aspect-[3/2] h-full place-items-center rounded-md border border-dashed p-4 text-center" style={{ background: "repeating-linear-gradient(135deg, var(--muted) 0 10px, transparent 10px 20px)" }}>
                  <span className="label text-muted-foreground">Playtest photo coming</span>
                </div>
              }
            />
          </Zoom>
        </li>
      ))}
    </ul>
  );
}

const PILLARS = [
  ["combat", "Combat"],
  ["exploration", "Exploration"],
  ["social", "Social"],
] as const;

/** Combat / Exploration / Social, each as five pips. */
export function PlayStyle({ ratings, className, compact }: { ratings: Product["ratings"]; className?: string; compact?: boolean }) {
  if (compact) {
    // Cards: three columns, label over bars.
    return (
      <dl className={`grid grid-cols-3 gap-3 ${className ?? ""}`}>
        {PILLARS.map(([key, name]) => (
          <div key={key} className="@container flex flex-col gap-1">
            {/* Centred over its bar; shrinks with the column so long labels like "Exploration" never touch the next one. */}
            <dt className="label overflow-hidden text-center text-[min(0.65rem,10cqi)] whitespace-nowrap text-muted-foreground max-sm:tracking-[0.05em]">{name}</dt>
            <dd className="relative flex gap-0.5">
              <span className="sr-only">{ratings[key]} of 5</span>
              {[1, 2, 3, 4, 5].map((n) => (
                <span key={n} aria-hidden className={`block h-1.5 flex-1 -skew-x-12 rounded-[1px] ${n <= ratings[key] ? "bg-primary" : "bg-foreground/15"}`} />
              ))}
            </dd>
          </div>
        ))}
      </dl>
    );
  }
  return (
    <dl className={`flex flex-col gap-1.5 ${className ?? ""}`}>
      {PILLARS.map(([key, name]) => (
        <div key={key} className="flex items-center justify-between gap-4">
          <dt className="label text-xs text-muted-foreground">{name}</dt>
          <dd className="relative flex gap-1">
            <span className="sr-only">{ratings[key]} of 5</span>
            {[1, 2, 3, 4, 5].map((n) => (
              <span key={n} aria-hidden className={`block h-2 w-5 -skew-x-12 rounded-[1px] ${n <= ratings[key] ? "bg-primary" : "bg-foreground/15"}`} />
            ))}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/**
 * "In the box": the full spread with numbered pins on each part, and a
 * matching list. Asymmetric on desktop: big image left, text right.
 */
export function InTheBox({ head = true, className }: { head?: boolean; className?: string } = {}) {
  return (
    <div className={cn("grid gap-6 lg:grid-cols-12 lg:grid-rows-[auto_1fr] lg:gap-x-10 lg:gap-y-6", className)}>
      {head && (
        <div className="lg:col-span-4 lg:col-start-9 lg:row-start-1">
          <SectionHead title="Built to be opened." />
        </div>
      )}
      <div className="relative self-center lg:col-span-8 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:-ml-6">
        {/* Soft glow so the cut-out spread sits on something. */}
        <div className="absolute inset-[8%] -z-10 rounded-full bg-primary/15 blur-3xl" aria-hidden />
        <SlotImage slot="spread" sizes="(min-width: 1024px) 66vw, 100vw" className="rounded-none" />
        <ol aria-hidden>
          {IN_THE_BOX.map((item, i) => (
            <li
              key={item.name}
              className="display absolute grid size-6 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-primary text-sm leading-none text-primary-foreground shadow-lg ring-4 ring-background/50 sm:size-8 sm:text-lg"
              style={{ left: `${item.x}%`, top: `${item.y}%` }}
            >
              {i + 1}
            </li>
          ))}
        </ol>
      </div>
      <div className={cn("flex flex-col gap-6 lg:col-span-4 lg:col-start-9", head ? "lg:row-start-2" : "lg:row-span-2 lg:row-start-1 lg:self-center")}>
        <ol className="grid gap-x-5 gap-y-3 sm:grid-cols-2 lg:grid-cols-1">
          {IN_THE_BOX.map((item, i) => (
            <li key={item.name} className="grid grid-cols-[1.75rem_1fr] gap-x-3 border-t pt-2.5">
              <span className="display text-2xl leading-none text-primary">{i + 1}</span>
              <div>
                <h3 className="display text-xl leading-tight">{item.name}</h3>
                <p className="text-sm text-muted-foreground">{item.detail}</p>
              </div>
            </li>
          ))}
        </ol>
        <p className="label text-xs text-muted-foreground">Plus an adaptive soundtrack via Pocket Bard. Break the seal, read the brief, run the table.</p>
      </div>
    </div>
  );
}
