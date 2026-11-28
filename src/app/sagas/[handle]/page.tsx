import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BuyBox } from "@/components/buy-box";
import { SlotImage } from "@/components/slot-image";
import { BoxContents, FaqList, SagaLid, SectionHead } from "@/components/sections";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { Badge } from "@/components/ui/badge";
import { NIGHT_STEPS } from "@/lib/content";
import { PRODUCTS } from "@/lib/products";
import { ContentsSpread } from "@/components/contents-spread";
import { DifficultyTag } from "@/components/sections";
import { SignupForm } from "@/components/signup-form";

type Params = { handle: string };

export function generateStaticParams() {
  return PRODUCTS.map((p) => ({ handle: p.handle }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { handle } = await params;
  const product = PRODUCTS.find((p) => p.handle === handle);
  if (!product) return {};
  return { title: `${product.saga}: ${product.title} · Sagas`, description: product.tagline };
}

const GALLERY = [
  { slot: "gmScreen", label: "GM screen", pattern: "repeating-linear-gradient(90deg, var(--card) 0 30%, var(--muted) 30% 33%)" },
  { slot: "mapsTokens", label: "Battle map", pattern: "repeating-linear-gradient(0deg, var(--muted) 0 23px, var(--border) 23px 24px), repeating-linear-gradient(90deg, transparent 0 23px, var(--border) 23px 24px)" },
  { slot: "heroSheets", label: "Heroes", pattern: "radial-gradient(circle at 30% 40%, var(--primary) 0 14%, transparent 15%), radial-gradient(circle at 65% 60%, var(--accent) 0 14%, transparent 15%), var(--muted)" },
] as const;

export default async function ProductPage({ params, searchParams }: { params: Promise<Params>; searchParams: Promise<{ edition?: string }> }) {
  const { handle } = await params;
  const product = PRODUCTS.find((p) => p.handle === handle);
  if (!product) notFound();
  const { edition } = await searchParams;
  const live = product.status === "pre-order";

  return (
    <>
      <SiteHeader />
      <main className="pb-16">
        <div className="gutter">
          <nav aria-label="Breadcrumb" className="shell label flex gap-2 pt-6 text-muted-foreground">
            <Link href="/" className="hover:text-foreground">Home</Link><span aria-hidden>/</span><span className="text-foreground">{product.saga}</span>
          </nav>
          <div className="shell grid gap-10 py-8 md:grid-cols-[1.1fr_1fr] md:items-start">
            {/* Gallery */}
            <div className="flex min-w-0 flex-col gap-3 md:sticky md:top-24">
              {live ? <SlotImage slot="heroBox" fallback={<SagaLid saga={product} priority sizes="(min-width: 768px) 55vw, 100vw" />} priority sizes="(min-width: 768px) 55vw, 100vw" /> : <SagaLid saga={product} priority sizes="(min-width: 768px) 55vw, 100vw" />}
              {live && <ul className="grid grid-cols-3 gap-3">
                {GALLERY.map((g) => (
                  <li key={g.label} className="flex flex-col gap-1">
                    <SlotImage slot={g.slot} sizes="(min-width: 768px) 18vw, 33vw" fallback={<div className="aspect-square rounded-md border" style={{ background: g.pattern }} aria-hidden />} />
                    <span className="label text-[0.6rem] text-muted-foreground">{g.label}</span>
                  </li>
                ))}
              </ul>}
              <p className="text-xs text-muted-foreground">{live ? "Prototype art. Photos of the finished box come with the Kickstarter." : "Concept lid. Final art comes later."}</p>
            </div>

            {/* Details + buy box */}
            <div className="flex min-w-0 flex-col gap-6">
              <div className="flex flex-col gap-3">
                <div className="flex flex-wrap gap-2">{live ? <Badge>Kickstarter</Badge> : <Badge variant="secondary">In development</Badge>}<DifficultyTag level={product.difficulty} /><Badge variant="outline">{product.theme}</Badge><Badge variant="outline">5e compatible</Badge></div>
                <p className="label text-primary">Saga #{product.number} · {product.saga}</p>
                <h1 className="display text-5xl sm:text-6xl">{product.title}</h1>
                <p className="text-lg">{product.tagline}</p>
                {product.description.map((d) => <p key={d} className="text-muted-foreground">{d}</p>)}
              </div>
              {live ? (
                <BuyBox product={product} initialEdition={edition} />
              ) : (
                <div className="surface flex flex-col gap-3 p-5">
                  <p className="label">Hear first when {product.title} is ready</p>
                  <SignupForm source={`saga-${product.number}`} cta="Notify me" note="One email when it opens for backing. Nothing else." />
                </div>
              )}
            </div>
          </div>
        </div>

        <section className="gutter border-t bg-muted/40">
          <div className="shell flex flex-col gap-10 py-16">
            <div className="grid items-center gap-10 md:grid-cols-[1fr_1.2fr]">
              <SectionHead eyebrow="In the box" title="Everything for the night." intro={`The same seven parts in every Saga, drawn and written for ${product.title}.`} />
              <div className="mx-auto w-full max-w-[420px]"><ContentsSpread saga={product} /></div>
            </div>
            <BoxContents />
          </div>
        </section>

        <section className="gutter border-t">
          <div className="shell grid gap-10 py-16 md:grid-cols-2">
            <div className="flex flex-col gap-6">
              <SectionHead eyebrow="The details" title="Specs." />
              <dl className="flex flex-col">
                {product.specs.map(([k, v]) => (
                  <div key={k} className="grid grid-cols-[130px_1fr] gap-3 border-b py-3">
                    <dt className="label text-muted-foreground">{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <div className="flex flex-col gap-6">
              <SectionHead eyebrow="How a night goes" title="Three steps." />
              <ol className="flex flex-col gap-5">
                {NIGHT_STEPS.map((s, i) => (
                  <li key={s.title} className="grid grid-cols-[3rem_1fr] gap-3">
                    <span className="display text-4xl text-primary">{i + 1}</span>
                    <div><h3 className="display text-2xl">{s.title}</h3><p className="text-muted-foreground">{s.detail}</p></div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        <section className="gutter border-t">
          <div className="shell grid gap-10 py-16 md:grid-cols-[1fr_1.4fr]">
            <SectionHead eyebrow="Questions" title="Good to know." />
            <FaqList />
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
