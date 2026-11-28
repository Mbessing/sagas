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
  handle: "day-zero",
  saga: "Saga I",
  title: "Day Zero",
  tagline: "Copenhagen, 23:47. Every phone in the country buzzes at once: get to Kastellet before 06:00. After that, nobody is coming.",
  description: [
    "A complete survival one-shot for 3–5 players and one Game Master, on 5th edition rules. No elves and no swords: you play ordinary people (a nurse, an electrician, a courier, a bouncer) on the night the Red Fever reaches the city.",
    "Everything you need is in the box: the GM manual with read-aloud text, fold-out battle maps, punch-out tokens, ready-to-play survivors, a seven-dice set, a GM screen and a soundtrack card. Open it at seven, reach the last helicopter by midnight.",
  ],
  editions: [
    {
      id: "box",
      name: "Saga box",
      price: 599,
      earlyBird: 499,
      summary: "Everything for one complete night.",
      includes: ["GM manual", "Battle maps", "Tokens", "Survivor sheets", "7-dice set", "GM screen", "Soundtrack card"],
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
    ["Setting", "Copenhagen, tonight"],
    ["Age", "14+"],
    ["Rules", "5th edition compatible (SRD 5.1)"],
    ["Prep needed", "About 15 minutes of reading"],
    ["Box", "Square two-piece, about 23 × 23 cm, under 1 kg"],
    ["Language", "English"],
  ],
};

/**
 * The line-up. Saga I is the one on pre-order; the others are announced so
 * visitors see Sagas is a series. Each has its own lid image slot.
 */
export type LidArt = "city" | "hall" | "roots";
export type SagaEntry = {
  numeral: string;
  title: string;
  theme: string;
  hook: string;
  status: "pre-order" | "next";
  lid: LidArt;
  slot: "lidDayZero" | "lidMjolnir" | "lidNineDaysDead";
  handle?: string;
};

export const SAGAS: SagaEntry[] = [
  {
    numeral: "I",
    title: "Day Zero",
    theme: "Zombie survival",
    hook: "The Red Fever takes Copenhagen in one night. Reach the last helicopter before 06:00.",
    status: "pre-order",
    lid: "city",
    slot: "lidDayZero",
    handle: SAGA_I.handle,
  },
  {
    numeral: "II",
    title: "Stealing Mjölnir",
    theme: "Heist",
    hook: "Thor's hammer hangs over a giant's fireplace. Get into the hall, get it down, get out before the feast ends.",
    status: "next",
    lid: "hall",
    slot: "lidMjolnir",
  },
  {
    numeral: "III",
    title: "Nine Days Dead",
    theme: "Afterlife",
    hook: "You all died. Climb the roots of the world tree back to life, one trial a day for nine days.",
    status: "next",
    lid: "roots",
    slot: "lidNineDaysDead",
  },
];

export const PRODUCTS = [SAGA_I];
