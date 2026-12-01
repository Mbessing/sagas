import Link from "next/link";
import Image from "next/image";
import {
  Bike, Car, Castle, ChefHat, ChevronDown, ChevronRight, Clock, DoorClosed, FlaskConical, GraduationCap, Map,
  PlugZap, ShieldUser, Stethoscope, TrainFront, Users, UserRound, type LucideIcon,
} from "lucide-react";
import { AccentTitle, SagaPoster } from "./sections";
import { Price } from "./price";
import { Button } from "./ui/button";
import { Zoom } from "./lightbox";
import { IMAGES } from "@/lib/images";
import { SAGAS, type Product } from "@/lib/products";
import { FLATLAY_PINS, type SagaDetails } from "@/lib/saga-details";
import { cn } from "@/lib/utils";

/* ---------- Hero facts: one slim row of icon + label ---------- */

export function SagaFacts({ product }: { product: Product }) {
  const facts: [LucideIcon, string][] = [
    [Users, "3–6 players + DM"],
    [Clock, "4–5 hours"],
    [UserRound, `6 ready-made ${product.cast.toLowerCase()}s`],
    [GraduationCap, "First-time DM friendly"],
  ];
  return (
    <ul className="label grid grid-cols-2 gap-x-4 gap-y-2.5 text-xs text-muted-foreground sm:flex sm:flex-wrap sm:gap-x-5">
      {facts.map(([Icon, label]) => (
        <li key={label} className="flex min-w-0 items-center gap-2 leading-snug sm:whitespace-nowrap">
          <Icon className="size-4 shrink-0 text-primary" aria-hidden />
          {label}
        </li>
      ))}
    </ul>
  );
}

/* ---------- Section shell: alternating plain / raised bands ---------- */

export function Band({ id, raised, doodles, children, className }: { id?: string; raised?: boolean; doodles?: boolean; children: React.ReactNode; className?: string }) {
  return (
    <section id={id} className={cn("gutter scroll-mt-16", raised && "bg-muted/40", doodles && "doodles")}>
      <div className={cn("shell flex flex-col gap-8 py-12 md:gap-10 md:py-16", className)}>{children}</div>
    </section>
  );
}

/* ---------- The story ---------- */

export function SagaStory({ product, details }: { product: Product; details: SagaDetails }) {
  return (
    <Band raised className="md:grid md:grid-cols-[1.1fr_1fr] md:items-center md:gap-14">
      <div className="flex flex-col gap-5">
        <p className="label text-primary">The story</p>
        <AccentTitle title={details.storyTitle} />
        <p className="text-lg leading-relaxed sm:text-xl">{product.tagline}</p>
        {details.story.map((p) => <p key={p.slice(0, 24)} className="max-w-prose leading-relaxed text-muted-foreground">{p}</p>)}
      </div>
      <div className="mx-auto w-full max-w-[360px] md:mr-0 md:max-w-[400px]">
        <Zoom slots={[product.poster]}><SagaPoster saga={product} sizes="(min-width: 768px) 40vw, 100vw" /></Zoom>
      </div>
    </Band>
  );
}

/* ---------- What you'll face ---------- */

const SCENE_ICON: Record<string, LucideIcon> = { train: TrainFront, car: Car, flask: FlaskConical, castle: Castle };

