import Link from "next/link";
import { SignupForm } from "./signup-form";

export function SiteFooter() {
  return (
    <footer className="gutter border-t pb-24">
      <div className="shell grid gap-10 py-12 md:grid-cols-[1.2fr_1fr]">
        <div className="flex flex-col gap-3">
          <p className="display text-4xl">Sagas</p>
          <p className="max-w-sm text-sm text-muted-foreground">Complete one-night adventures in a box. Designed in Denmark, played anywhere.</p>
          <nav aria-label="Footer" className="label mt-2 flex flex-wrap gap-x-5 gap-y-2 text-muted-foreground">
            <Link href="/sagas/day-zero" className="hover:text-foreground">Saga I</Link>
            <Link href="/#sagas" className="hover:text-foreground">All Sagas</Link>
            <Link href="/gift" className="hover:text-foreground">Gifts</Link>
            <Link href="/#faq" className="hover:text-foreground">FAQ</Link>
            <Link href="/privacy" className="hover:text-foreground">Privacy</Link>
            <Link href="/design-system" className="hover:text-foreground">Design system</Link>
          </nav>
        </div>
        <div className="flex flex-col gap-2">
          <p className="label">News from the table</p>
          <SignupForm source="footer" cta="Subscribe" note="New Sagas, playtests and launch dates. A few emails a year." compact />
        </div>
      </div>
      <div className="shell label border-t pt-4 text-[0.65rem] text-muted-foreground">Draft site · Sagas is a working name · Prices are planned and may change</div>
    </footer>
  );
}
