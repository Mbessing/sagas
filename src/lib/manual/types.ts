import type { Theme } from "./themes";

/** A DM manual as it lives in content/manuals/<slug>/: one settings file plus one Markdown file per chapter. */
export type ManualFile = { name: string; source: string };

export type ManualSource = {
  slug: string;
  /** manual.yml, as text, so the editor can edit it like any other file. */
  settings: string;
  /** Chapter files, sorted by name (the number prefix sets the order). */
  chapters: ManualFile[];
  /** The theme named by `theme:` in manual.yml, when it exists. */
  theme?: Theme;
};

export type ManualSettings = {
  title: string;
  subtitle?: string;
  series?: string;
  tagline?: string;
  /** Cover image: the box art, full bleed behind the title (a path on the site like /images/x.jpg, or an https link). */
  cover?: string;
  /** false: the cover image already carries the title, so the title, subtitle and tagline are not set on top. */
  coverText?: boolean;
  /** Back cover: the blurb (blank lines between paragraphs). */
  back?: string;
  /** Back cover art behind the blurb (a path on the site or an https link). */
  backImage?: string;
  /** Back cover: keep a white box free for the barcode (print). */
  barcode?: boolean;
  players?: string;
  level?: string;
  length?: string;
  version?: string;
  /** Shown on the title page and in the playtest footer. */
  date?: string;
  credits?: string;
  /** The theme this manual uses (a file in content/manual-themes/). */
  theme?: string;
  /** "timeline": the scene timeline runs along the foot of every page. */
  footer?: "timeline" | "page-number";
  /** Scene number tabs on the outer page edge (default on). */
  tabs?: boolean;
  /** "tinted" (default) prints a bone tint on every page; "white" leaves pages white, e.g. for cream paper stock. */
  paper?: "tinted" | "white";
  /** Ornament style: Norse interlace bands, rune dividers and knot frames (default), or false for simple rules. */
  ornaments?: boolean;
  /** "Art to come" bands on scene openers that have no art yet (default on). */
  artPlaceholders?: boolean;
  /** Game icons on creatures, items and spells (default on). A block can hide its own with icon: none. */
  icons?: boolean;
  /** Accent colour for headings, rules and ornaments: an ACCENTS id or #rrggbb (default red). */
  accent?: string;
};

/** Accent colour presets (a theme can use any colour; ornaments are drawn in it by src/lib/manual/ornaments.ts). */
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

/** The Credits & licence page every manual has (prints on the back of the title page). SRD attribution is added automatically. */
export const CREDITS_STARTER = "---\ntemplate: credits\n---\n# Credits and licence\n\n**Writing and design:** Your name.\n\nAll text, maps and art © the authors.\n";
