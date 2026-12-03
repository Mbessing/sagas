/** A DM manual as it lives in content/manuals/<slug>/: one settings file plus one Markdown file per chapter. */
export type ManualFile = { name: string; source: string };

export type ManualSource = {
  slug: string;
  /** manual.yml, as text, so the editor can edit it like any other file. */
  settings: string;
  /** Chapter files, sorted by name (the number prefix sets the order). */
  chapters: ManualFile[];
};

export type ManualSettings = {
  title: string;
  subtitle?: string;
  series?: string;
  tagline?: string;
  players?: string;
  level?: string;
  length?: string;
  version?: string;
  /** Shown on the title page and in the playtest footer. */
  date?: string;
  credits?: string;
  /** "timeline": the scene timeline runs along the foot of every page. */
  footer?: "timeline" | "page-number";
  /** Scene number tabs on the outer page edge (default on). */
  tabs?: boolean;
  /** "tinted" (default) prints a bone tint on every page; "white" leaves pages white, e.g. for cream paper stock. */
  paper?: "tinted" | "white";
  /** Ornament style: Norse interlace bands, rune dividers and knot frames (default), or false for simple rules. */
  ornaments?: boolean;
  /** Body text: "serif" (Crimson Pro, default) or "sans" (Inter). */
  font?: "serif" | "sans";
  /** Body text size: "small" 9.6 pt, "normal" 10.4 pt (default), "large" 11.2 pt. */
  size?: "small" | "normal" | "large";
  /** Big red first letter at the start of each chapter (default on). */
  dropCaps?: boolean;
  /** "Art to come" bands on scene openers that have no art yet (default on). */
  artPlaceholders?: boolean;
  /** Hand-inked borders and rules, drawn with Rough.js (default off). */
  sketch?: boolean;
  /** Accent colour for headings, rules and ornaments: one of ACCENTS (default red). */
  accent?: string;
};

/** Accent colours a manual can pick. Recoloured ornaments for each live in manual-assets/ornaments/<id>/
 * (scripts/manual-ornaments.py makes them; keep the two lists in step). */
export const ACCENTS: { id: string; label: string; hex: string }[] = [
  { id: "red", label: "Red", hex: "#c8102e" },
  { id: "rust", label: "Rust", hex: "#a8401a" },
  { id: "gold", label: "Gold", hex: "#9a6f0e" },
  { id: "moss", label: "Moss", hex: "#4a6b23" },
  { id: "teal", label: "Teal", hex: "#0d6a6a" },
  { id: "blue", label: "Blue", hex: "#24508f" },
  { id: "violet", label: "Violet", hex: "#6a2f80" },
];

export type Variant = "playtest" | "print" | "screen";

export const VARIANTS: { id: Variant; label: string; short: string; detail: string }[] = [
  { id: "playtest", label: "Playtest PDF", short: "A4 for printing at home", detail: "A4, no bleed, draft label at the top. For printing at home." },
  { id: "print", label: "Print PDF", short: "With bleed and crop marks", detail: "A4 + 3 mm bleed with crop marks. For the factory (convert to CMYK first)." },
];

export const SETTINGS_FILE = "manual.yml";
