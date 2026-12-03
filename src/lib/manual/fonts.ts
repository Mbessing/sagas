/**
 * The curated fonts a theme can pick from, with the files the manual loads for each.
 * Files live in public/manual-assets/fonts/ (latin + latin-ext woff2, from Fontsource).
 */

export type FontRole = "display" | "body" | "ui" | "logo";

export const FONT_ROLES: { id: FontRole; label: string; hint: string }[] = [
  { id: "display", label: "Headings", hint: "Titles, headings, labels" },
  { id: "body", label: "Text", hint: "Running text and read-aloud" },
  { id: "ui", label: "Boxes", hint: "Tips, sidebars, tables, stat blocks" },
  { id: "logo", label: "Brand", hint: "The brand name" },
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
};

export const FONTS: Font[] = [
  { id: "barlow-condensed", family: "Barlow Condensed", fallback: '"Arial Narrow", sans-serif', faces: ["500", "600", "700"], roles: ["display"] },
  { id: "crimson-pro", family: "Crimson Pro", fallback: "Georgia, serif", faces: ["400", "400i", "600", "600i", "700"], roles: ["body", "display"] },
  { id: "inter", family: "Inter", fallback: "system-ui, sans-serif", faces: ["400", "400i", "600", "700"], roles: ["ui", "body"] },
  { id: "cinzel-decorative", family: "Cinzel Decorative", fallback: "Georgia, serif", faces: ["700"], roles: ["logo"] },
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
