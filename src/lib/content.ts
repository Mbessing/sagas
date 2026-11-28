export const BOX_CONTENTS = [
  { name: "GM manual", detail: "Scene-by-scene guide with read-aloud text, so a first-time GM can run it cold." },
  { name: "Battle maps", detail: "Large fold-out maps for each key location, printed both sides." },
  { name: "Tokens", detail: "Punch-out heroes, monsters and markers. No minis needed." },
  { name: "Hero sheets", detail: "Five ready-to-play 5e characters, each with a sealed secret." },
  { name: "Dice set", detail: "One shared seven-dice set in the Saga's colour." },
  { name: "GM screen", detail: "The lid insert stands up as a screen with every rule you need." },
  { name: "Soundtrack card", detail: "Scan the QR code for a playlist that follows the story." },
] as const;

export const NIGHT_STEPS = [
  { title: "Open the box", detail: "Stand up the screen and read the first page. Setup takes about 15 minutes." },
  { title: "Pick a hero", detail: "Everyone takes a ready-made character. No rulebooks, no homework." },
  { title: "Play to the end", detail: "Maps unfold as the party travels. Most groups finish in 4 to 5 hours." },
] as const;

export const EDITIONS = [
  { name: "Saga I box", price: "DKK 599", note: "Kickstarter early bird DKK 499", body: "Everything you need for one complete night, for 3–5 players and one GM.", badge: "Kickstarter" },
  { name: "Host Edition", price: "DKK 899", note: "DKK 526 less than buying it all separately", body: "The Saga box plus party dice, the map and token pack, a dice tray and a host refill.", badge: "Best value" },
] as const;

export const OUTFITTER = [
  { name: "Party dice pack", price: "DKK 249", body: "Five extra dice sets, so nobody has to share." },
  { name: "Map & token pack", price: "DKK 249", body: "Extra maps and tokens in the Saga's art." },
  { name: "Fold-flat dice tray", price: "DKK 199", body: "Keeps rolls on the table, packs flat in the box." },
  { name: "Host refill", price: "DKK 129", body: "Fresh hero sheets and handouts to run it again." },
] as const;

export const FAQ = [
  { q: "Do I need any D&D books?", a: "No. Everything is in the box. Sagas is compatible with the 5th edition rules (SRD 5.1), so experienced players can bring their own characters too." },
  { q: "I've never been a Game Master. Can I run it?", a: "Yes. The manual tells you what to read aloud, what to roll and what happens next, one scene at a time." },
  { q: "When does it ship?", a: "Saga I launches on Kickstarter first. Join the list and you'll get one email when it opens." },
  { q: "Where do you ship?", a: "The plan is the EU, UK and US from local warehouses, so there are no surprise import fees." },
] as const;
