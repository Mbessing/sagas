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
  /** As a three-line drop cap: size (em of the text), line height and top offset (mm), so the letter's top sits
   * level with the first line's capitals and its foot on the third line's baseline. Needed for the "initial" role. */
  initial?: { size: number; lh: number; top: number };
};

export const FONTS: Font[] = [
  // Condensed and display faces for headings.
  { id: "barlow-condensed", family: "Barlow Condensed", fallback: '"Arial Narrow", sans-serif', faces: ["500", "600", "700"], roles: ["display", "initial"], initial: { size: 4.5, lh: 0.74, top: 0.8 } },
  { id: "oswald", family: "Oswald", fallback: '"Arial Narrow", sans-serif', faces: ["400", "500", "600", "700"], roles: ["display"] },
  { id: "cinzel", family: "Cinzel", fallback: "Georgia, serif", faces: ["400", "500", "600", "700"], roles: ["display", "logo"] },
  { id: "fraunces", family: "Fraunces", fallback: "Georgia, serif", faces: ["400", "400i", "500", "600", "600i", "700"], roles: ["display", "body"] },
  // Book faces for running text.
  { id: "crimson-pro", family: "Crimson Pro", fallback: "Georgia, serif", faces: ["400", "400i", "600", "600i", "700"], roles: ["body", "display", "initial"], initial: { size: 5.2, lh: 0.7, top: 0.6 } },
  { id: "eb-garamond", family: "EB Garamond", fallback: "Garamond, Georgia, serif", faces: ["400", "400i", "500", "600", "600i", "700"], roles: ["body", "display"] },
  { id: "source-serif-4", family: "Source Serif 4", fallback: "Georgia, serif", faces: ["400", "400i", "500", "600", "600i", "700"], roles: ["body"] },
  { id: "alegreya", family: "Alegreya", fallback: "Georgia, serif", faces: ["400", "400i", "500", "600", "600i", "700"], roles: ["body", "display"] },
  // Plain sans faces for boxes, tables and stat blocks.
  { id: "inter", family: "Inter", fallback: "system-ui, sans-serif", faces: ["400", "400i", "600", "700"], roles: ["ui", "body"] },
  { id: "source-sans-3", family: "Source Sans 3", fallback: "system-ui, sans-serif", faces: ["400", "400i", "500", "600", "600i", "700"], roles: ["ui", "body"] },
  // Lettering for the brand name.
  { id: "cinzel-decorative", family: "Cinzel Decorative", fallback: "Georgia, serif", faces: ["700"], roles: ["logo", "initial"], initial: { size: 4.6, lh: 0.72, top: 1.7 } },
  { id: "uncial-antiqua", family: "Uncial Antiqua", fallback: "Georgia, serif", faces: ["400"], roles: ["logo", "display", "initial"], initial: { size: 4.6, lh: 0.72, top: 1.6 } },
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
