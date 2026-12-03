import Link from "next/link";
import Image from "next/image";
import { ChevronDown, ChevronRight } from "lucide-react";
import { AccentTitle, SagaPoster } from "./sections";
import { IMAGES } from "@/lib/images";
import { Button } from "./ui/button";
import { Zoom } from "./lightbox";
import { SAGAS, type Product } from "@/lib/products";
import { type SagaDetails } from "@/lib/saga-details";
import { cn } from "@/lib/utils";

/* ---------- Section shell: alternating plain / raised bands ---------- */

export function Band({ id, raised, doodles, children, className }: { id?: string; raised?: boolean; doodles?: boolean; children: React.ReactNode; className?: string }) {
  return (
    <section id={id} className={cn("gutter scroll-mt-16", raised && "bg-muted/40", doodles && "doodles")}>
      <div className={cn("shell flex flex-col gap-8 py-12 md:gap-10 md:py-16", className)}>{children}</div>
    </section>
  );
}

/* ---------- The story: a few sentences and one wide atmosphere picture ---------- */

export function SagaStory({ product, details }: { product: Product; details: SagaDetails }) {
  const img = IMAGES[details.storyImage];
  return (
    <Band raised>
      <div className="flex max-w-3xl flex-col gap-5">
        <p className="label text-primary">The story</p>
        <AccentTitle title={details.storyTitle} />
        <p className="text-lg leading-relaxed sm:text-xl">{product.tagline}</p>
        {details.story.map((p) => <p key={p.slice(0, 24)} className="max-w-prose leading-relaxed text-muted-foreground">{p}</p>)}
      </div>
      {img.src && (
        <Zoom slots={[details.storyImage]} clip={false} className="hover:[&_img]:scale-100">
          <div className="relative aspect-[16/9] overflow-hidden rounded-md bg-muted md:aspect-[21/9]">
            <Image src={img.src} alt={img.alt} fill sizes="(min-width: 1280px) 1200px, 100vw" className="object-cover" />
          </div>
        </Zoom>
      )}
    </Band>
  );
}

/* ---------- Quick answers: three questions until real reviews take this spot ---------- */

export function SagaFaq({ items }: { items: SagaDetails["faq"] }) {
  return (
    <div className="md:grid md:grid-cols-[1fr_1.4fr] md:items-start md:gap-14">
      <AccentTitle title="Quick answers." />
      <div className="mt-6 md:mt-0">
        {items.map((f) => (
          <details key={f.q} className="group border-b first:border-t">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 [&::-webkit-details-marker]:hidden">
              <span className="display text-xl leading-tight sm:text-2xl">{f.q}</span>
              <ChevronDown className="size-5 shrink-0 text-primary transition-transform duration-300 group-open:rotate-180" aria-hidden />
            </summary>
            <p className="pb-5 leading-relaxed text-muted-foreground">{f.a}</p>
          </details>
        ))}
      </div>
    </div>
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
