/**
 * The curated fonts a theme can pick from, with the files the manual loads for each.
 * Files live in public/manual-assets/fonts/ (latin + latin-ext woff2, from Fontsource).
 */

export type FontRole = "display" | "body" | "ui" | "logo" | "initial";

export const FONT_ROLES: { id: FontRole; label: string; hint: string }[] = [
  { id: "display", label: "Headings", hint: "Titles, headings, labels" },
  { id: "body", label: "Text", hint: "Running text and read-aloud" },
  { id: "ui", label: "Boxes", hint: "Tips, sidebars, tables, stat blocks" },
  { id: "logo", label: "Brand", hint: "The brand name" },
  { id: "initial", label: "Initial", hint: "The big first letter of a chapter" },
];

export type Font = {
  id: string;
  family: string;
  /** CSS fallback stack after the family. */
  fallback: string;
  /** Weights and styles there are files for, as "400", "400i", "700". */
  faces: string[];
  /** Which roles it suits; the builder lists it under these. */
  roles: FontRole[];
  /** Vertical metrics per em (ascent, descent, capital height), measured from the font files. The drop cap is
   * sized from these, so any initial font lines up with any text font at 2 or 3 lines. Needed for "body" and "initial". */
  metrics?: { asc: number; desc: number; cap: number };
};

export const FONTS: Font[] = [
  // Condensed and display faces for headings.
  { id: "barlow-condensed", family: "Barlow Condensed", fallback: '"Arial Narrow", sans-serif', faces: ["500", "600", "700"], roles: ["display", "initial"], metrics: { asc: 1, desc: 0.2, cap: 0.703 } },
  { id: "oswald", family: "Oswald", fallback: '"Arial Narrow", sans-serif', faces: ["400", "500", "600", "700"], roles: ["display"] },
  { id: "cinzel", family: "Cinzel", fallback: "Georgia, serif", faces: ["400", "500", "600", "700"], roles: ["display", "logo"] },
  { id: "fraunces", family: "Fraunces", fallback: "Georgia, serif", faces: ["400", "400i", "500", "600", "600i", "700"], roles: ["display", "body"], metrics: { asc: 0.978, desc: 0.255, cap: 0.703 } },
  // Book faces for running text.
  { id: "crimson-pro", family: "Crimson Pro", fallback: "Georgia, serif", faces: ["400", "400i", "600", "600i", "700"], roles: ["body", "display", "initial"], metrics: { asc: 0.896, desc: 0.215, cap: 0.578 } },
  { id: "eb-garamond", family: "EB Garamond", fallback: "Garamond, Georgia, serif", faces: ["400", "400i", "500", "600", "600i", "700"], roles: ["body", "display"], metrics: { asc: 1.007, desc: 0.298, cap: 0.656 } },
  { id: "source-serif-4", family: "Source Serif 4", fallback: "Georgia, serif", faces: ["400", "400i", "500", "600", "600i", "700"], roles: ["body"], metrics: { asc: 1.036, desc: 0.335, cap: 0.672 } },
  { id: "alegreya", family: "Alegreya", fallback: "Georgia, serif", faces: ["400", "400i", "500", "600", "600i", "700"], roles: ["body", "display"], metrics: { asc: 1.016, desc: 0.345, cap: 0.656 } },
  // Plain sans faces for boxes, tables and stat blocks.
  { id: "inter", family: "Inter", fallback: "system-ui, sans-serif", faces: ["400", "400i", "600", "700"], roles: ["ui", "body"], metrics: { asc: 0.969, desc: 0.241, cap: 0.734 } },
  { id: "source-sans-3", family: "Source Sans 3", fallback: "system-ui, sans-serif", faces: ["400", "400i", "500", "600", "600i", "700"], roles: ["ui", "body"], metrics: { asc: 1.024, desc: 0.4, cap: 0.656 } },
  // Lettering for the brand name.
  { id: "cinzel-decorative", family: "Cinzel Decorative", fallback: "Georgia, serif", faces: ["700"], roles: ["logo", "initial"], metrics: { asc: 0.976, desc: 0.372, cap: 0.734 } },
  { id: "uncial-antiqua", family: "Uncial Antiqua", fallback: "Georgia, serif", faces: ["400"], roles: ["logo", "display", "initial"], metrics: { asc: 0.986, desc: 0.33, cap: 0.703 } },
];
export const fontById = (id: string) => FONTS.find((f) => f.id === id) ?? FONTS[0];

/** CSS font-family value for a font id. */
export const fontStack = (id: string) => {
  const f = fontById(id);
  return `"${f.family}", ${f.fallback}`;
};

/** @font-face rules for the given fonts (each once), with files under `base`. */
export function fontFaces(ids: string[], base: string) {
  const out: string[] = [];
  for (const id of [...new Set(ids)]) {
    const f = fontById(id);
    for (const face of f.faces) {
      const weight = face.replace("i", "");
      const style = face.endsWith("i") ? "italic" : "normal";
      for (const subset of ["latin", "latin-ext"]) {
        const range = subset === "latin-ext" ? " unicode-range: U+0100-02AF, U+1E00-1EFF;" : "";
        out.push(
          `@font-face { font-family: "${f.family}"; font-weight: ${weight}; font-style: ${style}; src: url(${base}/manual-assets/fonts/${f.id}-${subset}-${weight}-${style}.woff2) format("woff2");${range} }`,
        );
      }
    }
  }
  return out.join("\n");
}
