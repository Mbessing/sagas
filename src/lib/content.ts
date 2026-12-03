import { KICKSTARTER, KS, PRE, SHOP, SITE } from "@/lib/site";
export const BOX_CONTENTS = [
  { name: "DM manual", detail: "Scene-by-scene guide with read-aloud text, so a first-time DM runs it with confidence." },
  { name: "Battle maps", detail: "At least three A2 maps of the key locations, plus a world map." },
  { name: "Tokens", detail: "Punch-out characters, monsters and markers. No minis needed." },
  { name: "Character sheets", detail: "A ready-to-play 5e character for every player, each with a sealed secret." },
  { name: "Dice set", detail: "A themed seven-piece set with a cotton dice bag." },
  { name: "DM screen", detail: "A sturdy four-panel screen with every rule you need on your side." },
  { name: "Soundtrack", detail: "An adaptive Pocket Bard scene made for the story. The manual cues every beat." },
] as const;

export const PLAY_STEPS = [
  { title: "Break the seal", detail: "Maps, tokens, characters and sealed secrets. All of it, ready." },
  { title: "Read the brief", detail: "The DM manual walks every scene. About an hour and you own the story." },
  { title: "Run the table", detail: "Hand out characters, start the soundtrack, roll." },
] as const;

/** What joining the list gets you (signup band). */
export const SIGNUP = {
  pre: {
    title: "Be first at the table.",
    perks: [
      "First to know the moment we launch on Kickstarter",
      "A brass raven inspiration coin for everyone who backs in the first 48 hours",
      "Kickstarter prices below the later shop price",
    ],
  },
  shop: {
    title: "Join the table.",
    perks: [
      "First to hear when a new one-shot is out",
      "Stories and tips from other tables",
      "Subscriber-only offers and discounts",
    ],
  },
  /** Kickstarter, first 48 hours. */
  ks: {
    title: "Back the campaign.",
    perks: [
      "A brass raven inspiration coin for everyone who backs in the first 48 hours",
      "Kickstarter prices below the later shop price",
      "Every box includes the PDFs, Foundry module and soundtrack",
      "You are only charged if the campaign funds",
    ],
  },
  /** Kickstarter after 48 hours: the coin is gone, stretch goals lead. */
  ksAfter: {
    title: "Back the campaign.",
    perks: [
      `Stretch goals unlocked: ${KICKSTARTER.stretchUnlocked.join(", ")}`,
      "Kickstarter prices below the later shop price",
      "Every box includes the PDFs, Foundry module and soundtrack",
      "You are only charged if the campaign funds",
    ],
  },
} as const;

/** "In the box" callouts. x/y are % positions of each pin on the spread image. */
export const IN_THE_BOX = [
  { name: "DM manual", detail: "Every scene, secret and twist. About an hour to read.", x: 27, y: 33 },
  { name: "DM screen", detail: "Rules on your side, the burning city on theirs.", x: 84, y: 17 },
  { name: "Battle map", detail: "The streets of Copenhagen on a 1-inch grid.", x: 7, y: 50 },
  { name: "Survivor sheets", detail: "Six ready characters, from the nurse to the bouncer.", x: 22, y: 64 },
  { name: "Tokens", detail: "Thick tokens for survivors and the dead, in a fitted tray.", x: 74, y: 38 },
  { name: "Dice and bag", detail: "A seven-dice set in Day Zero green, with its own bag.", x: 87, y: 86 },
  { name: "The box", detail: "Square, two-piece, made to live on the shelf after.", x: 57, y: 5 },
] as const;

export const PAINS = [
  { before: "Hours of prep before anyone rolls a die.", after: "Fifteen minutes of reading. The manual tells you what to say, scene by scene." },
  { before: "Three rulebooks and a stack of printouts.", after: "One box. Maps, characters, tokens, dice and a DM screen, all in it." },
  { before: "Half the table has never played.", after: "Ready-made characters with one page each. New players are rolling in minutes." },
] as const;

