import Link from "next/link";
import { SAGAS } from "@/lib/products";
import { CurrencySelect } from "./price";

/**
 * Minimal footer in Countdown's layout: brand with one short line, two link
 * columns, then the currency picker. One row, no rules.
 * Add social links and a contact email under the brand once they exist.
 */
const LINKS = [
  ...SAGAS.map((s) => ({ href: `/one-shots/${s.handle}`, label: s.title })),
  { href: "/gift", label: "Gifts" },
  { href: "/#faq", label: "FAQ" },
  { href: "/#signup", label: "Launch news" },
  { href: "/privacy", label: "Privacy" },
];

export function SiteFooter() {
  return (
    <footer className="gutter pb-24">
      <div className="shell flex flex-col gap-10 py-14 md:flex-row md:justify-between">
        <div className="flex flex-col gap-2">
          <p className="display text-4xl">Sagas</p>
          <p className="text-sm text-muted-foreground">© {new Date().getFullYear()} Sagas · Copenhagen</p>
          {/* CC-BY-4.0 attribution for the 5e SRD, required when we use it. */}
          <p className="text-xs text-muted-foreground/70">Uses the SRD 5.1 under CC-BY-4.0</p>
        </div>
        <nav aria-label="Footer" className="grid gap-2 sm:grid-flow-col sm:grid-rows-4 sm:gap-x-16">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="text-sm text-muted-foreground transition-colors hover:text-foreground">
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="label flex items-start gap-1 text-xs text-muted-foreground">Prices in <CurrencySelect /></div>
      </div>
    </footer>
  );
}
