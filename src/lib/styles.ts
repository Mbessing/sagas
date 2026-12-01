export type StyleId = "vanguardgothic" | "vanguardnight" | "dragon" | "dragonlight";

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
    id: "dragonlight",
    swatch: ["#fbf5ea", "#c4202b", "#b08423"],
    name: "Red Dragon Day",
    summary: "The classic red box on a light page. Carved capitals, dragon red and gold on warm parchment.",
    fonts: { display: "Cinzel Decorative", body: "Crimson Pro", label: "Cinzel" },
  },
  {
    id: "dragon",
    swatch: ["#120807", "#c4202b", "#d4a537"],
    name: "Red Dragon Night",
    summary: "The classic red box. Dragon red, burnished gold and black lacquer, with carved Roman capitals.",
    fonts: { display: "Cinzel Decorative", body: "Crimson Pro", label: "Cinzel" },
  },
];

export const isStyleId = (v: unknown): v is StyleId =>
  typeof v === "string" && STYLES.some((s) => s.id === v);

/** Runs before React hydrates so the page never flashes the wrong style. */
export const styleBootScript = `(function(){try{var ids=${JSON.stringify(
  STYLES.map((s) => s.id),
)};var q=new URLSearchParams(location.search).get("style");var s=q&&ids.indexOf(q)>-1?q:null;if(s){localStorage.setItem("${STYLE_STORAGE_KEY}",s)}else{s=localStorage.getItem("${STYLE_STORAGE_KEY}")}if(s&&ids.indexOf(s)>-1){document.documentElement.dataset.style=s}}catch(e){}})();`;
