import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SITE } from "@/lib/site";
import { CurrencySelect, Saving } from "./price";

export function AnnouncementBar() {
  return (
    <div className="gutter bg-primary text-primary-foreground">
      <Link href="/#signup" className="shell label flex min-h-9 items-center justify-center gap-2 py-2 text-center text-[0.7rem] hover:underline">
        <span>{SITE.launchLabel}. Early birds save <Saving from={599} to={499} /> on Saga I</span> <ArrowRight className="size-3.5 shrink-0" />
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
            <Link href="/gift" className="label hover:text-primary">Gifts</Link>
            <Link href="/#faq" className="label hover:text-primary">FAQ</Link>
          </nav>
          <div className="flex items-center gap-2">
            <CurrencySelect />
            <Button asChild size="sm">
              <Link href="/#signup">Early-bird price</Link>
            </Button>
          </div>
        </div>
      </header>
    </>
  );
}