export function SagaScenes({ details }: { details: SagaDetails }) {
  return (
    <Band>
      <div className="flex flex-col gap-3">
        <AccentTitle title="What you'll face." />
        <p className="max-w-2xl text-muted-foreground">Four scenes, one night. Nothing here goes past the setup, so the twists stay at the table.</p>
      </div>
      <ol className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 [scrollbar-width:none] md:mx-0 md:grid md:grid-cols-2 md:overflow-visible md:px-0 lg:grid-cols-4">
        {details.scenes.map((s) => {
          const Icon = SCENE_ICON[s.icon];
          return (
            <li key={s.title} className="surface flex w-[78%] shrink-0 snap-center flex-col overflow-hidden md:w-auto">
              {/* PLACEHOLDER: scene art. Until it exists, a quiet tile with the scene's icon. */}
              <div className="relative grid aspect-[4/3] place-items-center overflow-hidden bg-[color-mix(in_oklab,var(--foreground)_88%,var(--primary))] text-background">
                <div className="absolute inset-0 opacity-25" style={{ background: "radial-gradient(circle at 70% 30%, var(--primary), transparent 60%)" }} aria-hidden />
                <Icon className="relative size-14 opacity-80" strokeWidth={1.25} aria-hidden />
                <span className="label absolute bottom-3 left-4 text-[0.65rem] opacity-60">Scene art coming</span>
              </div>
              <div className="flex flex-col gap-1.5 p-5">
                <span className="label text-xs text-primary">{s.act}</span>
                <h3 className="display text-2xl leading-tight">{s.title}</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">{s.line}</p>
              </div>
            </li>
          );
        })}
      </ol>
    </Band>
  );
}

/* ---------- The characters ---------- */

const CHARACTER_ICON: Record<string, LucideIcon> = { nurse: Stethoscope, electrician: PlugZap, courier: Bike, bouncer: DoorClosed, police: ShieldUser, chef: ChefHat };

export function SagaCharacters({ product, details }: { product: Product; details: SagaDetails }) {
  return (
    <Band raised>
      <div className="flex flex-col gap-3">
        <AccentTitle title={`Pick your ${product.cast.toLowerCase()}.`} />
        <p className="max-w-2xl text-muted-foreground">Six ready-made characters, each on their own sheet. Hand them out and start playing: no character building needed.</p>
      </div>
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 lg:gap-4">
        {details.characters.map((c) => {
          const Icon = CHARACTER_ICON[c.icon];
          return (
            <li key={c.role} className="surface flex items-start gap-4 p-4">
              {/* PLACEHOLDER: portrait art. */}
              <span className="grid size-14 shrink-0 place-items-center rounded-full bg-primary/10 text-primary" aria-hidden>
                <Icon className="size-6" strokeWidth={1.5} />
              </span>
              <div className="flex min-w-0 flex-col gap-1">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="display text-xl leading-tight">{c.role}</h3>
                  <span className="label shrink-0 text-[0.65rem] text-primary">{c.tag}</span>
                </div>
                <p className="label text-xs text-muted-foreground">{c.name}</p>
                <p className="text-sm leading-relaxed text-muted-foreground">{c.line}</p>
              </div>
            </li>
          );
        })}
      </ul>
    </Band>
  );
}

/* ---------- Labelled flat-lay ---------- */

export function SagaFlatlay({ product }: { product: Product }) {
  const img = IMAGES.spread;
  if (!img.src || product.handle !== "day-zero") return null;
  return (
    <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr] lg:items-center lg:gap-10">
      <div className="relative">
        <Image src={img.src} alt={img.alt} width={img.width} height={img.height} sizes="(min-width: 1024px) 60vw, 100vw" className="h-auto w-full" />
        {FLATLAY_PINS.map((p) => (
          <span
            key={p.n}
            className="label absolute grid size-7 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-primary text-xs text-primary-foreground shadow-md ring-2 ring-background"
            style={{ left: `${p.x}%`, top: `${p.y}%` }}
            aria-hidden
          >
            {p.n}
          </span>
        ))}
      </div>
      <ol className="grid grid-cols-1 gap-x-6 sm:grid-cols-2 lg:grid-cols-1">
        {FLATLAY_PINS.map((p) => (
          <li key={p.n} className="flex items-center gap-3 border-b py-2.5">
            <span className="label grid size-6 shrink-0 place-items-center rounded-full bg-primary text-[0.7rem] text-primary-foreground">{p.n}</span>
            {p.label}
          </li>
        ))}
        <li className="flex items-center gap-3 border-b py-2.5">
          <span className="label grid size-6 shrink-0 place-items-center rounded-full border border-primary text-[0.7rem] text-primary">+</span>
          Original soundtrack, by QR code
        </li>
      </ol>
    </div>
  );
}

/* ---------- Saga FAQ: same accordion as the home page ---------- */

