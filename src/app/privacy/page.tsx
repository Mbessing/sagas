import type { Metadata } from "next";
import { Email, F, L, LegalPage, type LegalSection } from "@/components/legal-page";
import { COMPANY, SHOP } from "@/lib/company";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "Privacy policy",
  description: "Which personal data Sagas collects when you sign up, back the campaign or buy, why, who handles it for us, how long we keep it and your rights.",
  path: "/privacy",
});

/** Structured like Countdown's privatlivspolitik. Update "Who handles it" whenever a provider is added. */
const SECTIONS: LegalSection[] = [
  {
    id: "controller",
    title: "Who is responsible",
    body: (
      <p>
        <F f={COMPANY.name} />, CVR <F f={COMPANY.cvr} />, <F f={COMPANY.address} />, is the data controller for the personal data described here. Write to <Email /> about anything on this page.
      </p>
    ),
  },
  {
    id: "what",
    title: "What we collect and why",
    body: (
      <>
        <p>
          <strong className="text-foreground">Email signup.</strong> Your email address, where on the site you signed up, the site style you were viewing and, if you picked one, the edition. We use it to send you launch news and, if you want them, a few emails a year about new one-shots. Basis: your consent (GDPR art. 6(1)(a)). You can unsubscribe in every email.
        </p>
        <p>
          <strong className="text-foreground">Orders.</strong> Name, delivery and billing address, email, phone number if you add it, what you bought and the payment status. We use it to deliver your order, send the confirmation and download link, and handle returns and complaints. Basis: our contract with you (art. 6(1)(b)).
        </p>
        <p>
          <strong className="text-foreground">Payment.</strong> Card and wallet payments are handled by <F f={SHOP.paymentProvider} />. We never see your full card number.
        </p>
        <p>
          <strong className="text-foreground">Withdrawals, complaints and questions.</strong> What you send us through the withdrawal form, by email or on social media, so we can answer and fix it. Basis: our contract with you, or our legitimate interest in answering you (art. 6(1)(f)).
        </p>
        <p>
          <strong className="text-foreground">Bookkeeping.</strong> Order and payment records, because the Danish Bookkeeping Act requires it. Basis: legal obligation (art. 6(1)(c)).
        </p>
        <p>
          <strong className="text-foreground">Visitor statistics.</strong> Vercel Web Analytics counts page visits without cookies and without identifying you. Basis: our legitimate interest in knowing which pages work.
        </p>
        <p>
          <strong className="text-foreground">Kickstarter backers.</strong> If you back the campaign, Kickstarter and our pledge manager collect your details under their own privacy policies. We receive your name, email, address and reward so we can ship it. Basis: our contract with you.
        </p>
      </>
    ),
  },
  {
    id: "processors",
    title: "Who handles it for us",
    body: (
      <>
        <p>We never sell your data. These providers process it on our behalf:</p>
        <ul className="flex list-disc flex-col gap-1 pl-5">
          <li>Vercel: hosts the site and counts visits without cookies.</li>
          <li>Klaviyo: sends our emails and keeps the signup list.</li>
          <li><F f={{ value: "Shopify", placeholder: true }} />: runs the shop, checkout and payments, and sends order emails.</li>
          <li><F f={{ value: "Fulfilment partner (to be chosen)", placeholder: true }} />: packs and ships boxes, and receives returns.</li>
          <li>Shipping carriers: get your name, address, email and phone to deliver the parcel.</li>
          <li>Kickstarter and <F f={{ value: "BackerKit or Gamefound", placeholder: true }} />: run the campaign and pledge manager.</li>
        </ul>
      </>
    ),
  },
  {
    id: "transfers",
    title: "Data outside the EU",
    body: (
      <p>
        Some of these providers, including Vercel, Klaviyo, Shopify and Kickstarter, may handle data in the USA or Canada. Those transfers rely on the EU-U.S. Data Privacy Framework, an EU adequacy decision or the European Commission&apos;s standard contractual clauses.
      </p>
    ),
  },
  {
    id: "retention",
    title: "How long we keep it",
    body: (
      <ul className="flex list-disc flex-col gap-1 pl-5">
        <li>Signup: until you unsubscribe. We delete it within 30 days after that.</li>
        <li>Orders: as long as needed for delivery, returns and the 2-year complaint period, so about 3 years.</li>
        <li>Bookkeeping records: 5 years from the end of the financial year, as Danish law requires.</li>
        <li>Questions and complaints: deleted when the matter is closed and no longer relevant.</li>
      </ul>
    ),
  },
  {
    id: "device",
    title: "Stored on your device",
    body: (
      <p>
        The site remembers a few choices, like currency and site style, in your browser. No tracking or advertising cookies. See the full list in the <L href="/cookies">cookie policy</L>.
      </p>
    ),
  },
  {
    id: "rights",
    title: "Your rights",
    body: (
      <>
        <p>You can ask to see the data we hold about you, have it corrected or deleted, limit or object to how we use it, and get it in a format you can take elsewhere. Where you gave consent, you can withdraw it at any time. Write to <Email />.</p>
        <p>
          If you think we handle your data wrongly, you can complain to Datatilsynet, the Danish Data Protection Agency, Carl Jacobsens Vej 35, 2500 Valby, at <L href="https://www.datatilsynet.dk">datatilsynet.dk</L>.
        </p>
      </>
    ),
  },
];

export default function Privacy() {
  return (
    <LegalPage
      label="Privacy policy"
      title="Your data, kept to what we need."
      intro={<p>Which personal data we collect when you sign up, back the campaign or buy from us, what we use it for and what you can ask us to do with it.</p>}
      sections={SECTIONS}
    />
  );
}
