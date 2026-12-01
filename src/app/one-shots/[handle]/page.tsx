import type { Metadata } from "next";
import { jsonLd, OG, pageMeta } from "@/lib/seo";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BuyBox } from "@/components/buy-box";
import { SlotImage } from "@/components/slot-image";
import { Zoom } from "@/components/lightbox";
import { AccentTitle, BoxContents, PlayStyle, SagaLid, SagaPoster } from "@/components/sections";
import { Band, PairsWell, SagaCharacters, SagaFacts, SagaFaq, SagaFlatlay, SagaScenes, SagaStory } from "@/components/saga-page";
import { TierTable } from "@/components/tier-table";
import { ExplainerVideo } from "@/components/explainer-video";
import { SAGA_DETAILS } from "@/lib/saga-details";
import { ChevronRight } from "lucide-react";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { Badge } from "@/components/ui/badge";
import { PRODUCTS } from "@/lib/products";
import { IMAGES } from "@/lib/images";
import { SITE } from "@/lib/site";
import { Staged } from "@/components/staged";
import { SignupForm } from "@/components/signup-form";

type Params = { handle: string };

export function generateStaticParams() {
  return PRODUCTS.map((p) => ({ handle: p.handle }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { handle } = await params;
  const product = PRODUCTS.find((p) => p.handle === handle);
  if (!product) return {};
  return pageMeta({
    title: `${product.title}: ${product.theme.toLowerCase()} one-shot for 5E`,
    description: `${product.hook} A complete 5E-compatible one-shot in a box for 3–6 players and a DM.`,
    path: `/one-shots/${product.handle}`,
    image: OG.saga(product.handle, product.title),
  });
}

const GALLERY = [
  { slot: "gmScreen", label: "The box", pattern: "repeating-linear-gradient(90deg, var(--card) 0 30%, var(--muted) 30% 33%)" },
  { slot: "mapsTokens", label: "Tokens", pattern: "repeating-linear-gradient(0deg, var(--muted) 0 23px, var(--border) 23px 24px), repeating-linear-gradient(90deg, transparent 0 23px, var(--border) 23px 24px)" },
  { slot: "heroSheets", label: "Survivors", pattern: "radial-gradient(circle at 30% 40%, var(--primary) 0 14%, transparent 15%), radial-gradient(circle at 65% 60%, var(--accent) 0 14%, transparent 15%), var(--muted)" },
] as const;

/** Main image plus the gallery, paged through together in the lightbox. */
const LIVE_SET = ["spread", ...GALLERY.map((g) => g.slot)] as const;

export default async function ProductPage({ params, searchParams }: { params: Promise<Params>; searchParams: Promise<{ edition?: string }> }) {
  const { handle } = await params;
  const product = PRODUCTS.find((p) => p.handle === handle);
  if (!product) notFound();
  const { edition } = await searchParams;
  const live = product.status === "pre-order";
  const details = SAGA_DETAILS[product.handle];

  return (
    <>
      <SiteHeader />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLd({
          "@context": "https://schema.org",
          "@type": "Product",
          name: product.title,
          description: [product.tagline, ...product.description].join(" "),
          image: [`${SITE.url}${IMAGES[product.poster].src ?? OG.saga(product.handle, product.title).url}`],
          brand: { "@type": "Brand", name: SITE.name },
          category: "Tabletop role-playing game adventure",
          url: `${SITE.url}/one-shots/${product.handle}`,
        })}
      />
      <main>
        <div className="gutter">
          <nav aria-label="Breadcrumb" className="shell label flex gap-2 pt-6 text-muted-foreground">
            <Link href="/" className="hover:text-foreground">Home</Link><span aria-hidden>/</span><span className="text-foreground">{product.title}</span>
          </nav>
          <div className="shell grid gap-10 py-8 md:grid-cols-[1.1fr_1fr] md:items-start">
            {/* Gallery */}
            <div className="flex min-w-0 flex-col gap-3 md:sticky md:top-24">
              {live ? <Zoom slots={LIVE_SET} clip={false}><SlotImage slot="spread" className="rounded-none" fallback={<SlotImage slot="heroBox" fallback={<SagaLid saga={product} priority sizes="(min-width: 768px) 55vw, 100vw" />} priority sizes="(min-width: 768px) 55vw, 100vw" />} priority sizes="(min-width: 768px) 55vw, 100vw" /></Zoom> : <div className="mx-auto w-full max-w-[480px]"><Zoom slots={[product.poster]}><SagaPoster saga={product} priority sizes="(min-width: 768px) 40vw, 100vw" /></Zoom></div>}
              {live && <ul className="grid grid-cols-3 gap-3">
                {GALLERY.map((g, i) => (
                  <li key={g.label} className="flex flex-col gap-1">
                    <Zoom slots={LIVE_SET} index={i + 1}><SlotImage slot={g.slot} sizes="(min-width: 768px) 18vw, 33vw" fallback={<div className="aspect-square rounded-md border" style={{ background: g.pattern }} aria-hidden />} /></Zoom>
                    <span className="label text-[0.6rem] text-muted-foreground">{g.label}</span>
                  </li>
                ))}
              </ul>}
            </div>

            {/* Details + buy box */}
            <div className="flex min-w-0 flex-col gap-6">
              <div className="flex flex-col gap-3">
                <div className="flex flex-wrap gap-2">{live ? <Staged pre={<Badge>Kickstarter</Badge>} ks={<Badge>Kickstarter</Badge>} shop={<Badge>In stock</Badge>} /> : <Badge variant="secondary">In development</Badge>}<Badge variant="outline">5e compatible</Badge></div>
                <p className="label text-primary">{product.theme}</p>
                <h1 className="display text-5xl sm:text-6xl">{product.title}</h1>
                <p className="text-lg">{product.hook}</p>
              </div>
              <SagaFacts product={product} />
              <PlayStyle ratings={product.ratings} className="surface max-w-sm p-4" />
              {live ? (
                <BuyBox product={product} initialEdition={edition} />
              ) : (
                <div className="surface flex flex-col gap-3 p-5">
                  <p className="label">Hear first when {product.title} is ready</p>
                  <SignupForm source={`saga-${product.handle}`} cta="Notify me" note="One email when it opens for backing. Nothing else." />
                </div>
              )}
            </div>
          </div>
        </div>

        {details && <SagaStory product={product} details={details} />}
        {details && <SagaScenes details={details} />}
        {details && <SagaCharacters product={product} details={details} />}

        {/* What's in the box: labelled flat-lay, then the tier table (buttons add this one-shot in the shop) */}
        <Band id="whats-in-the-box" doodles={!details} raised={!details}>
          <div className="flex flex-col gap-3">
            <AccentTitle title="What's in the box." />
            <p className="max-w-2xl text-muted-foreground">Everything for the night, made for {product.title}. Pick the edition that suits your table.</p>
          </div>
          <SagaFlatlay product={product} />
          {live ? <TierTable saga={product.handle} /> : <BoxContents />}
        </Band>

        <Band raised>
          <AccentTitle title="How it works." />
          <div className="mx-auto w-full max-w-4xl"><ExplainerVideo /></div>
        </Band>

        {details && (
          <Band>
            <AccentTitle title="Quick answers." />
            <SagaFaq details={details} />
            <Link href="/faq" className="label inline-flex items-center gap-1 text-sm text-primary hover:underline">All questions <ChevronRight className="size-4" aria-hidden /></Link>
          </Band>
        )}

        <Band raised>
          <AccentTitle title="Pairs well with." />
          <PairsWell product={product} />
        </Band>
      </main>
      <SiteFooter />
    </>
  );
}
