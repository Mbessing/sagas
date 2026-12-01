export type StyleId = "vanguardgothic" | "dragon" | "dragonlight" | "raw" | "vanguardnight" | "boneblood" | "charter" | "hearth" | "fjord";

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
    id: "vanguardgothic",
    swatch: ["#ffffff", "#c8102e", "#111111"],
    name: "Vanguard Day",
    summary: "Bold and modern. White, black and crimson with tall condensed headlines, signed with a classic fantasy wordmark. The default.",
    fonts: { display: "Barlow Condensed", body: "Inter", label: "Barlow Condensed" },
  },
  {
    id: "vanguardnight",
    swatch: ["#0c0c0d", "#d81f3b", "#f1eee8"],
    name: "Vanguard Night",
    summary: "Vanguard Day after dark. Near-black, bone white and a brighter crimson, with the same condensed headlines and saga wordmark.",
    fonts: { display: "Barlow Condensed", body: "Inter", label: "Barlow Condensed" },
  },
  {
    id: "dragon",
    swatch: ["#120807", "#c4202b", "#d4a537"],
    name: "Red Dragon",
    summary: "The classic red box. Dragon red, burnished gold and black lacquer, with carved Roman capitals.",
    fonts: { display: "Cinzel Decorative", body: "Crimson Pro", label: "Cinzel" },
  },
  {
    id: "dragonlight",
    swatch: ["#fbf5ea", "#c4202b", "#b08423"],
    name: "Red Dragon Light",
    summary: "Red Dragon on a light page. The same carved capitals, dragon red and gold, on warm parchment.",
    fonts: { display: "Cinzel Decorative", body: "Crimson Pro", label: "Cinzel" },
  },
  {
    id: "raw",
    swatch: ["#0e0d0c", "#b3261e", "#e6dfd1"],
    name: "Raw Saga",
    summary: "Old Norse sagas as they really were: cold, bloody and bold. Blackletter, bone white and one blood red.",
    fonts: { display: "Pirata One", body: "IBM Plex Mono", label: "IBM Plex Mono" },
  },
  {
    id: "boneblood",
    swatch: ["#0e0d0c", "#b3261e", "#e6dfd1"],
    name: "Bone & Blood",
    summary: "Raw Saga's bone white and blood red in Vanguard's clean condensed type. Blackletter only in the wordmark.",
    fonts: { display: "Barlow Condensed", body: "Inter", label: "IBM Plex Mono" },
  },
  {
    id: "charter",
    swatch: ["#faf6ee", "#a3141f", "#b0832a"],
    name: "Royal Charter",
    summary: "Red Dragon's carved capitals and gold on a light ivory page. Premium and calm, like a collector's edition.",
    fonts: { display: "Cinzel", body: "Crimson Pro", label: "Cinzel" },
  },
  {
    id: "hearth",
    swatch: ["#1b1411", "#e2632a", "#e9b04b"],
    name: "Hearth",
    summary: "Game night by the fire. Dark walnut, ember orange and candle gold, with a soft round serif. Warmer and friendlier.",
    fonts: { display: "Fraunces", body: "Karla", label: "Karla" },
  },
  {
    id: "fjord",
    swatch: ["#f2f0ea", "#1f4d3b", "#b08a3e"],
    name: "Fjord",
    summary: "Modern Scandinavian. Fog white, pine green and brass, with an elegant serif. Quiet, Danish and grown-up.",
    fonts: { display: "DM Serif Display", body: "Manrope", label: "Barlow Condensed" },
  },
];

export const isStyleId = (v: unknown): v is StyleId =>
  typeof v === "string" && STYLES.some((s) => s.id === v);

/** Runs before React hydrates so the page never flashes the wrong style. */
export const styleBootScript = `(function(){try{var ids=${JSON.stringify(
  STYLES.map((s) => s.id),
)};var q=new URLSearchParams(location.search).get("style");var s=q&&ids.indexOf(q)>-1?q:null;if(s){localStorage.setItem("${STYLE_STORAGE_KEY}",s)}else{s=localStorage.getItem("${STYLE_STORAGE_KEY}")}if(s&&ids.indexOf(s)>-1){document.documentElement.dataset.style=s}}catch(e){}})();`;
