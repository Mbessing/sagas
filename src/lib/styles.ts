export type StyleId = "raw" | "woodcut" | "midnight" | "hearth" | "quiet";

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
    id: "woodcut",
    name: "Woodcut",
    summary: "Nordic folk tale printed by hand. Kraft board, one spot colour per Saga, old press type.",
    fonts: { display: "IM Fell English", body: "Alegreya Sans", label: "Alegreya Sans" },
  },
  {
    id: "midnight",
    name: "Midnight Atlas",
    summary: "The expedition outfitter. Night blue, gold foil, maps and star charts.",
    fonts: { display: "Cormorant Garamond", body: "Manrope", label: "Manrope" },
  },
  {
    id: "hearth",
    name: "Hearthlight",
    summary: "A modern picture book. Soft rounded type and flat bright colours, made for gifts and new players.",
    fonts: { display: "Fraunces", body: "Nunito Sans", label: "Nunito Sans" },
  },
  {
    id: "quiet",
    name: "Nordic Quiet",
    summary: "Scandinavian calm. Linen board, a blind-embossed mark and a shop that reads like a magazine.",
    fonts: { display: "Instrument Serif", body: "Inter Tight", label: "Inter Tight" },
  },
];

export const isStyleId = (v: unknown): v is StyleId =>
  typeof v === "string" && STYLES.some((s) => s.id === v);

/** Runs before React hydrates so the page never flashes the wrong style. */
export const styleBootScript = `(function(){try{var ids=${JSON.stringify(
  STYLES.map((s) => s.id),
)};var q=new URLSearchParams(location.search).get("style");var s=q&&ids.indexOf(q)>-1?q:null;if(s){localStorage.setItem("${STYLE_STORAGE_KEY}",s)}else{s=localStorage.getItem("${STYLE_STORAGE_KEY}")}if(s&&ids.indexOf(s)>-1){document.documentElement.dataset.style=s}}catch(e){}})();`;
