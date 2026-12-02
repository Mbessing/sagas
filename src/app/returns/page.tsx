import type { Metadata } from "next";
import { Email, F, L, LegalPage, type LegalSection } from "@/components/legal-page";
import { WithdrawalForm } from "@/components/withdrawal-form";
import { COMPANY, SHOP } from "@/lib/company";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "Delivery and returns",
  description: "Shipping times and prices for Sagas boxes, the 14-day right to return, how to withdraw from a purchase, and what to do if something is missing or broken.",
  path: "/returns",
});

const SECTIONS: LegalSection[] = [
  {
    id: "delivery",
    title: "Delivery",
    body: (
      <>
        <p>
          We ship worldwide. Boxes leave our warehouse within <F f={SHOP.dispatch} /> and you get a tracking link by email.
          {SHOP.freeShippingFrom && <> Free shipping on orders over <F f={SHOP.freeShippingFrom} />.</>}
        </p>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b">
                <th className="label py-2 pr-4 font-normal">Where</th>
                <th className="label py-2 pr-4 font-normal">Delivery</th>
                <th className="label py-2 font-normal">Price</th>
              </tr>
            </thead>
            <tbody>
              {SHOP.delivery.map((d) => (
                <tr key={d.region} className="border-b">
                  <td className="py-2 pr-4 text-foreground">{d.region}</td>
                  <td className="py-2 pr-4"><F f={d.time} /></td>
                  <td className="py-2 tabular-nums"><F f={d.price} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>The Digital edition arrives by email as a download link right after payment.</p>
        <p>Outside the EU, your country may charge import duty or VAT when the parcel arrives. That is paid by you.</p>
      </>
    ),
  },
  {
    id: "withdraw",
    title: "Withdraw from a purchase",
    body: (
      <>
        <p>Changed your mind about a box? You have 14 days from the day you receive it. Fill in the form, check it and confirm. We email you a receipt straight away.</p>
        <WithdrawalForm fallbackEmail={COMPANY.email.value} />
      </>
    ),
  },
  {
    id: "returning",
    title: "Sending the box back",
    body: (
      <>
        <p>
          Send the box back within 14 days of withdrawing, to <F f={SHOP.returnsAddress} />. <F f={SHOP.returnShipping} /> Pack it well and keep the receipt from the post office.
        </p>
        <p>We refund what you paid, including the original standard shipping, within 14 days of your withdrawal. We may wait until the box is back or you show us you&apos;ve sent it. The money goes back to the card or account you paid with.</p>
        <p>Open the box and look through it as you would in a shop. If it has been used beyond that, for example tokens punched out or sheets written on, we may take the lost value off the refund.</p>
      </>
    ),
  },
  {
    id: "digital",
    title: "The Digital edition",
    body: (
      <p>
        You get the files straight away, so the 14-day right of withdrawal ends once the download is available. You agree to this with a tick box at checkout, and we repeat it in your order confirmation. If a file is faulty or won&apos;t open, write to us and we send a new one or refund you.
      </p>
    ),
  },
  {
    id: "faulty",
    title: "Missing or broken parts",
    body: (
      <>
        <p>
          A token missing, a sheet misprinted, a die cracked? Write to <Email /> with your order number and a photo. We send the part for free, so you don&apos;t have to return the box. If a parcel arrives damaged, take photos before you unpack it.
        </p>
        <p>
          You have 2 years to complain about faults. Read the details in our <L href="/terms#complaints">terms of sale</L>.
        </p>
      </>
    ),
  },
  {
    id: "standard-form",
    title: "Standard withdrawal form",
    body: (
      <>
        <p>You don&apos;t have to use this form. It is the standard EU form if you prefer to withdraw by email or letter. Copy it, fill it in and send it to us.</p>
        <div className="surface flex flex-col gap-2 p-5 font-mono text-sm text-foreground">
          <p>
            To: <F f={COMPANY.name} />, <F f={COMPANY.address} />, <F f={COMPANY.email} />
          </p>
          <p>I/We (*) hereby give notice that I/We (*) withdraw from my/our (*) contract of sale of the following goods (*)/for the provision of the following service (*):</p>
          <p>Ordered on (*)/received on (*):</p>
          <p>Name of consumer(s):</p>
          <p>Address of consumer(s):</p>
          <p>Signature of consumer(s) (only if this form is sent on paper):</p>
          <p>Date:</p>
          <p className="text-muted-foreground">(*) Delete as appropriate.</p>
        </div>
      </>
    ),
  },
];

export default function ReturnsPage() {
  return (
    <LegalPage
      label="Delivery and returns"
      title="Shipping, returns and refunds."
      intro={<p>Boxes ship worldwide and you have 14 days to change your mind. Something missing or broken? We send the part.</p>}
      sections={SECTIONS}
      toc={false}
    />
  );
}
