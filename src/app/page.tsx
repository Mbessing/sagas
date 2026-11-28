import Link from "next/link";
import { ArrowRight, ChevronRight, X } from "lucide-react";
import { BoxContents, EditionCards, FaqList, SagaGrid, SectionHead, TablePhotos, Testimonials, UspRow } from "@/components/sections";
import { ContentsSpread } from "@/components/contents-spread";
import { Price } from "@/components/price";
import { FounderBlock, HeroMedia, HeroProof } from "@/components/home-blocks";
import { SignupForm } from "@/components/signup-form";
import { hasImage, SlotImage } from "@/components/slot-image";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { NIGHT_STEPS, OUTFITTER, PAINS, TESTIMONIALS } from "@/lib/content";
import { SAGA_I } from "@/lib/products";
import { FREE_SAMPLE, SITE } from "@/lib/site";

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main>
        {/* Hero: the promise on the left, the whole box spread out on the right */}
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
          <div className="shell grid items-center gap-10 py-12 md:grid-cols-[1fr_1fr] md:py-20">
            <div className="flex min-w-0 flex-col gap-5">
              <Badge variant="outline" className="self-start">Saga #{SAGA_I.number} · {SAGA_I.title}</Badge>
              <h1 className="display text-5xl sm:text-7xl">
                {/* Blackletter ampersands are hard to read, so "&" uses the body face */}
                {SITE.headline.split("&").map((part, i) => (
                  <span key={i}>{i > 0 && <span className="align-[0.05em] font-sans text-[0.8em] font-semibold">&amp;</span>}{part}</span>
                ))}
              </h1>
              <p className="max-w-xl text-lg text-muted-foreground">
                Gather three to five friends, open the box at seven and play a whole story by midnight. Maps, heroes,
                tokens, dice and a GM screen are all inside. No prep, no rulebooks.
              </p>
              <ul className="label flex flex-wrap gap-x-3 gap-y-1 text-foreground" aria-label="At a glance">
                <li>3–5 players</li><li aria-hidden>·</li><li>One evening</li><li aria-hidden>·</li><li>No prep</li><li aria-hidden>·</li><li>From <Price dkk={499} /></li>
              </ul>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Button asChild size="lg">
                  <Link href={`/sagas/${SAGA_I.handle}`}>See {SAGA_I.title}</Link>
                </Button>
                <Button asChild size="lg" variant="ghost">
                  <a href="#sagas">All three Sagas <ChevronRight /></a>
                </Button>
              </div>
              <HeroProof />
            </div>
            <div className="mx-auto w-full max-w-[540px]">
              <HeroMedia fallback={<SlotImage slot="spread" priority sizes="(min-width: 768px) 540px, 100vw" className="rounded-none" fallback={<ContentsSpread saga={SAGA_I} />} />} />
            </div>
          </div>
        </section>

        {/* Three quick facts */}
        <div className="gutter bg-muted/40">
          <div className="shell py-8"><UspRow /></div>
        </div>

        {/* The Sagas */}
        <section id="sagas" className="gutter scroll-mt-24 border-t">
          <div className="shell flex flex-col gap-10 py-16">
            <SectionHead
              eyebrow="The Sagas"
              title="Pick your night."
              intro="Every Saga is a different world on the same rules: a city falling tonight, a heist in a giant's hall, a climb back from the dead. Each one stands alone."
            />
            <SagaGrid />
          </div>
        </section>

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

        {/* Delivered: the whole box, spread out */}
        <section className="gutter border-t">
          <div className="shell grid items-center gap-10 py-16 md:grid-cols-2">
            <div className="mx-auto w-full max-w-[460px]">
              <SlotImage slot="spread" sizes="(min-width: 768px) 460px, 100vw" className="rounded-none" fallback={<ContentsSpread saga={SAGA_I} />} />
            </div>
            <div className="flex flex-col items-start gap-4">
              <SectionHead
                eyebrow="Delivered to your door"
                title="The whole night, in one box."
                intro="Everything you need for a tense, funny, unforgettable evening arrives together. Open it, hand out the characters, and the first scene starts. Are you ready for what's inside?"
              />
              <Button asChild>
                <a href="#inside">See what&apos;s inside</a>
              </Button>
            </div>
          </div>
        </section>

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

        {/* Real tables */}
        <section className="gutter border-t">
          <div className="shell flex flex-col gap-10 py-16">
            <SectionHead eyebrow="At the table" title="Made for real tables." intro="Kitchen tables, living-room floors, cabins with bad wifi. Photos from our playtests go here." />
            <TablePhotos />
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
            <div id="signup" className="w-full max-w-md scroll-mt-28 rounded-lg bg-background p-5 text-foreground">
              <SignupForm source="final-cta" />
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
