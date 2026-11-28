import { ArrowDown, Check } from "lucide-react";
import { BoxLid } from "@/components/box-lid";
import { SignupForm } from "@/components/signup-form";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { BOX_CONTENTS, EDITIONS, FAQ, NIGHT_STEPS, OUTFITTER } from "@/lib/content";

function SectionHead({ eyebrow, title, intro }: { eyebrow: string; title: string; intro?: string }) {
  return (
    <div className="flex max-w-2xl flex-col gap-3">
      <p className="label text-primary">{eyebrow}</p>
      <h2 className="display text-4xl sm:text-5xl">{title}</h2>
      {intro && <p className="text-muted-foreground">{intro}</p>}
    </div>
  );
}

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main>
        {/* Hero */}
        <section className="gutter">
          <div className="shell grid items-center gap-10 py-12 md:grid-cols-[1.1fr_1fr] md:py-20">
            <div className="flex min-w-0 flex-col gap-6">
              <Badge variant="outline" className="self-start">Saga I · The Drowned Bell</Badge>
              <h1 className="display text-5xl sm:text-7xl">A whole adventure in one box.</h1>
              <p className="max-w-xl text-lg text-muted-foreground">
                A complete fantasy one-shot for 3–5 players and one Game Master. Maps, heroes, tokens, dice and a GM
                screen. Open it at seven, finish the saga by midnight.
              </p>
              <div className="flex flex-wrap gap-3">
                <Button asChild size="lg">
                  <a href="#signup">Join the Kickstarter list</a>
                </Button>
                <Button asChild size="lg" variant="outline">
                  <a href="#inside">
                    What&apos;s inside <ArrowDown />
                  </a>
                </Button>
              </div>
              <ul className="label flex flex-wrap gap-x-5 gap-y-2 text-muted-foreground">
                <li>5e compatible</li>
                <li>3–5 players</li>
                <li>4–5 hours</li>
                <li>Ages 14+</li>
              </ul>
            </div>
            <BoxLid className="mx-auto max-w-[440px]" />
          </div>
        </section>

        {/* Inside */}
        <section id="inside" className="gutter scroll-mt-20 border-t bg-muted/40">
          <div className="shell flex flex-col gap-10 py-16">
            <SectionHead
              eyebrow="What's inside"
              title="Everything on the table. Nothing to prepare."
              intro="Seven things in one square box, under a kilo. Open the lid and you have the whole night."
            />
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {BOX_CONTENTS.map((item) => (
                <li key={item.name} className="surface flex flex-col gap-2 p-5">
                  <Check className="size-5 text-primary" aria-hidden />
                  <h3 className="display text-2xl">{item.name}</h3>
                  <p className="text-[0.95rem] text-muted-foreground">{item.detail}</p>
                </li>
              ))}
              <li className="flex flex-col justify-center gap-2 rounded-lg bg-primary p-5 text-primary-foreground">
                <p className="display text-3xl">Under 1 kg</p>
                <p className="text-[0.95rem] opacity-85">Square two-piece box, about 23 cm. Fits on any shelf.</p>
              </li>
            </ul>
          </div>
        </section>

        {/* Night */}
        <section className="gutter border-t">
          <div className="shell flex flex-col gap-10 py-16">
            <SectionHead eyebrow="How a night goes" title="Three steps from closed box to final roll." />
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

        {/* Editions */}
        <section id="editions" className="gutter scroll-mt-20 border-t bg-muted/40">
          <div className="shell flex flex-col gap-10 py-16">
            <SectionHead eyebrow="Editions" title="Pick your box." intro="Planned prices. Kickstarter backers get the early-bird price." />
            <div className="grid gap-5 md:grid-cols-2">
              {EDITIONS.map((ed, i) => (
                <Card key={ed.name} className={i === 1 ? "border-primary" : undefined}>
                  <div className="flex items-start justify-between gap-3">
                    <CardTitle className="text-3xl">{ed.name}</CardTitle>
                    <Badge variant={i === 1 ? "default" : "secondary"}>{ed.badge}</Badge>
                  </div>
                  <CardDescription>{ed.body}</CardDescription>
                  <div className="mt-auto flex flex-wrap items-end justify-between gap-3 border-t pt-4">
                    <div>
                      <p className="display text-4xl tabular-nums">{ed.price}</p>
                      <p className="text-sm text-muted-foreground">{ed.note}</p>
                    </div>
                    <Button asChild variant={i === 1 ? "default" : "outline"}>
                      <a href="#signup">Reserve</a>
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* Outfitter */}
        <section id="outfitter" className="gutter scroll-mt-20 border-t">
          <div className="shell flex flex-col gap-10 py-16">
            <SectionHead
              eyebrow="The Outfitter"
              title="Gear for the next night."
              intro="Add-ons made from each Saga's own art. All four come together in the Host Edition."
            />
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {OUTFITTER.map((p) => (
                <li key={p.name} className="surface flex flex-col gap-3 p-5">
                  <div className="aspect-[4/3] rounded-md bg-muted" style={{ background: "repeating-linear-gradient(135deg, var(--muted) 0 10px, var(--secondary) 10px 20px)" }} aria-hidden />
                  <h3 className="display text-2xl">{p.name}</h3>
                  <p className="text-[0.95rem] text-muted-foreground">{p.body}</p>
                  <div className="mt-auto flex items-center justify-between gap-2">
                    <span className="label tabular-nums">{p.price}</span>
                    <Button size="sm" variant="secondary">Add</Button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="gutter scroll-mt-20 border-t bg-muted/40">
          <div className="shell grid gap-10 py-16 md:grid-cols-[1fr_1.4fr]">
            <SectionHead eyebrow="Questions" title="Before you open the box." />
            <div className="flex flex-col">
              {FAQ.map((f) => (
                <details key={f.q} className="group border-b py-4">
                  <summary className="display flex cursor-pointer list-none items-center justify-between gap-4 text-2xl">
                    {f.q}
                    <span className="label shrink-0 text-primary group-open:rotate-45 transition-transform" aria-hidden>+</span>
                  </summary>
                  <p className="mt-3 max-w-prose text-muted-foreground">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Signup */}
        <section id="signup" className="gutter scroll-mt-20 border-t bg-primary text-primary-foreground">
          <div className="shell flex flex-col items-start gap-6 py-16 md:flex-row md:items-end md:justify-between">
            <div className="flex max-w-xl flex-col gap-3">
              <p className="label opacity-80">Kickstarter · Saga I</p>
              <h2 className="display text-4xl sm:text-5xl">Be first when the bell rings.</h2>
              <p className="opacity-85">Early backers get Saga I for DKK 499 instead of 599.</p>
            </div>
            <div className="w-full max-w-md rounded-lg bg-background p-5 text-foreground">
              <SignupForm />
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
