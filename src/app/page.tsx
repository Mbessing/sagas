import Link from "next/link";
import { Check, Star } from "lucide-react";
import { ContentsSpread } from "@/components/contents-spread";
import { HeroMedia, HeroProof } from "@/components/home-blocks";
import { AccentTitle, FaqGrid, LaunchBox, SagaGrid, TablePhotos, HeroPoints } from "@/components/sections";
import { Testimonials } from "@/components/testimonials";
import { Zoom } from "@/components/lightbox";
import { TierTable } from "@/components/tier-table";
import { SignupForm } from "@/components/signup-form";
import { hasImage, SlotImage } from "@/components/slot-image";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SIGNUP, TESTIMONIALS } from "@/lib/content";
import { Staged } from "@/components/staged";
import { HeroLine } from "@/components/hero-line";
import { BonusCountdown, CampaignCountdown, KsPhase, KsProgress } from "@/components/ks-phase";
import { ExplainerVideo } from "@/components/explainer-video";
import { jsonLd } from "@/lib/seo";
import { SAGA_I } from "@/lib/products";
import { KS, KS_TARGET, PRE, PROOF, SHOP, SITE } from "@/lib/site";

export default function Home() {
  return (
    <>
      <SiteHeader />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLd([
          { "@context": "https://schema.org", "@type": "Organization", name: SITE.name, url: SITE.url, logo: `${SITE.url}/icon.svg`, ...(SITE.contactEmail ? { email: SITE.contactEmail } : {}) },
          { "@context": "https://schema.org", "@type": "WebSite", name: SITE.name, url: SITE.url },
        ])}
      />
      <main>
        {/* Hero */}
        <section className="gutter relative isolate flex flex-col overflow-hidden min-h-[calc(100svh-6.5rem)] lg:min-h-[calc(100svh-6.95rem)]">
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
          {/* The hero fills the first screen on every device (minus announcement bar and header), so the next title never peeks in half-cut. */}
          <div className="first-screen-zoom shell grid flex-1 content-center items-center gap-5 pt-7 pb-8 md:grid-cols-2 md:gap-10 md:py-8">
            {/* On phones the text column dissolves (display: contents) so the box image can sit right under the headline. */}
            <div className="contents md:flex md:min-w-0 md:flex-col md:gap-6">
              {/* Breaks only at the space ("Ready-to-play / one-shots."), never at a hyphen; .hero-title shrinks wide display faces to fit. */}
              <div className="order-1 -mb-2 md:mb-0">
                <HeroLine />
              </div>
              <div className="order-2 @container">
                <h1 className="display hero-title leading-[1.05]">
                  {SITE.headline.split(" ").map((word, i) => (
                    <span key={i} className="block whitespace-nowrap">{word}</span>
                  ))}
                </h1>
              </div>
              <p className="order-4 max-w-md text-lg text-muted-foreground md:max-w-lg">
                <span className="md:hidden">5E-compatible one-shots in a box. Unbox the full experience, or start tonight with the digital edition.</span>
                <span className="hidden md:inline">5E-compatible one-shots in a box. DM manual, maps, tokens, dice, character sheets and an adaptive Pocket Bard soundtrack. Unbox the full experience, or start tonight with the digital edition.</span>
              </p>
              <div className="order-5 grid gap-2 sm:w-fit sm:gap-3 xl:grid-flow-col xl:auto-cols-fr">
                <Staged
                  pre={<Button asChild size="lg" className="w-full"><Link href="/#signup">{PRE.notifyCta}</Link></Button>}
                  ks={<Button asChild size="lg" className="w-full"><a href={KS.kickstarterUrl!} {...KS_TARGET}>{KS.notifyCta}</a></Button>}
                  shop={<Button asChild size="lg" className="w-full"><Link href="/one-shots/day-zero">{SHOP.notifyCta}</Link></Button>}
                />
                <Button asChild size="lg" variant="outline" className="w-full">
                  <a href="#whats-in-the-box">See what&apos;s in the box</a>
                </Button>
              </div>
              <div className="order-7 hidden @container sm:block">
                {/* Phones skip the points; the buttons close the hero. */}
                <HeroPoints />
              </div>
              <div className="order-8 empty:hidden"><HeroProof /></div>
            </div>
            <div className="order-3 mx-auto w-full max-w-[620px] md:order-none">
              <HeroMedia fallback={<Zoom slots={["spread"]} clip={false}><SlotImage slot="spread" priority sizes="(min-width: 768px) 620px, 100vw" className="rounded-none" fallback={<ContentsSpread saga={SAGA_I} />} /></Zoom>} />
            </div>
          </div>
          {/* Scroll cue, same as countdown-escaperooms.dk: a small "Scroll" label over a thin
              line with a segment gliding down it. Track = --border, segment = --primary, so it
              follows each style. Tablet and up only; click jumps to the one-shots. The animation
              stops under reduced motion. */}
          <a href="#one-shots" aria-label="Scroll to the one-shots" className="absolute bottom-7 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-2.5 text-muted-foreground md:flex">
            <span className="label text-[10px] uppercase tracking-[0.35em]">Scroll</span>
            <span className="relative block h-9 w-px overflow-hidden bg-border">
              <span className="animate-scroll-cue absolute inset-x-0 top-0 block h-1/3 bg-primary motion-reduce:hidden" />
            </span>
          </a>
        </section>

        {/* Section rhythm (see /design-system#sections): hero is the only gradient,
            then base and raised alternate with no rules between them; only the signup band uses the accent. */}

        {/* Jump links: each section's scroll margin lands its heading 24px under the sticky header (header 64px + gap − the section's own top padding). */}
        {/* The one-shots */}
        <section id="one-shots" className="gutter scroll-mt-[65px] md:scroll-mt-[25px] lg:scroll-mt-[32px]">
          <div className="shell flex flex-col gap-8 pt-6 pb-12 md:gap-10 md:py-16">
            <AccentTitle title="Choose your adventure." />
            <SagaGrid />
          </div>
        </section>

        {/* How it works: title and the full-width explainer video only (Magnus, 1 Dec) */}
        <section id="how-it-works" className="gutter bg-muted/40 scroll-mt-[41px] md:scroll-mt-[25px] lg:scroll-mt-[32px]">
          <div className="shell flex flex-col gap-6 py-12 md:gap-8 md:py-16">
            <AccentTitle title="How it works." />
            <ExplainerVideo />
          </div>
        </section>

        {/* What's in the box: the hero's second button scrolls here */}
        <section id="whats-in-the-box" className="doodles gutter scroll-mt-[49px] lg:scroll-mt-[56px]">
          <div className="shell flex flex-col gap-5 py-10 md:gap-6 md:py-10">
            <div className="flex flex-col gap-3">
              <AccentTitle title="What's in the box." />
              <p className="max-w-3xl text-muted-foreground">One adventure, three ways to play. Every box includes the digital files.</p>
            </div>
            <TierTable />
          </div>
        </section>

        {/* At the table: AI concept images, kept apart from the (sample) reviews */}
        <section id="at-the-table" className="gutter bg-muted/40 scroll-mt-[41px] md:scroll-mt-[25px] lg:scroll-mt-[32px]">
          <div className="shell flex flex-col gap-6 py-12 md:gap-8 md:py-16">
            <div className="@container flex flex-col gap-3">
              <AccentTitle title="Tested. Tweaked. Tested again." accentWords={2} className="title-one-line" />
              <p className="max-w-3xl text-muted-foreground">Every Saga is built with real DMs and players. We play, take notes, rewrite and play again until it runs right.</p>
            </div>
            <TablePhotos />
          </div>
        </section>

        {/* Reviews: shop stage only (customer reviews). Before launch the playtest photos above do this job. */}
        {TESTIMONIALS.length > 0 && (
          <Staged as="div" pre={null} ks={null} shop={
          <section id="reviews" className="doodles gutter scroll-mt-[41px] md:scroll-mt-[9px] lg:scroll-mt-[16px]">
            <div className="shell flex flex-col gap-8 py-12 md:gap-10 md:py-20">
              <div className="flex flex-wrap items-end justify-between gap-6">
                <AccentTitle title="Loved by DMs and players." />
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
          } />
        )}

        {/* FAQ */}
        <section id="faq" className="gutter shop-alt-bg scroll-mt-[41px] md:scroll-mt-[9px] lg:scroll-mt-[16px]">
          <div className="shell flex flex-col gap-8 py-12 md:gap-10 md:py-20">
            <AccentTitle title="Quick answers." />
            <FaqGrid />
          </div>
        </section>

        {/* Signup: the only accent band (see /design-system#sections) */}
        <section id="signup" className="gutter scroll-mt-24 overflow-hidden bg-primary text-primary-foreground">
          <div className="shell grid items-center gap-8 py-10 md:grid-cols-2 md:gap-12 md:py-12">
            <LaunchBox />
            <div className="flex flex-col gap-6">
              <Staged
                as="div"
                pre={<SignupBody title={SIGNUP.pre.title} perks={SIGNUP.pre.perks} action={<SignupForm source="final-cta" cta="Notify me" note={null} variant="inverse" />} />}
                ks={
                  <KsPhase
                    as="div"
                    bonus={<SignupBody title={SIGNUP.ks.title} perks={SIGNUP.ks.perks} action={<BackAction countdown={<BonusCountdown />} />} />}
                    after={<SignupBody title={SIGNUP.ksAfter.title} perks={SIGNUP.ksAfter.perks} action={<BackAction countdown={<CampaignCountdown />} />} />}
                  />
                }
                shop={<SignupBody title={SIGNUP.shop.title} perks={SIGNUP.shop.perks} action={<SignupForm source="final-cta" cta="Sign up" note={null} variant="inverse" />} />}
              />
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}

/** The Kickstarter button, with the live countdown and backer count above it. */
function BackAction({ countdown }: { countdown: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-3">
      <p className="label text-xs text-primary-foreground/85">
        {countdown} · <KsProgress />
      </p>
      <Button asChild size="lg" variant="secondary" className="w-fit">
        <a href={KS.kickstarterUrl!} {...KS_TARGET}>{KS.notifyCta}</a>
      </Button>
    </div>
  );
}

/** Signup band content: title, perks and the action (email form before launch, campaign link after). */
function SignupBody({ title, perks, action }: { title: string; perks: readonly string[]; action: React.ReactNode }) {
  return (
    <>
      <AccentTitle title={title} stroke="var(--primary-foreground)" />
      <ul className="flex flex-col gap-2.5">
        {perks.map((perk) => (
          <li key={perk} className="flex items-start gap-3">
            <Check className="mt-1 size-4 shrink-0" aria-hidden />
            <span>{perk}</span>
          </li>
        ))}
      </ul>
      {action}
    </>
  );
}
