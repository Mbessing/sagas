import type { Metadata } from "next";
import Link from "next/link";
import { AccentTitle, FaqGrid } from "@/components/sections";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { FAQ } from "@/lib/content";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "FAQ · Sagas",
  description: "Quick answers about Sagas: what's in the box, the tiers, the Kickstarter and shipping.",
};

export default function FaqPage() {
  return (
    <>
      <SiteHeader />
      <main className="gutter">
        <div className="shell flex flex-col gap-8 py-12 md:gap-10 md:py-16">
          <AccentTitle title="Quick answers." />
          <FaqGrid limit={FAQ.length} />
          {SITE.contactEmail && (
            <p className="text-muted-foreground">
              Still wondering? Write to <a href={`mailto:${SITE.contactEmail}`} className="text-foreground underline underline-offset-4 hover:text-primary">{SITE.contactEmail}</a> or read <Link href="/about" className="text-foreground underline underline-offset-4 hover:text-primary">about us</Link>.
            </p>
          )}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
