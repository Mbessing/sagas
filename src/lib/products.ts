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

export type LidArt = "city" | "hall" | "roots";
export type LidSlot = "lidDayZero" | "lidMjolnir" | "lidNineDaysDead";
export type PosterSlot = "posterDayZero" | "posterMjolnir" | "posterNineDaysDead";

export type Product = {
  handle: string;
  /** Internal catalogue number, not shown on the site. */
  number: string;
  title: string;
  theme: string;
  /** One line for cards. */
  hook: string;
  tagline: string;
  description: string[];
  /** Pre-order: the one-shot you can reserve now. Next: announced, sign up to hear first. */
  status: "pre-order" | "next";
  /** How much of each pillar of play the one-shot has, 1–5. */
  ratings: { combat: number; exploration: number; social: number };
  lid: LidArt;
  slot: LidSlot;
  /** 4:5 poster for the one-shot cards. Until its src is set, the card shows the lid. */
  poster: PosterSlot;
  /** What the players are called in this one-shot (heroes, survivors, thieves...). */
  cast: string;
  editions: Edition[];
  specs: [string, string][];
};

export const CURRENCY = "DKK";
export const formatPrice = (n: number) => `${CURRENCY} ${n.toLocaleString("da-DK")}`;

const EDITIONS = (cast: string): Edition[] => [
  {
    id: "box",
    name: "One-shot box",
    price: 599,
    earlyBird: 499,
    summary: "The full adventure. Nothing missing.",
    includes: ["GM manual", "Battle maps", "Tokens", `${cast} sheets`, "7-dice set", "GM screen", "Soundtrack card"],
  },
  {
    id: "host",
    name: "Host Edition",
    price: 899,
    earlyBird: 799,
    summary: "The box plus everything a host wants.",
    includes: ["Everything in the one-shot box", "Party dice pack (5 sets)", "Map & token pack", "Fold-flat dice tray", "Host refill pack"],
  },
];

const SPECS = (setting: string): [string, string][] => [
  ["Players", "3–6 plus one Game Master"],
  ["Play time", "4–5 hours"],
  ["Setting", setting],
  ["Age", "14+"],
  ["Rules", "5th edition compatible (SRD 5.1)"],
  ["GM prep", "About an hour with the manual"],
  ["Box", "Square two-piece, about 23 × 23 cm, under 1 kg"],
  ["Language", "English"],
];

export const SAGA_I: Product = {
  handle: "day-zero",
  number: "001",
  title: "Day Zero",
  theme: "Zombie survival",
  hook: "The Red Fever takes Copenhagen. Fight your way to the last helicopter out before 06:00.",
  tagline: "Copenhagen, 23:47. Every phone in the country buzzes at once: get to Kastellet before 06:00. After that, nobody is coming.",
  description: [
    "A complete survival one-shot for 3–6 players and one Game Master, on 5th edition rules. No elves and no swords: you play ordinary people (a nurse, an electrician, a courier, a bouncer, a police officer, a chef) on the night the Red Fever reaches the city.",
    "From a stalled metro under Nørreport, across Dronning Louises Bro and through a dark Panum Institute, to the ramparts of Kastellet as the rotors start. Every gunshot makes noise, and noise brings more of them.",
  ],
  status: "pre-order",
  ratings: { combat: 4, exploration: 3, social: 3 },
  lid: "city",
  slot: "lidDayZero",
  poster: "posterDayZero",
  cast: "Survivor",
  editions: EDITIONS("Survivor"),
  specs: SPECS("Copenhagen, tonight"),
};

export const SAGA_II: Product = {
  handle: "stealing-mjolnir",
  number: "002",
  title: "Stealing Mjölnir",
  theme: "Heist",
  hook: "Thor's hammer hangs over a giant's fireplace. Get into the hall, get it down, get out before the feast ends.",
  tagline: "The giant Thrym has Thor's hammer, and he'll only give it back for a bride. You have one night, one disguise and a hall full of drunk giants.",
  description: [
    "A heist one-shot for 3–6 players and one Game Master, on 5th edition rules. Plan the job, slip into Jötunheim, and pull it off under the noses of guests three times your height.",
    "Every crew member has a specialty and a secret. The plan never survives the first course.",
  ],
  status: "next",
  ratings: { combat: 2, exploration: 4, social: 5 },
  lid: "hall",
  slot: "lidMjolnir",
  poster: "posterMjolnir",
  cast: "Thief",
  editions: EDITIONS("Thief"),
  specs: SPECS("Jötunheim, the land of the giants"),
};

export const SAGA_III: Product = {
  handle: "nine-days-dead",
  number: "003",
  title: "Nine Days Dead",
  theme: "Underworld",
  hook: "You all died. Fight your way up out of the underworld before the ninth day, or stay below forever.",
  tagline: "The party wakes in the underworld, among fire and chains. Somewhere above is the way back to the living, and the demons already know you are coming.",
  description: [
    "A one-shot about breaking out of the underworld, for 3–6 players and one Game Master, on 5th edition rules. Each day is a trial: a riddle, a fight, a bargain, a choice.",
    "Nine days, nine trials, one way up. Bring everyone you can.",
  ],
  status: "next",
  ratings: { combat: 5, exploration: 4, social: 2 },
  lid: "roots",
  slot: "lidNineDaysDead",
  poster: "posterNineDaysDead",
  cast: "Hero",
  editions: EDITIONS("Hero"),
  specs: SPECS("The underworld"),
};

export const PRODUCTS = [SAGA_I, SAGA_II, SAGA_III];
/** The line-up, in order. */
export const SAGAS = PRODUCTS;
