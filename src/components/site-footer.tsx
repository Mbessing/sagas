import Link from "next/link";
import { SAGAS } from "@/lib/products";
import { CurrencySelect } from "./price";

/**
 * Footer, structured like Countdown's: brand and where we are on the left,
 * link columns in the middle, payment methods, then a thin legal bar.
 * Add social links and a contact email here once the accounts exist.
 */
const COLUMNS = [
  {
    title: "One-shots",
    links: [...SAGAS.map((s) => ({ href: `/one-shots/${s.handle}`, label: s.title })), { href: "/gift", label: "Gifts" }],
  },
  {
    title: "Help",
    links: [
      { href: "/#faq", label: "FAQ" },
      { href: "/#signup", label: "Launch news" },
      { href: "/privacy", label: "Privacy" },
      { href: "/design-system", label: "Design system" },
    ],
  },
];

const PAYMENTS = ["Visa", "Mastercard", "MobilePay", "Apple Pay", "Google Pay"];

export function SiteFooter() {
  return (
    <footer className="gutter pb-24">
      <div className="shell grid grid-cols-2 gap-x-6 gap-y-10 py-14 md:grid-cols-[1.4fr_1fr_1fr_1.2fr] md:gap-8">
        <div className="col-span-2 flex flex-col gap-3 md:col-span-1">
          <p className="display text-4xl">Sagas</p>
          <p className="max-w-xs text-sm text-muted-foreground">Premium one-shot adventures. Everything in the box.</p>
          <p className="text-sm text-muted-foreground">Designed and playtested in Copenhagen, Denmark.</p>
        </div>
        {COLUMNS.map((col) => (
          <nav key={col.title} aria-label={col.title} className="flex flex-col gap-2.5">
            <p className="label text-xs text-primary">{col.title}</p>
            {col.links.map((l) => (
              <Link key={l.href} href={l.href} className="text-sm text-muted-foreground transition-colors hover:text-foreground">
                {l.label}
              </Link>
            ))}
          </nav>
        ))}
        <div className="col-span-2 flex flex-col gap-3 md:col-span-1">
          <p className="label text-xs text-primary">We accept</p>
          <ul className="flex flex-wrap gap-1.5">
            {PAYMENTS.map((p) => (
              <li key={p} className="label rounded-sm border px-2 py-1 text-[0.65rem] text-muted-foreground">{p}</li>
            ))}
          </ul>
          <p className="text-xs text-muted-foreground">Ships from the EU, the UK and the US.</p>
        </div>
      </div>
      <div className="shell label flex flex-wrap items-center justify-between gap-3 border-t pt-4 text-[0.65rem] text-muted-foreground">
        <span>© {new Date().getFullYear()} Sagas · 5th edition compatible, uses the SRD 5.1 under CC-BY-4.0</span>
        <span className="flex items-center gap-1">Prices in <CurrencySelect /></span>
      </div>
    </footer>
  );
}
