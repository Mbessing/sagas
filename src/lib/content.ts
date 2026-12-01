export const BOX_CONTENTS = [
  { name: "GM manual", detail: "Scene-by-scene guide with read-aloud text, so a first-time GM runs it with confidence." },
  { name: "Battle maps", detail: "Large fold-out maps for each key location, printed both sides." },
  { name: "Tokens", detail: "Punch-out characters, monsters and markers. No minis needed." },
  { name: "Character sheets", detail: "A ready-to-play 5e character for every player, each with a sealed secret." },
  { name: "Dice set", detail: "One shared seven-dice set in the one-shot's colour." },
  { name: "GM screen", detail: "The lid insert stands up as a screen with every rule you need." },
  { name: "Soundtrack card", detail: "Scan the QR code for a playlist that follows the story." },
] as const;

export const PLAY_STEPS = [
  { title: "Break the seal", detail: "Maps, props, characters and sealed secrets. All of it, ready." },
  { title: "Read the brief", detail: "The GM manual walks every scene. About an hour and you own the story." },
  { title: "Run the table", detail: "Hand out characters, start the soundtrack, roll." },
] as const;

/** What joining the list gets you (signup band). */
export const SIGNUP_PERKS = [
  "48 hours of early access before the Kickstarter opens to everyone",
  "The early-bird price, the lowest Day Zero will ever be",
  "A free printable survivor sheet to try at your table now",
] as const;

/** "In the box" callouts. x/y are % positions of each pin on the spread image. */
export const IN_THE_BOX = [
  { name: "GM manual", detail: "Every scene, secret and twist. About an hour to read.", x: 27, y: 33 },
  { name: "GM screen", detail: "Rules on your side, the burning city on theirs.", x: 84, y: 17 },
  { name: "Battle map", detail: "The streets of Copenhagen on a 1-inch grid.", x: 7, y: 50 },
  { name: "Survivor sheets", detail: "Six ready characters, from the nurse to the bouncer.", x: 22, y: 64 },
  { name: "Tokens", detail: "Thick tokens for survivors and the dead, in a fitted tray.", x: 74, y: 38 },
  { name: "Dice and bag", detail: "A seven-dice set in Day Zero green, with its own bag.", x: 87, y: 86 },
  { name: "The box", detail: "Square, two-piece, made to live on the shelf after.", x: 57, y: 5 },
] as const;

export const PAINS = [
  { before: "Hours of prep before anyone rolls a die.", after: "Fifteen minutes of reading. The manual tells you what to say, scene by scene." },
  { before: "Three rulebooks and a stack of printouts.", after: "One box. Maps, characters, tokens, dice and a GM screen, all in it." },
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
  { title: "Nothing missing", body: "Maps, characters, props and dice are all inside. No books to buy." },
  { title: "Fits any group", body: "Ready-made characters mean first-timers and veterans can sit at the same table." },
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
  { slot: "hostRefill", name: "Host refill", price: 129, body: "Fresh character sheets and handouts to run it again." },
] as const;

/**
 * Quotes for the reviews row.
 * SAMPLE DATA for the showcase (see PROOF.sample in site.ts). Swap for real
 * playtest quotes, with permission, before launch. Attributions stay anonymous: never real names.
 */
export const TESTIMONIALS: { quote: string; who: string; context: string; role: "dm" | "player" }[] = [
  { quote: "Took me about 40 minutes to prep. The scene notes did most of the work, I mostly just read ahead and marked a few pages.", who: "First-time DM", context: "Day Zero · 4 players", role: "dm" },
  { quote: "Act two combat ran a bit long for us. The helicopter finale made up for it, we were all standing by the end.", who: "Player, Copenhagen", context: "Day Zero · 5 players", role: "player" },
  { quote: "Two of us had never played before. With the ready-made sheets they were rolling dice within ten minutes.", who: "Player, Aarhus", context: "Day Zero · 6 players", role: "player" },
  { quote: "I'd like more room for notes on the character sheets. Everything else we needed was already on the table.", who: "Player, Odense", context: "Day Zero · 4 players", role: "player" },
  { quote: "Just under four hours, snacks included. That's exactly the length a weeknight game can be.", who: "Player, Aalborg", context: "Day Zero · 5 players", role: "player" },
  { quote: "The soundtrack did more than I expected. When the alarm track kicked in, the table went quiet.", who: "Veteran DM", context: "Day Zero · 4 players", role: "dm" },
];

/** "Playtested at real tables": how each Saga is tested before it ships. One line each, no invented numbers. */
export const PLAYTEST_POINTS = [
  { icon: "users", text: "Played by real groups first" },
  { icon: "graduation", text: "Run by first-time DMs" },
  { icon: "clock", text: "Fits one evening" },
  { icon: "pencil", text: "Reworked after every test" },
] as const;

export const FAQ = [
  { q: "Do I need any other books?", a: "No. Everything is in the box. It runs on 5th edition rules." },
  { q: "How much prep does the GM need?", a: "About an hour with the manual. Every scene is laid out, so you arrive knowing the story." },
  { q: "What makes it premium?", a: "A heavy two-piece box, thick fold-out maps, real props and art made for each one-shot. Built to keep." },
  { q: "I've never been a Game Master. Can I run it?", a: "Yes. Read-aloud text, clear rules and a screen with everything on it." },
  { q: "Can I play it again?", a: "Best once per group. A refill pack lets you run it for new friends." },
  { q: "When does it ship?", a: "Day Zero comes first, via Kickstarter. The delivery month is announced there." },
  { q: "Where do you ship?", a: "From the EU, the UK and the US, so no customs surprises." },
] as const;
