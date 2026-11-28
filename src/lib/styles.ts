export type StyleId = "raw" | "tome" | "dragon" | "dungeon";

export type SagaStyle = {
  id: StyleId;
  name: string;
  summary: string;
  fonts: { display: string; body: string; label: string };
};

export const DEFAULT_STYLE: StyleId = "raw";
export const STYLE_STORAGE_KEY = "sagas-style";

export const STYLES: SagaStyle[] = [
  {
    id: "raw",
    name: "Raw Saga",
    summary: "Old Norse sagas as they really were: cold, bloody and bold. Blackletter, bone white and one blood red.",
    fonts: { display: "Pirata One", body: "IBM Plex Mono", label: "IBM Plex Mono" },
  },
  {
    id: "tome",
    name: "Tome",
    summary: "The player's handbook. Parchment pages, red-brown small-caps headings and gold rules, like reading a rulebook by candlelight.",
    fonts: { display: "Alegreya SC", body: "Alegreya", label: "Alegreya Sans SC" },
  },
  {
    id: "dragon",
    name: "Red Dragon",
    summary: "The classic red box. Dragon red, burnished gold and black lacquer, with carved Roman capitals.",
    fonts: { display: "Cinzel Decorative", body: "Crimson Pro", label: "Cinzel" },
  },
  {
    id: "dungeon",
    name: "Dungeon",
    summary: "An old-school crawl. Cold stone, torchlight orange and moss, with hand-inked uncial headings.",
    fonts: { display: "Uncial Antiqua", body: "Spectral", label: "Barlow Condensed" },
  },
];

export const isStyleId = (v: unknown): v is StyleId =>
  typeof v === "string" && STYLES.some((s) => s.id === v);

/** Runs before React hydrates so the page never flashes the wrong style. */
export const styleBootScript = `(function(){try{var ids=${JSON.stringify(
  STYLES.map((s) => s.id),
)};var q=new URLSearchParams(location.search).get("style");var s=q&&ids.indexOf(q)>-1?q:null;if(s){localStorage.setItem("${STYLE_STORAGE_KEY}",s)}else{s=localStorage.getItem("${STYLE_STORAGE_KEY}")}if(s&&ids.indexOf(s)>-1){document.documentElement.dataset.style=s}}catch(e){}})();`;
