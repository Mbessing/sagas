import type { Metadata } from "next";
import { Email, L, LegalPage, type LegalSection } from "@/components/legal-page";
import { GEO_COOKIE } from "@/lib/currency";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "Cookie policy",
  description: "Sagas uses no tracking or advertising cookies. Here is everything the site stores in your browser and why.",
  path: "/cookies",
});

/**
 * Keep this list in step with the code: every cookie, localStorage and sessionStorage key.
 * Adding Google Analytics, Meta Pixel or similar needs a consent banner first (Countdown has one to copy).
 */
const STORED: { name: string; kind: string; purpose: string; lasts: string }[] = [
  { name: GEO_COOKIE, kind: "Cookie", purpose: "Picks a currency to show prices in, from the country your visit comes from.", lasts: "30 days" },
  { name: "sagas-currency", kind: "Local storage", purpose: "The currency you picked yourself.", lasts: "Until you clear it" },
  { name: "sagas-style", kind: "Local storage", purpose: "The site style you picked.", lasts: "Until you clear it" },
  { name: "sagas-cart", kind: "Local storage", purpose: "What is in your basket.", lasts: "Until you clear it" },
  { name: "sagas-stage", kind: "Local storage", purpose: "Preview tool only: which version of the site you are viewing.", lasts: "Until you clear it" },
  { name: "sagas-tier", kind: "Session storage", purpose: "The edition you picked in the box table, so the signup can note it.", lasts: "Until you close the tab" },
];

const SECTIONS: LegalSection[] = [
  {
    id: "short",
    title: "The short version",
    body: (
      <p>
        We use no tracking, statistics or advertising cookies, so there is no cookie banner. The site only stores a few choices that make it work the way you set it. Visits are counted by Vercel Web Analytics, which uses no cookies and doesn&apos;t identify you.
      </p>
    ),
  },
  {
    id: "list",
    title: "Everything we store",
    body: (
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b">
              <th className="label py-2 pr-4 font-normal">Name</th>
              <th className="label py-2 pr-4 font-normal">Type</th>
              <th className="label py-2 pr-4 font-normal">What it does</th>
              <th className="label py-2 font-normal">Kept</th>
            </tr>
          </thead>
          <tbody>
            {STORED.map((s) => (
              <tr key={s.name} className="border-b align-top">
                <td className="py-2 pr-4 font-mono text-xs text-foreground">{s.name}</td>
                <td className="py-2 pr-4 whitespace-nowrap">{s.kind}</td>
                <td className="py-2 pr-4">{s.purpose}</td>
                <td className="py-2 whitespace-nowrap">{s.lasts}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    ),
  },
  {
    id: "checkout",
    title: "Checkout and the campaign",
    body: (
      <p>
        When you go to checkout, the shop system and payment provider set cookies they need to keep your order and payment safe. Kickstarter sets its own cookies on its site. Both follow their own cookie policies.
      </p>
    ),
  },
  {
    id: "manage",
    title: "Clearing it",
    body: (
      <p>
        You can delete cookies and site data at any time in your browser settings. The site still works, it just forgets your choices. If we ever add statistics or marketing cookies, we will ask for your consent first and update this page.
      </p>
    ),
  },
  {
    id: "contact",
    title: "Questions",
    body: (
      <p>
        Write to <Email />. How we handle personal data is in the <L href="/privacy">privacy policy</L>.
      </p>
    ),
  },
];

export default function CookiesPage() {
  return (
    <LegalPage
      label="Cookie policy"
      title="No tracking cookies."
      intro={<p>What the site stores in your browser, and why.</p>}
      sections={SECTIONS}
      toc={false}
    />
  );
}
