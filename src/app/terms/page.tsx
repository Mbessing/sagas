import type { Metadata } from "next";
import { Email, F, L, LegalPage, type LegalSection } from "@/components/legal-page";
import { COMPANY, SHOP } from "@/lib/company";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "Terms of sale",
  description: "The terms for buying Sagas one-shots: prices, payment, delivery, the 14-day right of withdrawal, the Digital edition, complaints and warranty.",
  path: "/terms",
});

/**
 * Terms of sale (handelsbetingelser). Written for Danish law and EU consumers,
 * structured like Countdown's. Facts that change live in src/lib/company.ts.
 * Have a lawyer or Forbrugerrådet's checklist look over it before the shop opens.
 */
const SECTIONS: LegalSection[] = [
  {
    id: "company",
    title: "Who you buy from",
    body: (
      <>
        <p>
          You buy from <F f={COMPANY.name} />, <F f={COMPANY.address} />, CVR <F f={COMPANY.cvr} />. Write to us at <Email />
          {COMPANY.phone && <> or call <F f={COMPANY.phone} /></>}.
        </p>
      </>
    ),
  },
  {
    id: "scope",
    title: "When these terms apply",
    body: (
      <>
        <p>These terms apply when you buy from our shop on this site. They are in English. If you live in another country, you keep the consumer rights the law of that country gives you.</p>
        <p>Pledges on Kickstarter are not bought here. They follow Kickstarter&apos;s own terms and our campaign page (see <a href="#kickstarter" className="text-foreground underline underline-offset-4 hover:text-primary">Kickstarter pledges</a> below).</p>
      </>
    ),
  },
  {
    id: "products",
    title: "Products and prices",
    body: (
      <>
        <p>Each one-shot comes in three editions. Digital is files, a Foundry VTT module to download, plus the adaptive soundtrack in Pocket Bard. Core is the full box. Collector&apos;s is the box with upgraded parts. The product page lists exactly what each edition contains.</p>
        <p>
          All prices are in Danish kroner (DKK) and include 25% Danish VAT. We charge your card in <F f={SHOP.chargeCurrency} />. Prices shown in other currencies are estimates to help you, and your bank sets the final rate.
        </p>
        <p>Shipping is added at checkout and shown before you pay. You see the full price, with VAT and shipping, before you place the order.</p>
        <p>Orders shipped outside the EU may have import duty, local VAT or a customs fee charged by your country when the parcel arrives. These are paid by you and are not part of our price.</p>
      </>
    ),
  },
  {
    id: "ordering",
    title: "Ordering",
    body: (
      <>
        <p>You order by adding one-shots to the basket, filling in your details and choosing Place order. Before that, you can check and correct everything you&apos;ve entered.</p>
        <p>The contract is made when we send you an order confirmation by email. The confirmation lists what you bought, the price and these terms, so you have a copy. Keep it. We store the order too, and you can ask us for a copy.</p>
        <p>You must be 18 or older to order, or have permission from a parent or guardian. If an obvious error slips into a price or a product description, we&apos;re not bound by it. We&apos;ll contact you and you can cancel for a full refund.</p>
      </>
    ),
  },
  {
    id: "payment",
    title: "Payment",
    body: (
      <>
        <p>
          You can pay with <F f={SHOP.paymentMethods} />. Payments are handled by <F f={SHOP.paymentProvider} />, so we never see or store your full card details.
        </p>
        <p>For boxes, the amount is reserved when you order and only taken from your card when we ship. For the Digital edition, it is taken at once, because you get the files straight away.</p>
      </>
    ),
  },
  {
    id: "delivery",
    title: "Delivery",
    body: (
      <>
        <p>
          We ship worldwide. Boxes leave our warehouse within <F f={SHOP.dispatch} /> and travel with <F f={SHOP.carriers} />. You get a tracking link by email. Delivery times and prices per region are on the <L href="/returns#delivery">Delivery and returns</L> page.
        </p>
        <p>The Digital edition is delivered by email as a download link right after payment. The PDFs and MP3s work on any device. The Foundry VTT module needs your own copy of Foundry Virtual Tabletop.</p>
        <p>The risk passes to you when the parcel is delivered. If it arrives damaged, take photos and tell us within a few days so we can claim it from the carrier and send you a new one.</p>
      </>
    ),
  },
  {
    id: "withdrawal",
    title: "Right of withdrawal: 14 days",
    body: (
      <>
        <p>
          <strong className="text-foreground">Boxes (Core and Collector&apos;s).</strong> You can change your mind and withdraw from the purchase within 14 days, with no reason needed. The 14 days start on the day you receive the box. If one order arrives in several parcels, they start when you receive the last one.
        </p>
        <p>
          To withdraw, tell us clearly before the 14 days are up. The easiest way is the <L href="/returns#withdraw">withdrawal form</L>. You can also email <Email /> or use the standard form on the same page. Then send the box back within 14 days of telling us. <F f={SHOP.returnShipping} /> Send it to <F f={SHOP.returnsAddress} />.
        </p>
        <p>
          We refund what you paid, including the original standard shipping, within 14 days of hearing from you. We may wait until we have the box back or you show us you&apos;ve sent it. The refund goes to the payment method you used, at no cost to you.
        </p>
        <p>
          You may open the box and look at the contents as you would in a shop. If you use it beyond that, for example by punching out the tokens or writing on the character sheets, we may take the lost value off the refund.
        </p>
        <p>
          <strong className="text-foreground">Digital edition.</strong> Because you get the files straight away, at checkout you ask us to deliver at once and confirm that you lose the right of withdrawal once the download is available. We repeat this in your order confirmation. This follows the Danish Consumer Contracts Act (forbrugeraftaleloven) § 18. Your right to complain about faulty files is not affected.
        </p>
        <p>If an order has both a box and the Digital edition, the box keeps its 14 days.</p>
      </>
    ),
  },
  {
    id: "complaints",
    title: "Faults, missing parts and warranty",
    body: (
      <>
        <p>
          You have 2 years to complain about faults under the Danish Sale of Goods Act (købeloven). This covers faults that were there when you received the product, not normal wear. Tell us within a reasonable time after you find the fault. Within 2 months is always in time.
        </p>
        <p>
          Write to <Email /> with your order number, what is wrong and a photo if you can. Missing tokens, a misprinted sheet or a cracked die: we send the replacement part for free, so you don&apos;t have to return the whole box. If we can&apos;t fix it, you get a new product, a price reduction or your money back.
        </p>
        <p>We pay reasonable return shipping for justified complaints. If a download link or file doesn&apos;t work, we send a new one or refund you.</p>
      </>
    ),
  },
  {
    id: "disputes",
    title: "If we can't agree",
    body: (
      <>
        <p>Write to us first. We&apos;d rather fix it with you.</p>
        <p>
          If we can&apos;t agree, you can complain to the Danish Centre for Complaint Resolution (Nævnenes Hus, Center for Klageløsning), Toldboden 2, 8800 Viborg, at <L href="https://naevneneshus.dk">naevneneshus.dk</L>. If you live in another EU country, the European Consumer Centre Denmark can help at <L href="https://forbrug.dk/consumer-europe">forbrug.dk</L>.
        </p>
      </>
    ),
  },
  {
    id: "kickstarter",
    title: "Kickstarter pledges",
    body: (
      <>
        <p>
          A pledge on Kickstarter is made through Kickstarter and follows <L href="https://www.kickstarter.com/terms-of-use">Kickstarter&apos;s Terms of Use</L> and our campaign page. Your card is only charged if the campaign reaches its goal. After the campaign we collect addresses and shipping through a pledge manager, and we post updates until every box is delivered.
        </p>
        <p>Delivery dates in a campaign are our best estimate, not a promise. If we can&apos;t deliver your reward, we refund you. The 2-year right to complain about faults covers every reward we ship.</p>
      </>
    ),
  },
  {
    id: "safety",
    title: "Product safety",
    body: (
      <>
        <p>Sagas boxes are games for ages 14 and up. They are not toys.</p>
        <p>
          <strong className="text-foreground">Warning: not suitable for children under 3. Small parts. Choking hazard.</strong> Dice and tokens are small enough to swallow. Keep them away from young children and pets.
        </p>
        <p>
          Manufacturer and responsible in the EU: <F f={COMPANY.name} />, <F f={COMPANY.address} />, <Email />.
        </p>
      </>
    ),
  },
  {
    id: "copyright",
    title: "Your copy and our rights",
    body: (
      <>
        <p>The stories, art, maps and files belong to us. You may use them at your own table and print copies for your own group. The soundtrack plays in the Pocket Bard app and follows Pocket Bard&apos;s terms. You may not share the files, sell them or upload them for others.</p>
        <p>Sagas is 5E-compatible and uses the System Reference Document 5.1 under the Creative Commons Attribution 4.0 licence. Sagas is not affiliated with or endorsed by Wizards of the Coast.</p>
      </>
    ),
  },
  {
    id: "data",
    title: "Your personal data",
    body: (
      <p>
        We use your details to handle your order and as our privacy policy describes. Read it in the <L href="/privacy">privacy policy</L> and the <L href="/cookies">cookie policy</L>.
      </p>
    ),
  },
  {
    id: "law",
    title: "Law and changes",
    body: (
      <>
        <p>Danish law applies. This never takes away the mandatory consumer protection of the country you live in.</p>
        <p>We may update these terms. The version that applies to your order is the one in your order confirmation.</p>
      </>
    ),
  },
];

export default function TermsPage() {
  return (
    <LegalPage
      label="Terms of sale"
      title="The fine print, in plain words."
      intro={<p>What you can expect when you buy from Sagas: prices, payment, delivery, returns and what happens if something goes wrong.</p>}
      sections={SECTIONS}
    />
  );
}
