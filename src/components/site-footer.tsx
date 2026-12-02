import Link from "next/link";
import { SAGAS } from "@/lib/products";
import { COMPANY } from "@/lib/company";

/**
 * Footer modelled on Countdown's: company details and socials on the left,
 * links in two columns on the right, legal links in a bottom row.
 * Company details come from src/lib/company.ts (still placeholders there).
 * PLACEHOLDER: social URLs are "#" until the accounts exist.
 */

const SOCIAL = [
  {
    label: "Facebook",
    href: "#",
    path: "M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.628-5.373-12-12-12s-12 5.372-12 12c0 5.628 3.874 10.35 9.101 11.647Z",
  },
  {
    label: "Instagram",
    href: "#",
    path: "M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881z",
  },
];

const COLUMNS = [
  [...SAGAS.map((s) => ({ href: `/one-shots/${s.handle}`, label: s.title })), { href: "/gift", label: "Gifts" }],
  [
  { href: "/faq", label: "FAQ" },
  { href: "/about", label: "About" },
  { href: "/returns", label: "Delivery and returns" },
  { href: "/#signup", label: "Launch news" },
  ],
];

/** Required on a Danish/EU shop: terms of sale, privacy and cookie policy, reachable from every page. */
const LEGAL = [
  { href: "/terms", label: "Terms of sale" },
  { href: "/privacy", label: "Privacy" },
  { href: "/cookies", label: "Cookies" },
];

export function SiteFooter() {
  return (
    <footer className="doodles gutter pb-20 md:pb-0">
      <div className="shell grid grid-cols-2 gap-10 pt-12 pb-10 md:grid-cols-3 md:gap-8">
        <div className="col-span-2 flex flex-col gap-4 md:col-span-1">
          <p className="text-sm leading-relaxed text-muted-foreground">
            {COMPANY.name.value}
            <br />
            {COMPANY.address.value}
            <br />
            CVR-nr. {COMPANY.cvr.value}
            <br />
            <a href={`mailto:${COMPANY.email.value}`} className="hover:text-foreground">{COMPANY.email.value}</a>
          </p>
          <div className="flex items-center gap-3">
            {SOCIAL.map((s) => (
              <a key={s.label} href={s.href} aria-label={s.label} className="text-muted-foreground transition-colors hover:text-foreground">
                <svg viewBox="0 0 24 24" className="size-5" fill="currentColor" aria-hidden><path d={s.path} /></svg>
              </a>
            ))}
          </div>
          {/* CC-BY-4.0 attribution for the 5e SRD, required when we use it. */}
          <p className="text-xs text-muted-foreground/70">Uses the SRD 5.1 under CC-BY-4.0</p>
        </div>
        {COLUMNS.map((links, i) => (
          <nav key={i} aria-label={i === 0 ? "One-shots" : "Help"} className="flex flex-col gap-2">
            {links.map((l) => (
              <Link key={l.href} href={l.href} className="text-sm text-muted-foreground transition-colors hover:text-foreground">
                {l.label}
              </Link>
            ))}
          </nav>
        ))}
      </div>
      <div className="shell flex flex-wrap items-center gap-x-5 gap-y-2 border-t py-5 text-xs text-muted-foreground">
        <span>© {new Date().getFullYear()} {COMPANY.name.value}</span>
        {LEGAL.map((l) => (
          <Link key={l.href} href={l.href} className="transition-colors hover:text-foreground">{l.label}</Link>
        ))}
        <span className="sm:ml-auto">Prices include VAT</span>
      </div>
    </footer>
  );
}
