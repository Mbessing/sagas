import type { Metadata } from "next";
import Link from "next/link";
import { AccentTitle, FaqGrid } from "@/components/sections";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { FAQ } from "@/lib/content";
import { SITE } from "@/lib/site";
import { jsonLd, pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "FAQ",
  description: "Quick answers about Sagas one-shots: what's in the box, whether you need the D&D books, the tiers, the Kickstarter and shipping.",
  path: "/faq",
});

export default function FaqPage() {
  return (
    <>
      <SiteHeader />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLd({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: FAQ.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
        })}
      />
      <main className="gutter">
        <div className="shell flex flex-col gap-8 py-12 md:gap-10 md:py-16">
          <AccentTitle as="h1" title="Quick answers." />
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
