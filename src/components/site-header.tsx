import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SITE } from "@/lib/site";

export function AnnouncementBar() {
  return (
    <div className="gutter bg-primary text-primary-foreground">
      <Link href="/#signup" className="shell label flex min-h-9 items-center justify-center gap-2 py-2 text-center text-[0.7rem] hover:underline">
        {SITE.launchLabel}. Early birds save {SITE.earlyBirdSaving} on Saga I <ArrowRight className="size-3.5 shrink-0" />
      </Link>
    </div>
  );
}

export function SiteHeader() {
  return (
    <>
      <AnnouncementBar />
      <header className="sticky z-40 border-b bg-background/90 backdrop-blur" style={{ top: "env(safe-area-inset-top, 0px)" }}>
        <div className="shell gutter flex h-16 items-center justify-between gap-4">
          <Link href="/" className="display text-3xl" aria-label="Sagas home">
            Sagas
          </Link>
          <nav aria-label="Main" className="hidden items-center gap-6 md:flex">
            <Link href="/sagas/the-drowned-bell" className="label hover:text-primary">Saga I</Link>
            <Link href="/#inside" className="label hover:text-primary">What&apos;s inside</Link>
            <Link href="/#editions" className="label hover:text-primary">Editions</Link>
            <Link href="/#faq" className="label hover:text-primary">FAQ</Link>
          </nav>
          <Button asChild size="sm">
            <Link href="/#signup">Early-bird price</Link>
          </Button>
        </div>
      </header>
    </>
  );
}