export function SagaFaq({ details }: { details: SagaDetails }) {
  const items = details.faq;
  const half = Math.ceil(items.length / 2);
  const item = (f: { q: string; a: string }) => (
    <details key={f.q} className="group border-b">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 [&::-webkit-details-marker]:hidden">
        <span className="display text-xl leading-tight sm:text-2xl lg:text-xl xl:text-2xl">{f.q}</span>
        <ChevronDown className="size-5 shrink-0 text-primary transition-transform duration-300 group-open:rotate-180" aria-hidden />
      </summary>
      <p className="pb-5 leading-relaxed text-muted-foreground">{f.a}</p>
    </details>
  );
  return (
    <div className="grid gap-x-12 sm:grid-cols-2 sm:items-start">
      <div>{items.slice(0, half).map(item)}</div>
      <div>{items.slice(half).map(item)}</div>
    </div>
  );
}

/* ---------- Pairs well with: the other Sagas, the map add-on, and (shop) the bundle ---------- */

/** PLACEHOLDER prices: folding-board maps add-on (decided DKK 249) and a three-Saga Core bundle. */
const MAPS_ADDON = 249;
const BUNDLE = { price: 1399, regular: 549 * 3 };

export function PairsWell({ product }: { product: Product }) {
  const others = SAGAS.filter((s) => s.handle !== product.handle);
  return (
    <ul className="pairs-grid grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {others.map((s) => (
        <li key={s.handle} className="surface flex flex-col overflow-hidden">
          <Link href={`/one-shots/${s.handle}`} className="group block overflow-hidden" aria-label={`See ${s.title}`}>
            <div className="transition-transform duration-300 group-hover:scale-[1.03]"><SagaPoster saga={s} crop sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw" /></div>
          </Link>
          <div className="flex flex-1 flex-col gap-1.5 p-5">
            <span className="label text-xs text-primary">{s.theme}</span>
            <h3 className="display text-2xl leading-none">{s.title}</h3>
            <p className="mb-4 text-sm text-muted-foreground">{s.hook}</p>
            <Button asChild variant="outline" className="mt-auto w-full"><Link href={`/one-shots/${s.handle}`}>See one-shot <ChevronRight /></Link></Button>
          </div>
        </li>
      ))}
      <li className="surface flex flex-col overflow-hidden">
        {/* PLACEHOLDER: product photo of the folding boards. */}
        <div className="grid aspect-[4/3] place-items-center bg-muted text-primary"><Map className="size-14" strokeWidth={1.25} aria-hidden /></div>
        <div className="flex flex-1 flex-col gap-1.5 p-5">
          <span className="label text-xs text-primary">Add-on</span>
          <h3 className="display text-2xl leading-none">Folding-board maps</h3>
          <p className="text-sm text-muted-foreground">The three battle maps as sturdy folding game boards, for tables that see a lot of play.</p>
          <p className="label mt-auto pt-3 tabular-nums"><Price dkk={MAPS_ADDON} /></p>
        </div>
      </li>
      {/* Shop stage only. */}
          <li className="stage-shop surface flex flex-col overflow-hidden">
            {/* PLACEHOLDER: bundle offer, price not decided. */}
            <div className="grid aspect-[4/3] grid-cols-3 gap-1 bg-muted p-3">
              {SAGAS.map((s) => <div key={s.handle} className="overflow-hidden"><SagaPoster saga={s} crop sizes="10vw" /></div>)}
            </div>
            <div className="flex flex-1 flex-col gap-1.5 p-5">
              <span className="label text-xs text-primary">Bundle</span>
              <h3 className="display text-2xl leading-none">All three Sagas</h3>
              <p className="text-sm text-muted-foreground">Day Zero, Stealing Mjölnir and Nine Days Dead, all in Core.</p>
              <p className="label mt-auto pt-3 tabular-nums"><Price dkk={BUNDLE.price} /> <s className="ml-1 opacity-60"><Price dkk={BUNDLE.regular} /></s></p>
            </div>
          </li>
    </ul>
  );
}
