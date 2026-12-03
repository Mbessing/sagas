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
};

export type Variant = "playtest" | "print" | "screen";

export const VARIANTS: { id: Variant; label: string; detail: string }[] = [
  { id: "playtest", label: "Playtest PDF", detail: "A4, no bleed, draft label in the footer. For printing at home." },
  { id: "print", label: "Print PDF", detail: "A4 + 3 mm bleed with crop marks. For the factory (convert to CMYK first)." },
];

export const SETTINGS_FILE = "manual.yml";
