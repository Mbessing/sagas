import type { Metadata } from "next";
import { Mail } from "lucide-react";
import { AccentTitle, PosterFan } from "@/components/sections";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { ABOUT } from "@/lib/content";
import { SITE } from "@/lib/site";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "About",
  description: "Sagas makes premium, ready-to-play 5E-compatible one-shots in Denmark, from the people behind Countdown Escape Rooms.",
  path: "/about",
});

export default function AboutPage() {
  return (
    <>
      <SiteHeader />
      <main>
        <section className="gutter">
          <div className="shell grid items-center gap-10 py-12 md:grid-cols-[1.2fr_1fr] md:py-16">
            <div className="flex min-w-0 flex-col gap-5">
              <AccentTitle as="h1" title={ABOUT.title} />
              {ABOUT.story.map((p) => <p key={p} className="max-w-xl text-lg text-muted-foreground">{p}</p>)}
            </div>
            <PosterFan />
          </div>
        </section>

        <section className="doodles gutter bg-muted/40">
          <div className="shell flex flex-col gap-8 py-12 md:py-16">
            <AccentTitle title="Why Sagas." />
            <ul className="grid gap-6 md:grid-cols-3">
              {ABOUT.values.map((v) => (
                <li key={v.title} className="surface flex flex-col gap-2 p-6">
                  <h3 className="display text-2xl">{v.title}</h3>
                  <p className="text-muted-foreground">{v.body}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="contact" className="gutter">
          <div className="shell flex flex-col gap-5 py-12 md:py-16">
            <AccentTitle title="Say hello." />
            <p className="max-w-xl text-muted-foreground">{ABOUT.contact}</p>
            {SITE.contactEmail && (
              <Button asChild size="lg" variant="outline" className="w-fit">
                <a href={`mailto:${SITE.contactEmail}`}><Mail aria-hidden /> {SITE.contactEmail}</a>
              </Button>
            )}
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