/** Draft copy for Magnus to edit. */
export const FOUNDER = {
  name: "Magnus",
  role: "Founder, Sagas",
  paragraphs: [
    "I co-founded Countdown Escape Rooms in Lyngby, where I spent years building puzzles, props and stories that groups solve together.",
    "Sagas takes that feeling home. One premium box with everything your table needs, designed in Denmark and tested at real tables before it ships.",
  ],
};

export const GIFT_REASONS = [
  { title: "Nothing missing", body: "Maps, characters, tokens and dice are all inside. No books to buy." },
  { title: "Fits any group", body: "Ready-made characters mean first-timers and veterans can sit at the same table." },
  { title: "A whole evening, not an object", body: "Four to five hours of story with friends. The kind of gift people talk about afterwards." },
] as const;

export const GIFT_FOR = [
  "The friend who keeps saying “we should play D&D sometime”",
  "The DM who always prepares and never gets a night off",
  "Families with teens who'd rather do something together than watch something",
  "Old school friends who need a reason to meet up",
] as const;

export const TRUST = ["5e compatible", "Everything in the box", "Ships worldwide", "Designed in Denmark"] as const;

export const OUTFITTER = [
  { slot: "dicePack", name: "Party dice pack", price: 249, body: "Five extra dice sets, so nobody has to share." },
  { slot: "mapPack", name: "Map & token pack", price: 249, body: "Extra maps and tokens in the one-shot's art." },
  { slot: "diceTray", name: "Fold-flat dice tray", price: 199, body: "Keeps rolls on the table, packs flat in the box." },
  { slot: "hostRefill", name: "Host refill", price: 129, body: "Fresh character sheets and handouts to run it again." },
] as const;

/**
 * Quotes for the reviews row.
 * SAMPLE DATA for the showcase (see PROOF.sample in site.ts). Swap for real
 * playtest quotes, with permission, before launch. Attributions stay anonymous: never real names.
 */
/** Placeholder names (not real people) until real playtest quotes arrive. */
export type Testimonial = { quote: string; name: string; role: "dm" | "player"; game: string };
export const TESTIMONIALS: Testimonial[] = [
  { quote: "Took me about 40 minutes to prep. The scene notes did most of the work, I mostly just read ahead and marked a few pages.", name: "Mads", role: "dm", game: "Day Zero" },
  { quote: "Act two combat ran a bit long for us. The helicopter finale made up for it, we were all standing by the end.", name: "Sofie", role: "player", game: "Day Zero" },
  { quote: "Two of us had never played before. With the ready-made sheets they were rolling dice within ten minutes.", name: "Jonas", role: "player", game: "Day Zero" },
  { quote: "I'd like more room for notes on the character sheets. Everything else we needed was already on the table.", name: "Freja", role: "player", game: "Day Zero" },
  { quote: "Just under four hours, snacks included. That's exactly the length a weeknight game can be.", name: "Emil", role: "player", game: "Day Zero" },
  { quote: "The soundtrack did more than I expected. When I switched to combat and the alarm kicked in, the table went quiet.", name: "Anne", role: "dm", game: "Day Zero" },
];

/** "Playtested at real tables": how each Saga is tested before it ships. One line each, no invented numbers. */
export const PLAYTEST_POINTS = [
  { icon: "users", text: "Played by real groups first" },
  { icon: "graduation", text: "Run by first-time DMs" },
  { icon: "clock", text: "Fits one evening" },
  { icon: "pencil", text: "Reworked after every test" },
] as const;

const PRELAUNCH_SHIP = "About 6 months after the campaign ends. We'll post updates the whole way.";
/** PLACEHOLDER: real dispatch times once the shop and fulfilment exist. */
const SHOP_SHIP = "Orders leave our warehouse within 2–3 working days. You get a tracking link by email.";
const PRELAUNCH_RETURN = "Kickstarter pledges follow Kickstarter's rules. Anything that arrives broken or missing, we replace for free.";
const SHOP_RETURN = "Yes. Boxes have 14 days to change your mind. Digital files can't be returned once downloaded. Missing or broken parts we replace for free.";
const PRELAUNCH_WHERE = "We ship worldwide. Shipping is calculated after the campaign, based on your address.";
const SHOP_WHERE = "We ship worldwide. Shipping is calculated at checkout, based on your address.";

