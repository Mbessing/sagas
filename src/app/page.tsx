import { ChevronRight, Star } from "lucide-react";
import { ContentsSpread } from "@/components/contents-spread";
import { HeroMedia, HeroProof } from "@/components/home-blocks";
import { FaqList, SagaGrid, TablePhotos, Testimonials, UspRow } from "@/components/sections";
import { Zoom } from "@/components/lightbox";
import { SignupForm } from "@/components/signup-form";
import { hasImage, SlotImage } from "@/components/slot-image";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PLAY_STEPS, TESTIMONIALS } from "@/lib/content";
import { SAGA_I } from "@/lib/products";
import { PROOF, SITE } from "@/lib/site";

function Head({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <div className="flex flex-col gap-2">
      <p className="label text-primary">{eyebrow}</p>
      <h2 className="display text-4xl sm:text-5xl">{title}</h2>
    </div>
  );
}

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main>
        {/* Hero */}
        <section className="gutter relative isolate overflow-hidden border-b">
          {hasImage("heroBackdrop") ? (
            <div className="absolute inset-0 -z-10" aria-hidden>
              <SlotImage slot="heroBackdrop" priority sizes="100vw" className="h-full rounded-none" />
              <div className="absolute inset-0 bg-background/80" />
            </div>
          ) : (
            <div
              className="absolute inset-0 -z-10"
              aria-hidden
              style={{ background: "radial-gradient(circle at 76% 48%, color-mix(in oklab, var(--primary) 24%, transparent), transparent 52%), radial-gradient(circle at 10% 100%, color-mix(in oklab, var(--accent) 14%, transparent), transparent 45%)" }}
            />
          )}
          <div className="shell grid items-center gap-5 pt-7 pb-12 md:grid-cols-2 md:gap-10 md:pt-20 md:pb-24">
            {/* On phones the text column dissolves (display: contents) so the box image can sit right under the headline. */}
            <div className="contents md:flex md:min-w-0 md:flex-col md:gap-6">
              <p className="label order-1 text-xs text-primary">Now featuring · {SAGA_I.title}</p>
              <h1 className="display order-2 text-[2.6rem] leading-[1.05] sm:text-7xl">
                {/* Blackletter ampersands are hard to read, so "&" uses the body face */}
                {SITE.headline.split("&").map((part, i) => (
                  <span key={i}>{i > 0 && <span className="align-[0.05em] font-sans text-[0.8em] font-semibold">&amp;</span>}{part}</span>
                ))}
              </h1>
              <p className="order-4 max-w-md text-lg text-muted-foreground">Premium one-shots in a collector&apos;s box. Maps, heroes, props, screen and soundtrack. Everything your table needs. Nothing left to print.</p>
              <div className="order-5 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
                <Button asChild size="lg" className="w-full sm:w-auto">
                  <a href="#one-shots">Pick a one-shot</a>
                </Button>
                <Button asChild size="lg" variant="ghost" className="w-full sm:w-auto">
                  <a href="#how">How it works <ChevronRight /></a>
                </Button>
              </div>
              <div className="order-6 border-y py-3"><HeroProof /></div>
            </div>
            <div className="order-3 mx-auto w-full max-w-[620px] md:order-none">
              <HeroMedia fallback={<Zoom slots={["spread"]}><SlotImage slot="spread" priority sizes="(min-width: 768px) 620px, 100vw" className="rounded-none" fallback={<ContentsSpread saga={SAGA_I} />} /></Zoom>} />
            </div>
          </div>

          {/* Scroll cue, as on Countdown: tells you there is more below the fold.
              Phones get only the short animated line; it stops for reduced motion. */}
          <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center md:bottom-6" aria-hidden>
            <span className="flex flex-col items-center gap-2.5 text-muted-foreground">
              <span className="label hidden text-[10px] tracking-[0.35em] md:block">Scroll</span>
              <span className="relative block h-6 w-px overflow-hidden bg-foreground/15 md:h-9">
                <span className="animate-scroll-cue absolute inset-x-0 top-0 block h-1/3 bg-primary motion-reduce:hidden" />
              </span>
            </span>
          </div>
        </section>

        <div className="gutter bg-muted/40">
          <div className="shell py-8"><UspRow /></div>
        </div>

        {/* The one-shots */}
        <section id="one-shots" className="gutter scroll-mt-24">
          <div className="shell flex flex-col gap-8 py-12 md:gap-10 md:py-16">
            <Head eyebrow="The one-shots" title="Choose your adventure." />
            <SagaGrid />
          </div>
        </section>

        {/* How it works */}
        <section id="how" className="gutter scroll-mt-24 border-t bg-muted/40">
          <div className="shell flex flex-col gap-8 py-12 md:gap-10 md:py-16">
            <Head eyebrow="How it works" title="Built to be opened." />
            <ol className="grid gap-5 md:grid-cols-3 md:gap-6">
              {PLAY_STEPS.map((step, i) => (
                <li key={step.title} className="grid grid-cols-[2.5rem_1fr] items-baseline gap-x-3 border-t-2 border-foreground pt-4 md:flex md:flex-col md:gap-2">
                  <span className="display row-span-2 text-5xl text-primary md:text-6xl">{i + 1}</span>
                  <h3 className="display text-2xl md:text-3xl">{step.title}</h3>
                  <p className="text-muted-foreground">{step.detail}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* At the table: AI concept images, kept apart from the (sample) reviews */}
        <section id="at-the-table" className="gutter scroll-mt-24 border-t">
          <div className="shell flex flex-col gap-6 py-12 md:gap-8 md:py-16">
            <Head eyebrow="At the table" title="Made for real tables." />
            <TablePhotos />
            <p className="text-xs text-muted-foreground">Concept images made with AI, not real playtests.</p>
          </div>
        </section>

        {/* Reviews */}
        {TESTIMONIALS.length > 0 && (
          <section id="reviews" className="gutter scroll-mt-24 border-t">
            <div className="shell flex flex-col gap-8 py-12 md:gap-10 md:py-16">
              <div className="flex flex-wrap items-end justify-between gap-6">
                <Head eyebrow="Reviews" title="What players say." />
                {PROOF.rating && (
                  <div className="flex items-center gap-3">
                    <span className="display text-5xl tabular-nums">{PROOF.rating.score.toLocaleString("en-GB", { maximumFractionDigits: 1 })}</span>
                    <div className="flex flex-col gap-1">
                      <span className="flex text-primary" aria-hidden>{Array.from({ length: 5 }, (_, i) => <Star key={i} className="size-4" fill="currentColor" />)}</span>
                      <span className="label text-muted-foreground">{PROOF.rating.count} {PROOF.rating.label}</span>
                    </div>
                  </div>
                )}
              </div>
              <Testimonials />
            </div>
          </section>
        )}

        {/* FAQ */}
        <section id="faq" className="gutter scroll-mt-24 border-t">
          <div className="shell grid gap-6 py-12 md:gap-8 md:py-16 md:grid-cols-[1fr_1.4fr]">
            <Head eyebrow="FAQ" title="Quick answers." />
            <FaqList limit={4} />
          </div>
        </section>

        {/* Final CTA */}
        <section className="gutter border-t bg-primary text-primary-foreground">
          <div className="shell flex flex-col items-start gap-6 py-12 md:py-16 md:flex-row md:items-center md:justify-between">
            <div className="flex max-w-xl flex-col gap-3">
              <h2 className="display text-4xl sm:text-5xl">Be first at the table.</h2>
              <p className="opacity-85">One email when Day Zero opens. Nothing else.</p>
            </div>
            <div id="signup" className="w-full max-w-md scroll-mt-28 rounded-lg bg-background p-5 text-foreground">
              <SignupForm source="final-cta" cta="Count me in" />
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}

