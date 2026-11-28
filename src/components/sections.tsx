import Link from "next/link";
import { Check } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { BOX_CONTENTS, FAQ, TESTIMONIALS } from "@/lib/content";
import { formatPrice, SAGA_I } from "@/lib/products";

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
                <p className="display text-4xl tabular-nums">{ed.earlyBird ? formatPrice(ed.earlyBird) : formatPrice(ed.price)}</p>
                {ed.earlyBird && <p className="text-sm text-muted-foreground"><s>{formatPrice(ed.price)}</s> after launch</p>}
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
