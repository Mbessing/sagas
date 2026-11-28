import Link from "next/link";
import { ArrowRight, X } from "lucide-react";
import { BoxContents, EditionCards, FaqList, SagaLid, SagaLineup, SectionHead, Testimonials } from "@/components/sections";
import { Price, Saving } from "@/components/price";
import { FounderBlock, HeroMedia, HeroProof } from "@/components/home-blocks";
import { SignupForm } from "@/components/signup-form";
import { hasImage, SlotImage } from "@/components/slot-image";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { NIGHT_STEPS, OUTFITTER, PAINS, TESTIMONIALS, TRUST } from "@/lib/content";
import { SAGA_I, SAGAS } from "@/lib/products";
import { FREE_SAMPLE, SITE } from "@/lib/site";

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main>
        {/* Hero: promise + email capture above the fold */}
        <section className="gutter">
          <div className="shell grid items-center gap-10 py-10 md:grid-cols-[1.1fr_1fr] md:py-16">
            <div className="flex min-w-0 flex-col gap-5">
              <Badge variant="outline" className="self-start">{SAGA_I.saga} · {SAGA_I.title}</Badge>
              <h1 className="display text-5xl sm:text-7xl">
                {/* Blackletter ampersands are hard to read, so "&" uses the body face */}
                {SITE.headline.split("&").map((part, i) => (
                  <span key={i}>{i > 0 && <span className="align-[0.05em] font-sans text-[0.8em] font-semibold">&amp;</span>}{part}</span>
                ))}
              </h1>
              <ul className="label flex flex-wrap gap-x-3 gap-y-1 text-foreground" aria-label="At a glance">
                <li>3–5 players</li><li aria-hidden>·</li><li>One evening</li><li aria-hidden>·</li><li>No prep</li><li aria-hidden>·</li><li>From <Price dkk={499} /></li>
              </ul>
              <p className="max-w-xl text-lg text-muted-foreground">
                Maps, heroes, tokens, dice and a GM screen for 3–5 players. No prep, no rulebooks. Open it at seven,
                finish the saga by midnight.
              </p>
              <div id="signup" className="surface scroll-mt-28 p-4 sm:p-5">
                <p className="label mb-3">Save <Saving from={599} to={499} /> at launch</p>
                <SignupForm source="hero" />
              </div>
              <HeroProof />
              {SITE.kickstarterUrl && (
                <Button asChild variant="link" className="self-start">
                  <a href={SITE.kickstarterUrl} target="_blank" rel="noopener">Follow us on Kickstarter</a>
                </Button>
              )}
            </div>
            <Link href={`/sagas/${SAGA_I.handle}`} aria-label={`See ${SAGA_I.saga}: ${SAGA_I.title}`} className="mx-auto w-full max-w-[440px] transition-transform hover:-rotate-1">
              <HeroMedia fallback={<SlotImage slot="heroBox" fallback={<SagaLid saga={SAGAS[0]} priority sizes="(min-width: 768px) 440px, 100vw" />} priority sizes="(min-width: 768px) 440px, 100vw" />} />
            </Link>
          </div>
        </section>

        {/* Trust strip */}
        <div className="gutter border-y bg-muted/40">
          <ul className="shell label flex flex-wrap justify-center gap-x-8 gap-y-2 py-4 text-muted-foreground">
            {TRUST.map((t) => <li key={t}>{t}</li>)}
          </ul>
        </div>

        {/* Problem / solution */}
        <section className="gutter">
          <div className="shell flex flex-col gap-10 py-16">
            <SectionHead eyebrow="Game night, without the homework" title="Everything that stops game night, solved in the box." />
            <ul className="grid gap-5 md:grid-cols-3">
              {PAINS.map((p) => (
                <li key={p.before} className="flex flex-col gap-3">
                  <p className="flex gap-2 text-muted-foreground"><X className="mt-1 size-4 shrink-0 text-destructive" aria-hidden /><s className="decoration-1">{p.before}</s></p>
                  <p className="display text-2xl">{p.after}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* The night: full-width photo once one exists */}
        {hasImage("tableNight") && (
          <div className="gutter">
            <div className="shell pb-16">
              <SlotImage slot="tableNight" sizes="(min-width: 1152px) 1152px, 100vw" />
            </div>
          </div>
        )}

        {/* Inside */}
        <section id="inside" className="gutter scroll-mt-24 border-t bg-muted/40">
          <div className="shell flex flex-col gap-10 py-16">
            <SectionHead eyebrow="What's inside" title="Seven things. One evening. Nothing missing." />
            {hasImage("flatlay") && <SlotImage slot="flatlay" sizes="(min-width: 1152px) 1152px, 100vw" />}
            <BoxContents />
            <Button asChild variant="outline" className="self-start">
              <Link href={`/sagas/${SAGA_I.handle}`}>See Saga I in detail <ArrowRight /></Link>
            </Button>
          </div>
        </section>

        {/* How a night goes */}
        <section className="gutter border-t">
          <div className="shell flex flex-col gap-10 py-16">
            <SectionHead eyebrow="How a night goes" title="From closed box to final roll." />
            <ol className="grid gap-6 md:grid-cols-3">
              {NIGHT_STEPS.map((step, i) => (
                <li key={step.title} className="flex flex-col gap-3 border-t-2 border-foreground pt-4">
                  <span className="display text-5xl text-primary">{i + 1}</span>
                  <h3 className="display text-2xl">{step.title}</h3>
                  <p className="text-muted-foreground">{step.detail}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Proof: real quotes when they exist, otherwise a playtest invite */}
        <section className="gutter border-t bg-muted/40">
          <div className="shell flex flex-col gap-10 py-16">
            {TESTIMONIALS.length > 0 ? (
              <>
                <SectionHead eyebrow="From the playtests" title="What real tables said." />
                <Testimonials />
              </>
            ) : (
              <div className="grid items-center gap-8 md:grid-cols-[1.2fr_1fr]">
                <SectionHead
                  eyebrow="Playtesting now"
                  title="Run Saga I before anyone else."
                  intro="We're looking for groups to play the prototype and tell us the truth. Hosts get a free finished box when it ships."
                />
                <div className="surface p-5">
                  <p className="label mb-3">Host a playtest</p>
                  <SignupForm source="playtest" cta="Apply to playtest" note="We'll email you the details. Groups of 3–5, anywhere." />
                </div>
              </div>
            )}
          </div>
        </section>

        {/* The line-up */}
        <section id="sagas" className="gutter scroll-mt-24 border-t">
          <div className="shell flex flex-col gap-10 py-16">
            <SectionHead
              eyebrow="The Sagas"
              title="One box, one night, one whole story."
              intro="Every Saga is a different world on the same rules: a city falling tonight, a heist in a giant's hall, a climb back from the dead. Each one stands alone. Saga I comes first."
            />
            <SagaLineup />
          </div>
        </section>

        {/* Editions */}
        <section id="editions" className="gutter scroll-mt-24 border-t">
          <div className="shell flex flex-col gap-10 py-16">
            <SectionHead eyebrow="Editions" title="Pick your box." intro="Planned prices. List members get the early-bird price on launch day." />
            <EditionCards />
          </div>
        </section>

        {/* Outfitter */}
        <section id="outfitter" className="gutter scroll-mt-24 border-t bg-muted/40">
          <div className="shell flex flex-col gap-8 py-16">
            <SectionHead eyebrow="The Outfitter" title="Gear for the next night." intro="Add-ons made from each Saga's own art. All four come in the Host Edition." />
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {OUTFITTER.map((p) => (
                <li key={p.name} className="surface flex flex-col gap-2 p-5">
                  <SlotImage slot={p.slot} sizes="(min-width: 1024px) 270px, (min-width: 640px) 50vw, 100vw" />
                  <h3 className="display text-2xl">{p.name}</h3>
                  <p className="text-[0.95rem] text-muted-foreground">{p.body}</p>
                  <span className="label mt-auto pt-2 tabular-nums"><Price dkk={p.price} /></span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Free sample (off until the PDF exists) */}
        {FREE_SAMPLE.enabled && (
          <section id="sample" className="gutter scroll-mt-24 border-t bg-muted/40">
            <div className="shell grid items-center gap-8 py-16 md:grid-cols-[1.2fr_1fr]">
              <SectionHead eyebrow="Free sample" title={FREE_SAMPLE.title} intro={FREE_SAMPLE.body} />
              <div className="surface p-5">
                <SignupForm source="sample" cta="Send me the sample" note="We'll email the PDF right away, then one email when the Kickstarter opens." />
              </div>
            </div>
          </section>
        )}

        {/* Gift */}
        <section className="gutter border-t">
          <div className="shell grid items-center gap-10 py-16 md:grid-cols-2">
            <SlotImage slot="gift" />
            <div className="flex flex-col gap-4">
              <SectionHead
                eyebrow="Gift a game night"
                title="A present that fills a whole evening."
                intro="For the friend who always says “we should play D&D sometime”. Everything is in the box, so they can open it and play the same night."
              />
              <Button asChild variant="outline" className="self-start">
                <Link href="/gift">Giving it as a gift <ArrowRight /></Link>
              </Button>
            </div>
          </div>
        </section>

        {/* Founder */}
        <section className="gutter border-t bg-muted/40">
          <div className="shell py-16">
            <FounderBlock />
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="gutter scroll-mt-24 border-t">
          <div className="shell grid gap-10 py-16 md:grid-cols-[1fr_1.4fr]">
            <SectionHead eyebrow="Questions" title="Before you open the box." />
            <FaqList />
          </div>
        </section>

        {/* Final CTA */}
        <section className="gutter border-t bg-primary text-primary-foreground">
          <div className="shell flex flex-col items-start gap-6 py-16 md:flex-row md:items-center md:justify-between">
            <div className="flex max-w-xl flex-col gap-3">
              <p className="label opacity-80">{SITE.launchLabel}</p>
              <h2 className="display text-4xl sm:text-5xl">Get on the list before 06:00.</h2>
              <p className="opacity-85">List members get Saga I for <Price dkk={499} /> instead of <Price dkk={599} /> on launch day.</p>
            </div>
            <div className="w-full max-w-md rounded-lg bg-background p-5 text-foreground">
              <SignupForm source="final-cta" />
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
