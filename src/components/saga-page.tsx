import Link from "next/link";
import { ChevronRight, Clock, GraduationCap, Users, UserRound, type LucideIcon } from "lucide-react";
import { AccentTitle, SagaPoster } from "./sections";
import { Button } from "./ui/button";
import { Zoom } from "./lightbox";
import { SAGAS, type Product } from "@/lib/products";
import { type SagaDetails } from "@/lib/saga-details";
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

/* ---------- More one-shots: the other two ---------- */

export function MoreSagas({ product }: { product: Product }) {
  const others = SAGAS.filter((s) => s.handle !== product.handle);
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:gap-6">
      {others.map((s) => (
        <li key={s.handle} className="surface grid grid-cols-[38%_1fr] overflow-hidden">
          <Link href={`/one-shots/${s.handle}`} className="group block overflow-hidden" aria-label={`See ${s.title}`}>
            <div className="h-full transition-transform duration-300 group-hover:scale-[1.03] [&_img]:h-full [&_img]:object-cover"><SagaPoster saga={s} crop sizes="(min-width: 640px) 20vw, 40vw" /></div>
          </Link>
          <div className="flex min-w-0 flex-col gap-1.5 p-5">
            <span className="label text-xs text-primary">{s.theme}</span>
            <h3 className="display text-2xl leading-none">{s.title}</h3>
            <p className="mb-4 text-sm text-muted-foreground">{s.hook}</p>
            <Button asChild variant="outline" className="mt-auto w-full"><Link href={`/one-shots/${s.handle}`}>See one-shot <ChevronRight /></Link></Button>
          </div>
        </li>
      ))}
    </ul>
  );
}
