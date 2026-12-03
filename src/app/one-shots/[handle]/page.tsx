import type { Metadata } from "next";
import { jsonLd, OG, pageMeta } from "@/lib/seo";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BuyBox } from "@/components/buy-box";
import { Zoom } from "@/components/lightbox";
import { AccentTitle, BoxContents, InTheBox, PlayStyle, SagaPoster } from "@/components/sections";
import { ProductGallery, type GallerySlide } from "@/components/product-gallery";
import { FromPrice } from "@/components/from-price";
import { Band, MoreSagas, SagaFaq, SagaStory } from "@/components/saga-page";
import { TierTable } from "@/components/tier-table";
import { SAGA_DETAILS } from "@/lib/saga-details";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { PRODUCTS, type Edition } from "@/lib/products";
import { IMAGES } from "@/lib/images";
import { MAKER, SAFETY_LINE, SITE } from "@/lib/site";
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

/** Hero gallery, first slide shown first. PLACEHOLDER: concept renders and AI table photos until real product shots exist. */
const CORE_SLIDES: GallerySlide[] = [
  { slot: "spread", contain: true, label: "Everything in the box" },
  { slot: "tablePhoto1", label: "At the table" },
  { slot: "gmScreen", label: "The box" },
  { slot: "mapsTokens", label: "Tokens" },
  { slot: "heroSheets", label: "Survivor sheets" },
];
/** One set of pictures per edition; the buy box swaps them. */
const GALLERY: Record<Edition["id"], GallerySlide[]> = {
  // PLACEHOLDER: tablet mock-ups of existing art until real screenshots of the files exist.
  digital: [
    { slot: "posterDayZero", tablet: true, label: "The DM manual as a PDF" },
    { slot: "heroSheets", tablet: true, label: "Printable survivor sheets" },
    { slot: "mapsTokens", tablet: true, label: "Maps and tokens in Foundry VTT" },
    { slot: "tablePhoto1", label: "At the table" },
    { slot: "heroSheets", label: "Printed at home" },
  ],
  core: CORE_SLIDES,
  // PLACEHOLDER: same as Core until renders of the magnetic box, glass tokens and cloth map exist.
  collectors: CORE_SLIDES,
};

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
            {/* Gallery: swipe on phones, thumbnails on tablets and up */}
            <div className="min-w-0 md:sticky md:top-24">
              {live ? <ProductGallery sets={GALLERY} initial={edition ?? "core"} /> : <div className="mx-auto w-full max-w-[480px]"><Zoom slots={[product.poster]}><SagaPoster saga={product} priority sizes="(min-width: 768px) 40vw, 100vw" /></Zoom></div>}
            </div>

            {/* Details + buy box */}
            <div className="flex min-w-0 flex-col gap-6">
              {/* One hierarchy: title → hook → play style (like the cards) → editions → one button */}
              <div className="flex flex-col gap-2">
                {!live && <p className="label text-primary">In development</p>}
                <h1 className="display text-5xl sm:text-6xl">{product.title}</h1>
                <p className="text-lg">{product.hook}</p>
                {live && <FromPrice product={product} className="md:hidden" />}
                <p className="max-w-prose text-muted-foreground">A complete 5E-compatible one-shot for 3–6 players and a DM. One night of 4–5 hours, with everything you need in the box.</p>
                <PlayStyle ratings={product.ratings} compact className="mt-3" />
              </div>
              <hr />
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

        {/* What's in the box: numbered flat-lay (tablets and up), then the tier table */}
        <Band id="whats-in-the-box" raised={!details} doodles>
          <AccentTitle title="What's in the box." />
          {live && <InTheBox head={false} className="hidden md:grid" />}
          {live ? <TierTable saga={product.handle} /> : <BoxContents />}
          {/* GPSR product safety: required on the listing, kept out of the buy box. Shop only. */}
          {live && <Staged as="div" pre={null} ks={null} shop={<p className="text-sm text-muted-foreground"><span className="font-medium text-foreground">Product safety:</span> {SAFETY_LINE} Made by {MAKER.name}, {MAKER.address}.</p>} />}
        </Band>

        {details && (
          <Band raised>
            <SagaFaq items={details.faq} />
          </Band>
        )}

        <Band raised={!details}>
          <AccentTitle title="More one-shots." />
          <MoreSagas product={product} />
        </Band>
      </main>
      <SiteFooter />
    </>
  );
}
