/**
 * Company and shop facts used by the footer and the legal pages (terms, returns, privacy, cookies).
 * Change them here and every page follows.
 *
 * PLACEHOLDERS: every value marked TODO is a dummy. Fill them in before the shop opens.
 * While a value is a placeholder the legal pages show it highlighted, so nothing slips through.
 */
import { SITE } from "@/lib/site";

export type Fact = { value: string; placeholder?: boolean };

const todo = (value: string): Fact => ({ value, placeholder: true });
const fact = (value: string): Fact => ({ value });

export const COMPANY = {
  /** TODO: the registered name once the company exists (ApS or enkeltmandsvirksomhed). */
  name: todo("Sagas ApS"),
  /** TODO: registered postal address. Must be a real address you can receive returns and letters at. */
  address: todo("Eksempelvej 1, 2100 København Ø, Denmark"),
  /** TODO: CVR number from virk.dk. */
  cvr: todo("12345678"),
  /** TODO: playsagas.com is not registered yet. Set in SITE.contactEmail (src/lib/site.ts). */
  email: todo(SITE.contactEmail ?? "hello@playsagas.com"),
  /** Optional. Leave null to show no phone number. */
  phone: null as Fact | null,
};

export const SHOP = {
  /** The currency the card is charged in. Other currencies on the site are shown as estimates. */
  chargeCurrency: fact("DKK"),
  /** TODO: real dispatch time once a fulfilment partner is chosen. */
  dispatch: todo("2–3 working days"),
  /** TODO: real delivery times per region from the fulfilment partner. */
  delivery: [
    { region: "Denmark", time: todo("1–3 working days"), price: todo("DKK 49") },
    { region: "Rest of the EU", time: todo("3–7 working days"), price: todo("DKK 79") },
    { region: "UK, Norway and Switzerland", time: todo("4–8 working days"), price: todo("DKK 99") },
    { region: "Rest of the world", time: todo("7–14 working days"), price: todo("DKK 129") },
  ],
  /** TODO: free shipping threshold, or null for none. */
  freeShippingFrom: todo("DKK 800 within the EU") as Fact | null,
  /** TODO: the carrier(s) the fulfilment partner uses. */
  carriers: todo("GLS, PostNord or DHL"),
  /** TODO: the warehouse that receives returns (fulfilment partner), if different from the company address. */
  returnsAddress: todo("Sagas Returns, c/o fulfilment partner, address to come"),
  /** TODO: your call. Customers paying return shipping is normal and legal; free returns sell better. */
  returnShipping: todo("Return shipping is paid by you."),
  /** TODO: who takes payments. Shopify Payments is the plan (see the commerce plan). */
  paymentProvider: todo("Shopify Payments"),
  paymentMethods: todo("Visa, Mastercard, MobilePay, Apple Pay and Google Pay"),
};

/** The date shown as "Last updated" on the legal pages. Bump it whenever a page changes in substance. */
export const LEGAL_UPDATED = "2 December 2026";

/** One line used on every legal page and the footer. */
export const companyLine = () => `${COMPANY.name.value} · CVR ${COMPANY.cvr.value} · ${COMPANY.address.value}`;
