export const BOX_CONTENTS = [
  { name: "GM manual", detail: "Scene-by-scene guide with read-aloud text, so a first-time GM can run it cold." },
  { name: "Battle maps", detail: "Large fold-out maps for each key location, printed both sides." },
  { name: "Tokens", detail: "Punch-out heroes, monsters and markers. No minis needed." },
  { name: "Hero sheets", detail: "A ready-to-play 5e character for every player, each with a sealed secret." },
  { name: "Dice set", detail: "One shared seven-dice set in the one-shot's colour." },
  { name: "GM screen", detail: "The lid insert stands up as a screen with every rule you need." },
  { name: "Soundtrack card", detail: "Scan the QR code for a playlist that follows the story." },
] as const;

export const NIGHT_STEPS = [
  { title: "Open the box", detail: "15 minutes to set up." },
  { title: "Pick a hero", detail: "Ready-made. No homework." },
  { title: "Play it out", detail: "One night. One whole story." },
] as const;

export const PAINS = [
  { before: "Hours of prep before anyone rolls a die.", after: "Fifteen minutes of reading. The manual tells you what to say, scene by scene." },
  { before: "Three rulebooks and a stack of printouts.", after: "One box. Maps, heroes, tokens, dice and a GM screen, all in it." },
  { before: "Half the table has never played.", after: "Ready-made heroes with one page each. New players are rolling in minutes." },
] as const;

/** Draft copy for Magnus to edit. */
export const FOUNDER = {
  name: "Magnus",
  role: "Founder, Sagas",
  paragraphs: [
    "I co-founded Countdown Escape Rooms in Lyngby, where I spent years building puzzles, props and stories that groups solve together.",
    "Sagas takes that feeling home. One box, one evening, and everything your table needs, designed in Denmark and tested at real tables before it ships.",
  ],
};

export const GIFT_REASONS = [
  { title: "Nothing to prepare", body: "They open it and play the same night. No books to buy, no rules to learn first." },
  { title: "Fits any group", body: "Ready-made heroes mean first-timers and veterans can sit at the same table." },
  { title: "A whole evening, not an object", body: "Four to five hours of story with friends. The kind of gift people talk about afterwards." },
] as const;

export const GIFT_FOR = [
  "The friend who keeps saying “we should play D&D sometime”",
  "The Game Master who always prepares and never gets a night off",
  "Families with teens who'd rather do something together than watch something",
  "Old school friends who need a reason to meet up",
] as const;

export const TRUST = ["5e compatible", "Everything in the box", "Ships from EU, UK and US", "Designed in Denmark"] as const;

export const OUTFITTER = [
  { slot: "dicePack", name: "Party dice pack", price: 249, body: "Five extra dice sets, so nobody has to share." },
  { slot: "mapPack", name: "Map & token pack", price: 249, body: "Extra maps and tokens in the one-shot's art." },
  { slot: "diceTray", name: "Fold-flat dice tray", price: 199, body: "Keeps rolls on the table, packs flat in the box." },
  { slot: "hostRefill", name: "Host refill", price: 129, body: "Fresh hero sheets and handouts to run it again." },
] as const;

/**
 * Quotes for the reviews row.
 * SAMPLE DATA for the showcase (see PROOF.sample in site.ts). Swap for real
 * playtest quotes, with permission, before launch.
 */
export const TESTIMONIALS: { quote: string; name: string; context: string }[] = [
  { quote: "First time GM-ing. Nobody noticed.", name: "Jonas", context: "Day Zero, 4 players" },
  { quote: "We missed the helicopter by one round. Still talking about it.", name: "Sofie", context: "Day Zero, 5 players" },
  { quote: "Opened at seven, done at half eleven. Perfect.", name: "Mads", context: "Day Zero, 3 players" },
];

export const FAQ = [
  { q: "Do I need any D&D books?", a: "No. Everything is in the box. It runs on 5th edition rules." },
  { q: "I've never been a Game Master. Can I run it?", a: "Yes. The manual tells you what to say and roll, scene by scene." },
  { q: "Are all the one-shots Norse myth?", a: "No. Each one-shot is its own world, and each one stands alone." },
  { q: "Can I play it again?", a: "Best once per group. A refill pack lets you run it for new friends." },
  { q: "When does it ship?", a: "Day Zero comes first, via Kickstarter. The delivery month is announced there." },
  { q: "Where do you ship?", a: "From the EU, the UK and the US, so no customs surprises." },
] as const;
