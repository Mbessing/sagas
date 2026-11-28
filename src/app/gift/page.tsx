import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check, Gift } from "lucide-react";
import { BoxLid } from "@/components/box-lid";
import { Price } from "@/components/price";
import { BoxContents, SectionHead } from "@/components/sections";
import { SignupForm } from "@/components/signup-form";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { SlotImage } from "@/components/slot-image";
import { Button } from "@/components/ui/button";
import { GIFT_FOR, GIFT_REASONS } from "@/lib/content";
import { SAGA_I } from "@/lib/products";

export const metadata: Metadata = {
  title: "Gift a game night · Sagas",
  description: "A complete fantasy adventure in one box. They open it and play the same night.",
};

export default function GiftPage() {
  return (
    <>
      <SiteHeader />
      <main>
        <section className="gutter">
          <div className="shell grid items-center gap-10 py-12 md:grid-cols-[1.1fr_1fr] md:py-16">
            <div className="flex min-w-0 flex-col gap-5">
              <p className="label flex items-center gap-2 text-primary"><Gift className="size-4" aria-hidden /> Gift a game night</p>
              <h1 className="display text-5xl sm:text-6xl">Give them a whole evening, not another thing.</h1>
              <p className="max-w-xl text-lg text-muted-foreground">
                Saga I is a complete fantasy adventure in one box. They open it, hand out the heroes and play the same night. From <Price dkk={499} />.
              </p>
              <div id="gift-signup" className="surface scroll-mt-28 p-4 sm:p-5">
                <p className="label mb-3">Gift cards and gift wrap come at launch</p>
                <SignupForm source="gift" cta="Tell me when I can gift it" note="One email when Saga I can be ordered as a gift." />
              </div>
            </div>
            <SlotImage slot="gift" fallback={<SlotImage slot="heroBox" fallback={<BoxLid />} />} />
          </div>
        </section>

        <section className="gutter border-t bg-muted/40">
          <div className="shell flex flex-col gap-10 py-16">
            <SectionHead eyebrow="Why it works as a gift" title="Easy to give. Easy to play." />
            <ul className="grid gap-6 md:grid-cols-3">
              {GIFT_REASONS.map((r) => (
                <li key={r.title} className="flex flex-col gap-2 border-t-2 border-foreground pt-4">
                  <h3 className="display text-2xl">{r.title}</h3>
                  <p className="text-muted-foreground">{r.body}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="gutter border-t">
          <div className="shell grid gap-10 py-16 md:grid-cols-2">
            <SectionHead eyebrow="Perfect for" title="Who to give it to." />
            <ul className="flex flex-col gap-3 text-lg">
              {GIFT_FOR.map((g) => (
                <li key={g} className="flex gap-3"><Check className="mt-1.5 size-5 shrink-0 text-primary" aria-hidden />{g}</li>
              ))}
            </ul>
          </div>
        </section>

        <section className="gutter border-t bg-muted/40">
          <div className="shell flex flex-col gap-10 py-16">
            <SectionHead eyebrow="What they unwrap" title="Everything for the night." />
            <BoxContents />
            <Button asChild variant="outline" className="self-start">
              <Link href={`/sagas/${SAGA_I.handle}`}>See Saga I in detail <ArrowRight /></Link>
            </Button>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
