import Link from "next/link";
import { Check } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { BOX_CONTENTS, FAQ, TESTIMONIALS } from "@/lib/content";
import { SAGA_I, SAGAS, type Product } from "@/lib/products";
import { ChevronRight, Layers, MapPin, Package } from "lucide-react";
import { BoxLid } from "./box-lid";
import { SlotImage } from "./slot-image";
import { Price } from "./price";

export function SectionHead({ eyebrow, title, intro }: { eyebrow: string; title: string; intro?: string }) {
  return (
    <div className="flex max-w-2xl flex-col gap-3">
      <p className="label text-primary">{eyebrow}</p>
      <h2 className="display text-4xl sm:text-5xl">{title}</h2>
      {intro && <p className="text-muted-foreground">{intro}</p>}
    </div>
  );
}

export function BoxContents() {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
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
        const featured = ed.id === "host";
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
                <p className="label text-muted-foreground">Early bird</p>
                <p className="display text-4xl tabular-nums"><Price dkk={ed.earlyBird ?? ed.price} /></p>
                {ed.earlyBird && <p className="text-sm text-muted-foreground"><s><Price dkk={ed.price} /></s> after launch</p>}
              </div>
              <Button asChild variant={featured ? "default" : "outline"}>
                <Link href={`/sagas/${SAGA_I.handle}?edition=${ed.id}`}>Choose {ed.name}</Link>
              </Button>
            </div>
          </Card>
        );
      })}
    </div>
  );
}

export function Testimonials() {
  if (TESTIMONIALS.length === 0) return null;
  return (
    <ul className="grid gap-5 md:grid-cols-3">
      {TESTIMONIALS.map((t) => (
        <li key={t.quote} className="surface flex flex-col gap-4 p-6">
          <p className="display text-2xl">&ldquo;{t.quote}&rdquo;</p>
          <p className="label mt-auto text-muted-foreground">{t.name} · {t.context}</p>
        </li>
      ))}
    </ul>
  );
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
          <p className="mt-3 max-w-prose text-muted-foreground">{f.a}</p>
        </details>
      ))}
    </div>
  );
}

/** A Saga's lid: the lid image once one is set, otherwise the drawn lid. */
export function SagaLid({ saga, priority, sizes }: { saga: Product; priority?: boolean; sizes?: string }) {
  return <SlotImage slot={saga.slot} priority={priority} sizes={sizes} fallback={<BoxLid title={saga.title} number={saga.numeral} art={saga.lid} />} />;
}

const DIFFICULTY_STYLE: Record<Product["difficulty"], string> = {
  Easy: "bg-secondary text-secondary-foreground",
  Medium: "bg-accent text-accent-foreground",
  Hard: "bg-primary text-primary-foreground",
};

export function DifficultyTag({ level, className }: { level: Product["difficulty"]; className?: string }) {
  return <span className={`label rounded-sm px-2 py-1 text-[0.65rem] ${DIFFICULTY_STYLE[level]} ${className ?? ""}`}>{level}</span>;
}

/** The line-up as shop tiles: lid, difficulty, promo strip, case number, price, "See Saga". */
export function SagaGrid() {
  return (
    <ul className="grid gap-6 md:grid-cols-3">
      {SAGAS.map((saga) => (
        <li key={saga.handle} className="surface flex min-w-0 flex-col overflow-hidden">
          <Link href={`/sagas/${saga.handle}`} className="group relative block overflow-hidden" aria-label={`See Saga #${saga.number}: ${saga.title}`}>
            <div className="transition-transform duration-300 group-hover:scale-[1.03]">
              <SagaLid saga={saga} sizes="(min-width: 768px) 33vw, 100vw" />
            </div>
            <DifficultyTag level={saga.difficulty} className="absolute left-3 top-3 shadow" />
          </Link>
          <p className={`label px-4 py-2.5 text-center text-xs ${saga.status === "pre-order" ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground"}`}>
            {saga.promo}
          </p>
          <div className="flex flex-1 flex-col gap-2 p-5">
            <div className="flex items-center justify-between gap-3">
              <span className="label text-muted-foreground">Saga #{saga.number}</span>
              <span className="label text-primary">{saga.theme}</span>
            </div>
            <h3 className="display text-3xl">{saga.title}</h3>
            <p className="text-[0.95rem] text-muted-foreground">{saga.hook}</p>
            <p className="label mt-1 tabular-nums">
              {saga.status === "pre-order" ? <>From <Price dkk={saga.editions[0].earlyBird ?? saga.editions[0].price} /></> : <>Planned <Price dkk={saga.editions[0].price} /></>}
            </p>
            <Button asChild className="mt-auto w-full" variant={saga.status === "pre-order" ? "default" : "outline"}>
              <Link href={`/sagas/${saga.handle}`}>See Saga <ChevronRight /></Link>
            </Button>
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Three quick facts under the hero. */
export function UspRow() {
  const items = [
    { icon: MapPin, title: "Designed in Denmark", body: "Written, drawn and playtested in Copenhagen." },
    { icon: Layers, title: "7 parts, one night", body: "Manual, maps, tokens, sheets, dice, screen and soundtrack." },
    { icon: Package, title: <>From <Price dkk={499} /></>, body: "Planned early-bird price. One box, everything inside." },
  ];
  return (
    <ul className="grid gap-4 md:grid-cols-3">
      {items.map(({ icon: Icon, title, body }, i) => (
        <li key={i} className="surface flex items-start gap-4 p-5">
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground"><Icon className="size-5" aria-hidden /></span>
          <div className="flex flex-col gap-1">
            <p className="display text-2xl leading-tight">{title}</p>
            <p className="text-sm text-muted-foreground">{body}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Real groups playing. Placeholders until playtest photos exist (never stock or AI people). */
export function TablePhotos() {
  const slots = ["tablePhoto1", "tablePhoto2", "tablePhoto3"] as const;
  return (
    <ul className="grid gap-4 md:grid-cols-3">
      {slots.map((slot) => (
        <li key={slot}>
          <SlotImage
            slot={slot}
            sizes="(min-width: 768px) 33vw, 100vw"
            className="aspect-[3/2]"
            fallback={
              <div className="grid aspect-[3/2] place-items-center rounded-md border border-dashed p-4 text-center" style={{ background: "repeating-linear-gradient(135deg, var(--muted) 0 10px, transparent 10px 20px)" }}>
                <span className="label text-muted-foreground">Playtest photo coming</span>
              </div>
            }
          />
        </li>
      ))}
    </ul>
  );
}