export const FAQ = [
  { q: "What is a Saga?", a: "A complete, ready-to-play one-shot adventure for 5E in one box. Built for one evening with 3–6 players and a DM." },
  { q: "What's in the box?", a: "A DM manual, DM screen, battle maps, tokens, character sheets, dice with bag, and an adaptive soundtrack via Pocket Bard. Everything you need for the night." },
  { q: "Do I need the D&D books?", a: "No. You don't need any books. The DM should know the basics of 5E, and if not, the manual includes a quick-start guide. Players need no experience at all. Sagas is 5E-compatible and not affiliated with Wizards of the Coast." },
  { q: "How do the tiers differ?", a: "Same adventure. Digital gives you the files, adaptive soundtrack and a Foundry VTT module, to print or play online. Core is the full box. Collector's upgrades it with a magnetic book box, hardcover manual, cloth map, glass tokens and resin dice." },
  { q: "Can we play online?", a: "Yes. Every edition includes a ready-to-import Foundry VTT module: scenes with walls and lighting, tokens and journals. The maps and tokens also come as plain images for Owlbear Rodeo or any other virtual tabletop." },
  { q: "When is the launch?", a: SITE.launchAnswer, staged: { pre: PRE.launchAnswer, ks: KS.launchAnswer, shop: SHOP.launchAnswer } },
  { q: "Is there an early bird?", a: SITE.earlyBirdAnswer, staged: { pre: PRE.earlyBirdAnswer, ks: KS.earlyBirdAnswer, ksAfter: KS.earlyBirdAnswerAfter, shop: SHOP.earlyBirdAnswer } },
  { q: "When will it ship?", a: SITE.stage === "shop" ? SHOP_SHIP : PRELAUNCH_SHIP, staged: { pre: PRELAUNCH_SHIP, ks: PRELAUNCH_SHIP, shop: SHOP_SHIP } },
  { q: "Where do you ship?", a: SITE.stage === "shop" ? SHOP_WHERE : PRELAUNCH_WHERE, staged: { pre: PRELAUNCH_WHERE, ks: PRELAUNCH_WHERE, shop: SHOP_WHERE } },
  { q: "Can I return it?", a: SITE.stage === "shop" ? SHOP_RETURN : PRELAUNCH_RETURN, staged: { pre: PRELAUNCH_RETURN, ks: PRELAUNCH_RETURN, shop: SHOP_RETURN } },
  { q: "How does the music work?", a: "Each Saga has its own scene in the Pocket Bard app, with music for exploring, combat and victory plus ambience and sound effects. The manual tells you when to switch, so the music follows the story." },
] as const;

/** About page. PLACEHOLDER copy for Magnus to rewrite in his own words. */
export const ABOUT = {
  title: "Made in Denmark.",
  story: [
    "Sagas is made by the people behind Countdown Escape Rooms in Lyngby. For years we have built puzzles, props and stories that groups solve together, and watched what makes a night at the table work.",
    "Sagas takes that home. One box with everything a DM and their players need for one great evening: the story, the maps, the tokens, the characters and the music. No prep marathon, no books to buy.",
  ],
  values: [
    { title: "Everything in the box", body: "Open it, read the briefing and play. Nothing to print, buy or build first." },
    { title: "Tested at real tables", body: "Every Saga is played, rewritten and played again with real DMs and players before it ships." },
    { title: "Built to last", body: "Thick card, cloth and real dice. A box you keep on the shelf, not one you throw away." },
  ],
  contact: "Questions about Sagas, the Kickstarter, playtesting or stocking us in your shop? Write to us. We read everything.",
};
