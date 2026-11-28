/**
 * Product catalogue. Local data for now; when the shop opens this becomes a
 * thin wrapper around the Shopify Storefront API with the same shape.
 */
export type Edition = {
  id: "box" | "host";
  name: string;
  price: number;
  earlyBird?: number;
  summary: string;
  includes: string[];
};

export type Product = {
  handle: string;
  saga: string;
  title: string;
  tagline: string;
  description: string[];
  editions: Edition[];
  specs: [string, string][];
};

export const CURRENCY = "DKK";
export const formatPrice = (n: number) => `${CURRENCY} ${n.toLocaleString("da-DK")}`;

export const SAGA_I: Product = {
  handle: "the-drowned-bell",
  saga: "Saga I",
  title: "The Drowned Bell",
  tagline: "A bell rings under a frozen lake. The village says it hasn't rung in a hundred years.",
  description: [
    "A complete fantasy one-shot for 3–5 players and one Game Master, compatible with 5th edition rules.",
    "Everything you need is in the box: the GM manual with read-aloud text, fold-out battle maps, punch-out tokens, five ready-to-play heroes, a seven-dice set, a GM screen and a soundtrack card. Open it at seven, finish the saga by midnight.",
  ],
  editions: [
    {
      id: "box",
      name: "Saga box",
      price: 599,
      earlyBird: 499,
      summary: "Everything for one complete night.",
      includes: ["GM manual", "Battle maps", "Tokens", "5 hero sheets", "7-dice set", "GM screen", "Soundtrack card"],
    },
    {
      id: "host",
      name: "Host Edition",
      price: 899,
      earlyBird: 799,
      summary: "The box plus everything a host wants.",
      includes: ["Everything in the Saga box", "Party dice pack (5 sets)", "Map & token pack", "Fold-flat dice tray", "Host refill pack"],
    },
  ],
  specs: [
    ["Players", "3–5 plus one Game Master"],
    ["Play time", "4–5 hours, one evening"],
    ["Age", "14+"],
    ["Rules", "5th edition compatible (SRD 5.1)"],
    ["Prep needed", "About 15 minutes of reading"],
    ["Box", "Square two-piece, about 23 × 23 cm, under 1 kg"],
    ["Language", "English"],
  ],
};

export const PRODUCTS = [SAGA_I];
