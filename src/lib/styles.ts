export type StyleId = "raw" | "tome" | "dragon" | "dungeon" | "grove" | "tavern" | "astral" | "illuminated" | "heroic" | "module" | "runestone";

export type SagaStyle = {
  id: StyleId;
  name: string;
  summary: string;
  fonts: { display: string; body: string; label: string };
  /** Background, primary and accent, for the switcher dots. */
  swatch: [string, string, string];
};

export const DEFAULT_STYLE: StyleId = "raw";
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
];

export const isStyleId = (v: unknown): v is StyleId =>
  typeof v === "string" && STYLES.some((s) => s.id === v);

/** Runs before React hydrates so the page never flashes the wrong style. */
export const styleBootScript = `(function(){try{var ids=${JSON.stringify(
  STYLES.map((s) => s.id),
)};var q=new URLSearchParams(location.search).get("style");var s=q&&ids.indexOf(q)>-1?q:null;if(s){localStorage.setItem("${STYLE_STORAGE_KEY}",s)}else{s=localStorage.getItem("${STYLE_STORAGE_KEY}")}if(s&&ids.indexOf(s)>-1){document.documentElement.dataset.style=s}}catch(e){}})();`;
