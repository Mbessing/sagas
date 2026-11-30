export type StyleId = "raw" | "tome" | "dragon" | "dungeon" | "grove" | "tavern" | "astral" | "illuminated" | "heroic" | "module" | "runestone" | "gilded" | "chart" | "neon" | "brutal" | "grimdark" | "pulp" | "nordic" | "woodcut" | "herald" | "vanguard" | "vanguardgothic" | "fimbul" | "longship" | "codex" | "jarl";

export type SagaStyle = {
  id: StyleId;
  name: string;
  summary: string;
  fonts: { display: string; body: string; label: string };
  /** Background, primary and accent, for the switcher dots. */
  swatch: [string, string, string];
};

export const DEFAULT_STYLE: StyleId = "vanguardgothic";
export const STYLE_STORAGE_KEY = "sagas-style";

export const STYLES: SagaStyle[] = [
  {
    id: "raw",
    swatch: ["#0e0d0c", "#b3261e", "#e6dfd1"],
    name: "Raw Saga",
    summary: "Old Norse sagas as they really were: cold, bloody and bold. Blackletter, bone white and one blood red.",
    fonts: { display: "Pirata One", body: "IBM Plex Mono", label: "IBM Plex Mono" },
  },
  {
    id: "tome",
    swatch: ["#eee2c4", "#7a200d", "#b58a2c"],
    name: "Tome",
    summary: "The player's handbook. Parchment pages, red-brown small-caps headings and gold rules, like reading a rulebook by candlelight.",
    fonts: { display: "Alegreya SC", body: "Alegreya", label: "Alegreya Sans SC" },
  },
  {
    id: "dragon",
    swatch: ["#120807", "#c4202b", "#d4a537"],
    name: "Red Dragon",
    summary: "The classic red box. Dragon red, burnished gold and black lacquer, with carved Roman capitals.",
    fonts: { display: "Cinzel Decorative", body: "Crimson Pro", label: "Cinzel" },
  },
  {
    id: "dungeon",
    swatch: ["#16191b", "#e07a1f", "#7f9a55"],
    name: "Dungeon",
    summary: "An old-school crawl. Cold stone, torchlight orange and moss, with hand-inked uncial headings.",
    fonts: { display: "Uncial Antiqua", body: "Spectral", label: "Barlow Condensed" },
  },
  {
    id: "grove",
    swatch: ["#0d1a15", "#c3d3c9", "#7fb08c"],
    name: "Elven Grove",
    summary: "Moonlit forest. Deep green and silver with soft upright italics.",
    fonts: { display: "Cormorant Upright", body: "EB Garamond", label: "Marcellus SC" },
  },
  {
    id: "tavern",
    swatch: ["#24160d", "#c8913a", "#e0b04f"],
    name: "Tavern",
    summary: "The inn at the crossroads. Dark oak, brass and a hand-painted sign.",
    fonts: { display: "Grenze Gotisch", body: "Lora", label: "Josefin Sans" },
  },
  {
    id: "astral",
    swatch: ["#090a1c", "#9b8cff", "#ffd27a"],
    name: "Astral Plane",
    summary: "The space between worlds. Midnight violet, starlight and wide spaced capitals.",
    fonts: { display: "Julius Sans One", body: "Gentium Book Plus", label: "Julius Sans One" },
  },
  {
    id: "illuminated",
    swatch: ["#f6f0e1", "#1f3f9a", "#c9a227"],
    name: "Illuminated",
    summary: "A monk's manuscript. Vellum, lapis blue, gold leaf and blackletter.",
    fonts: { display: "UnifrakturCook", body: "EB Garamond", label: "Cormorant SC" },
  },
  {
    id: "heroic",
    swatch: ["#13294b", "#ff6a2b", "#f2b632"],
    name: "Heroic",
    summary: "A painted fantasy poster. Bold slab type, dusk-blue sky and flame orange.",
    fonts: { display: "Alfa Slab One", body: "Source Sans 3", label: "Oswald" },
  },
  {
    id: "module",
    swatch: ["#efe3c8", "#e2641b", "#1f5aa6"],
    name: "Module '82",
    summary: "An old adventure module. Orange cover, typewriter text, halftone dots.",
    fonts: { display: "Fraunces", body: "Courier Prime", label: "Bebas Neue" },
  },
  {
    id: "runestone",
    swatch: ["#262827", "#b3472f", "#c7b98a"],
    name: "Runestone",
    summary: "Carved Norse stone. Granite grey, rust-red paint and chiselled capitals.",
    fonts: { display: "Germania One", body: "Karla", label: "Germania One" },
  },
  {
    id: "gilded",
    swatch: ["#0b0a08", "#c9a24a", "#e3c77a"],
    name: "Gilded",
    summary: "Black-tie luxury. Jet black, warm gold and high-contrast serif capitals, like a collector's edition.",
    fonts: { display: "Playfair Display", body: "Cormorant Garamond", label: "Montserrat" },
  },
  {
    id: "chart",
    swatch: ["#efe4cb", "#1f5f63", "#a5532a"],
    name: "Explorer's Chart",
    summary: "An old sea chart. Cream paper, sepia ink and a deep teal sea, set in rough hand-cut type.",
    fonts: { display: "IM Fell English SC", body: "IM Fell English", label: "IM Fell English SC" },
  },
  {
    id: "neon",
    swatch: ["#0b0618", "#ff2bd6", "#22e1ff"],
    name: "Neon Arcane",
    summary: "Synthwave sorcery. Midnight purple, hot magenta and electric cyan.",
    fonts: { display: "Audiowide", body: "Space Grotesk", label: "Share Tech Mono" },
  },
  {
    id: "brutal",
    swatch: ["#f2f2ee", "#ff3b00", "#0a0a0a"],
    name: "Brutalist",
    summary: "Raw and loud. Off-white paper, pure black, one safety orange and heavy grotesque type.",
    fonts: { display: "Archivo Black", body: "JetBrains Mono", label: "JetBrains Mono" },
  },
  {
    id: "grimdark",
    swatch: ["#0a0a09", "#7a1414", "#6b6a5c"],
    name: "Grimdark",
    summary: "Mud, iron and old blood. Near-black, ash grey and a dried-blood red. No heroes here.",
    fonts: { display: "Texturina", body: "Spectral", label: "Spectral SC" },
  },
  {
    id: "pulp",
    swatch: ["#fff1cc", "#e3262f", "#1e5bd8"],
    name: "Pulp Comic",
    summary: "A 1970s comic cover. Yellowed newsprint, punchy red and blue, and shouty display type.",
    fonts: { display: "Bangers", body: "Comic Neue", label: "Bangers" },
  },
  {
    id: "nordic",
    swatch: ["#f4f1ec", "#2f4a5a", "#b08a5a"],
    name: "Nordic",
    summary: "Scandinavian calm. Birch white, fjord slate and oiled oak, with one clean serif.",
    fonts: { display: "DM Serif Display", body: "Inter", label: "Inter" },
  },
  {
    id: "woodcut",
    swatch: ["#e9dfc9", "#a2341e", "#1a1410"],
    name: "Woodcut",
    summary: "A medieval print. Rag paper, thick black ink and a single red block, with chunky carved letters.",
    fonts: { display: "Rye", body: "Old Standard TT", label: "Old Standard TT" },
  },
  {
    id: "herald",
    swatch: ["#ffffff", "#c8102e", "#111111"],
    name: "Herald",
    summary: "Modern and clean, still a quest. White, black and one crimson, with sharp Roman capitals over a clean sans.",
    fonts: { display: "Marcellus", body: "Manrope", label: "Manrope" },
  },
  {
    id: "vanguard",
    swatch: ["#ffffff", "#c8102e", "#111111"],
    name: "Vanguard",
    summary: "Bold and modern. White, black and crimson with tall condensed headlines, like a game box from today.",
    fonts: { display: "Barlow Condensed", body: "Inter", label: "Barlow Condensed" },
  },
  {
    id: "vanguardgothic",
    swatch: ["#ffffff", "#c8102e", "#111111"],
    name: "Vanguard Gothic",
    summary: "Vanguard with a saga mark. The same white, black and crimson and tall condensed headlines, signed with a classic fantasy wordmark.",
    fonts: { display: "Barlow Condensed", body: "Inter", label: "Barlow Condensed" },
  },
  {
    id: "fimbul",
    swatch: ["#0c1620", "#6cb8d8", "#c9e4f0"],
    name: "Fimbulwinter",
    summary: "The long northern winter. Night-blue ice, frost white and glacier blue, with carved capitals.",
    fonts: { display: "Almendra SC", body: "Spectral", label: "Almendra SC" },
  },
  {
    id: "longship",
    swatch: ["#1b1410", "#b8322a", "#e2cfa6"],
    name: "Longship",
    summary: "Tarred oak and a striped sail. Dark wood, sailcloth cream and raider red.",
    fonts: { display: "New Rocker", body: "Alegreya", label: "Alegreya Sans SC" },
  },
  {
    id: "codex",
    swatch: ["#ece0c4", "#8e2a1a", "#3d5a44"],
    name: "Codex Regius",
    summary: "An Icelandic saga manuscript. Calfskin vellum, brown ink, red rubrics and moss green.",
    fonts: { display: "MedievalSharp", body: "EB Garamond", label: "MedievalSharp" },
  },
  {
    id: "jarl",
    swatch: ["#0f0e0c", "#c99a3e", "#9c3022"],
    name: "Jarl",
    summary: "A chieftain's hall. Black iron, burnished gold and ember red, with angular rune-like letters.",
    fonts: { display: "Metamorphous", body: "Karla", label: "Metamorphous" },
  },
];

export const isStyleId = (v: unknown): v is StyleId =>
  typeof v === "string" && STYLES.some((s) => s.id === v);

/** Runs before React hydrates so the page never flashes the wrong style. */
export const styleBootScript = `(function(){try{var ids=${JSON.stringify(
  STYLES.map((s) => s.id),
)};var q=new URLSearchParams(location.search).get("style");var s=q&&ids.indexOf(q)>-1?q:null;if(s){localStorage.setItem("${STYLE_STORAGE_KEY}",s)}else{s=localStorage.getItem("${STYLE_STORAGE_KEY}")}if(s&&ids.indexOf(s)>-1){document.documentElement.dataset.style=s}}catch(e){}})();`;
