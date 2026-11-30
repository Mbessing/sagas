import { Check, Star } from "lucide-react";
import { ContentsSpread } from "@/components/contents-spread";
import { HeroMedia, HeroProof } from "@/components/home-blocks";
import { AccentTitle, FaqGrid, PosterFan, SagaGrid, TablePhotos, Testimonials, UspRow } from "@/components/sections";
import { Zoom } from "@/components/lightbox";
import { TierTable } from "@/components/tier-table";
import { SignupForm } from "@/components/signup-form";
import { hasImage, SlotImage } from "@/components/slot-image";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SIGNUP_PERKS, TESTIMONIALS } from "@/lib/content";
import { SAGA_I } from "@/lib/products";
import { PROOF, SITE, notifyHref } from "@/lib/site";

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main>
        {/* Hero */}
        <section className="gutter relative isolate overflow-hidden">
          {hasImage("heroBackdrop") ? (
            <div className="absolute inset-0 -z-10" aria-hidden>
              <SlotImage slot="heroBackdrop" priority sizes="100vw" className="h-full rounded-none" />
              <div className="absolute inset-0 bg-background/80" />
            </div>
          ) : (
            <div
              className="absolute inset-0 -z-10"
              aria-hidden
              style={{ background: "linear-gradient(to bottom, transparent 70%, var(--background)), radial-gradient(circle at 76% 48%, color-mix(in oklab, var(--primary) 24%, transparent), transparent 52%), radial-gradient(circle at 10% 100%, color-mix(in oklab, var(--accent) 14%, transparent), transparent 45%)" }}
            />
          )}
          <div className="shell grid items-center gap-5 pt-7 pb-12 md:grid-cols-2 md:gap-10 md:pt-20 md:pb-24">
            {/* On phones the text column dissolves (display: contents) so the box image can sit right under the headline. */}
            <div className="contents md:flex md:min-w-0 md:flex-col md:gap-6">
              <h1 className="display order-2 text-[2.6rem] leading-[1.05] sm:text-7xl">
                {/* Blackletter ampersands are hard to read, so "&" uses the body face */}
                {SITE.headline.split("&").map((part, i) => (
                  <span key={i}>{i > 0 && <span className="align-[0.05em] font-sans text-[0.8em] font-semibold">&amp;</span>}{part}</span>
                ))}
              </h1>
              <p className="order-4 max-w-md text-lg text-muted-foreground">Premium one-shots in a collector&apos;s box.<span className="hidden sm:inline"> Maps, heroes, props, screen and soundtrack.</span> Everything your table needs. Nothing left to print.</p>
              <div className="order-5 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
                <Button asChild size="lg" className="w-full sm:w-auto">
                  <a href={notifyHref}>{SITE.notifyCta}</a>
                </Button>
                <Button asChild size="lg" variant="outline" className="w-full sm:w-auto">
                  <a href="#whats-in-the-box">See what&apos;s in the box</a>
                </Button>
              </div>
              <div className="order-6"><HeroProof /></div>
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

        {/* Section rhythm (see /design-system#sections): hero is the only gradient,
            then base and raised alternate with no rules between them; only the signup band uses the accent. */}
        <div className="gutter">
          <div className="shell pt-8 md:pt-10"><UspRow /></div>
        </div>

        {/* The one-shots */}
        <section id="one-shots" className="gutter scroll-mt-24">
          <div className="shell flex flex-col gap-8 py-12 md:gap-10 md:py-16">
            <AccentTitle title="Choose your adventure." />
            <SagaGrid />
          </div>
        </section>

        {/* What's in the box: the hero's second button scrolls here */}
        <section id="whats-in-the-box" className="doodles gutter scroll-mt-24 bg-muted/40">
          <div className="shell flex flex-col gap-6 py-12 md:gap-8 md:py-16">
            <div className="flex flex-col gap-3">
              <AccentTitle title="What's in the box." />
              <p className="max-w-xl text-muted-foreground">Every box holds the same ten parts. Each step up makes them sturdier and finer. Early-bird prices are for Kickstarter backers.</p>
            </div>
            <TierTable />
            <Button asChild size="lg" className="w-full sm:w-auto sm:self-start">
              <a href={notifyHref}>{SITE.notifyCta}</a>
            </Button>
          </div>
        </section>

        {/* At the table: AI concept images, kept apart from the (sample) reviews */}
        <section id="at-the-table" className="gutter scroll-mt-24">
          <div className="shell flex flex-col gap-6 py-12 md:gap-8 md:py-16">
            <AccentTitle title="Made for real tables." />
            <TablePhotos />
          </div>
        </section>

        {/* Reviews */}
        {TESTIMONIALS.length > 0 && (
          <section id="reviews" className="doodles gutter scroll-mt-24 bg-muted/40">
            <div className="shell flex flex-col gap-8 py-12 md:gap-10 md:py-20">
              <div className="flex flex-wrap items-end justify-between gap-6">
                <AccentTitle title="What players say." />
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
        <section id="faq" className="gutter scroll-mt-24">
          <div className="shell flex flex-col gap-8 py-12 md:gap-10 md:py-20">
            <AccentTitle title="Quick answers." />
            <FaqGrid />
          </div>
        </section>

        {/* Signup: the only accent band (see /design-system#sections) */}
        <section id="signup" className="gutter scroll-mt-24 overflow-hidden bg-primary text-primary-foreground">
          <div className="shell grid items-center gap-8 py-10 md:grid-cols-2 md:gap-12 md:py-12">
            <PosterFan />
            <div className="flex flex-col gap-6">
              <AccentTitle title="Be first at the table." stroke="var(--primary-foreground)" />
              <ul className="flex flex-col gap-2.5">
                {SIGNUP_PERKS.map((perk) => (
                  <li key={perk} className="flex items-start gap-3">
                    <Check className="mt-1 size-4 shrink-0" aria-hidden />
                    <span>{perk}</span>
                  </li>
                ))}
              </ul>
              <SignupForm source="final-cta" cta="Notify me" note={null} variant="inverse" />
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}

