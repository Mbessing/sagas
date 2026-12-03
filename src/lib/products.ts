/**
 * Product catalogue. Local data for now; when the shop opens this becomes a
 * thin wrapper around the Shopify Storefront API with the same shape.
 */
export type Edition = {
  id: "digital" | "core" | "collectors";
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
    id: "digital",
    name: "Digital",
    price: 199,
    earlyBird: 149,
    summary: "Files, soundtrack and Foundry VTT module. Play tonight.",
    includes: ["DM manual, PDF", `6 ${cast.toLowerCase()} sheets, printable`, "World map and 3+ battle maps, printable", "25+ tokens, printable", "Foundry VTT module, ready to import", "Map and token images for any VTT", "Adaptive soundtrack, via Pocket Bard"],
  },
  {
    id: "core",
    name: "Core",
    price: 549,
    earlyBird: 449,
    summary: "The full box. Everything you need for the night.",
    includes: ["DM manual, softcover", `6 ${cast.toLowerCase()} sheets`, "A2 world map and 3+ battle maps, heavy paper", "25+ punch-out tokens", "4-panel DM screen", "7-piece dice set and cotton dice bag", "Foundry VTT module", "Adaptive soundtrack, via Pocket Bard"],
  },
  {
    id: "collectors",
    name: "Collector's",
    price: 1199,
    earlyBird: 999,
    summary: "Core, upgraded to keep on the shelf.",
    includes: ["Magnetic book-style box", "DM manual, hardcover", "Cloth world map", "25+ glass tokens with brass rim", "Resin 7-piece dice set", "Everything else in Core"],
  },
];

const SPECS = (setting: string): [string, string][] => [
  ["Players", "3–6 plus one DM"],
  ["Play time", "4–5 hours"],
  ["Setting", setting],
  ["Age", "14+"],
  ["Rules", "5th edition compatible (SRD 5.1)"],
  ["DM prep", "About an hour with the manual"],
  ["Box", "Square two-piece, about 23 × 23 cm, under 1 kg"],
  ["Language", "English"],
];

export const SAGA_I: Product = {
  handle: "day-zero",
  number: "001",
  title: "Day Zero",
  theme: "Zombie survival",
  hook: "The Red Fever takes Copenhagen. Reach the last helicopter.",
  tagline: "Copenhagen, 23:47. Every phone in the country buzzes at once: get to Kastellet before 06:00. After that, nobody is coming.",
  description: [
    "A complete survival one-shot for 3–6 players and one DM, on 5th edition rules. No elves and no swords: you play ordinary people (a nurse, an electrician, a courier, a bouncer, a police officer, a chef) on the night the Red Fever reaches the city.",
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
  hook: "Steal Thor's hammer from a giant's hall before the feast ends.",
  tagline: "The giant Thrym has Thor's hammer, and he'll only give it back for a bride. You have one night, one disguise and a hall full of drunk giants.",
  description: [
    "A heist one-shot for 3–6 players and one DM, on 5th edition rules. Plan the job, slip into Jötunheim, and pull it off under the noses of guests three times your height.",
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
  hook: "You all died. Climb out of the underworld in nine days.",
  tagline: "The party wakes in the underworld, among fire and chains. Somewhere above is the way back to the living, and the demons already know you are coming.",
  description: [
    "A one-shot about breaking out of the underworld, for 3–6 players and one DM, on 5th edition rules. Each day is a trial: a riddle, a fight, a bargain, a choice.",
    "Nine days, nine trials, one way up. Bring everyone you can.",
  ],
  status: "next",
  ratings: { combat: 5, exploration: 4, social: 2 },
  lid: "roots",
  slot: "lidNineDaysDead",
  poster: "posterNineDaysDead",
  cast: "Character",
  editions: EDITIONS("Character"),
  specs: SPECS("The underworld"),
};

export const PRODUCTS = [SAGA_I, SAGA_II, SAGA_III];
/** The line-up, in order. */
export const SAGAS = PRODUCTS;
