import Link from "next/link";
import { PROOF } from "@/lib/site";
import { CurrencySelect } from "./price";

export function SiteFooter() {
  return (
    <footer className="gutter border-t pb-24">
      <div className="shell flex flex-col gap-6 py-10 md:flex-row md:items-end md:justify-between">
        <div className="flex flex-col gap-2">
          <p className="display text-4xl">Sagas</p>
          <p className="text-sm text-muted-foreground">Premium one-shot adventures. Everything in the box.</p>
        </div>
        <nav aria-label="Footer" className="label flex flex-wrap gap-x-5 gap-y-2 text-muted-foreground">
          <Link href="/#one-shots" className="hover:text-foreground">One-shots</Link>
          <Link href="/gift" className="hover:text-foreground">Gifts</Link>
          <Link href="/#faq" className="hover:text-foreground">FAQ</Link>
          <Link href="/privacy" className="hover:text-foreground">Privacy</Link>
          <Link href="/design-system" className="hover:text-foreground">Design system</Link>
        </nav>
      </div>
      <div className="shell label flex flex-wrap items-center justify-between gap-3 border-t pt-4 text-[0.65rem] text-muted-foreground">
        <span>Concept site · Sagas is a working name · Prices are planned{PROOF.sample && " · Reviews and ratings are samples"}</span>
        <span className="flex items-center gap-1">Prices in <CurrencySelect /></span>
      </div>
    </footer>
  );
}
