import { dump, load } from "js-yaml";
import { ACCENTS, type ManualSettings } from "./types";
import { ORNAMENT_SETS, SLOTS, type OrnamentSlot } from "./ornaments";
import { FONTS, type FontRole } from "./fonts";

/**
 * A theme is the whole look of a manual: colours, type, paper, ornaments, page furniture and boxes.
 * Any manual can use one with `theme: <id>` in its manual.yml. Themes live in content/manual-themes/<id>.yml
 * and are made on the Themes page (/manual/themes). Nothing in the stylesheet belongs to one theme:
 * every colour, font, drawing and brand mark comes from here.
 */
export type ThemeColors = {
  /** Headings, rules, ornaments, tabs. */
  accent: string;
  /** Body text and lines. */
  ink: string;
  /** The page. */
  paper: string;
  /** Filled boxes (read-aloud, sidebars, locations, table stripes). */
  box: string;
  /** Lighter cards (NPCs, stat blocks, items, handouts). */
  card: string;
  /** Dark strips and the cover: NPC heads, table heads, soundtrack cues, scaling. */
  dark: string;
  /** Text on dark. */
  onDark: string;
  /** Softer text on dark (cover tagline, NPC role). */
  onDarkSoft: string;
  /** Quiet text on dark (cover badge). */
  onDarkMuted: string;
  /** Hairlines on dark. */
  darkLine: string;
  /** Text on the accent (tabs, the at-a-glance title). */
  onAccent: string;
  /** Secondary text: running heads, captions, labels. */
  muted: string;
  /** Box outlines and placeholder frames. */
  line: string;
  /** Table row lines. */
  lineSoft: string;
};

export type ThemeFonts = Record<FontRole, string>;

export type Theme = {
  id: string;
  name: string;
  colors: ThemeColors;
  fonts: ThemeFonts;
  paper: {
    /** Faint paper mottle on every page. */
    texture: boolean;
    /** Fine grain on box fills. */
    grain: boolean;
  };
  ornaments: {
    /** An ORNAMENT_SETS id. */
    set: string;
    /** Slots switched to the plain rule even though the set has a drawing for them. */
    off: OrnamentSlot[];
  };
  page: {
    /** Brand name on the cover, in the running head and in the colophon. Empty hides it. */
    brand: string;
    /** "raven" (built in), "none", or an image (data: URL or https URL). */
    logo: string;
    /** Small line under the brand in the colophon. */
    colophon: string;
    /** Badge at the foot of the cover. */
    badge: string;
    /** Left running head: brand and title, title alone, or nothing. */
    runningHead: "brand-title" | "title" | "none";
    footer: "timeline" | "page-number";
    tabs: boolean;
    dropcap: boolean;
    artPlaceholders: boolean;
  };
  boxes: {
    /** Filled boxes on the paper, or outlines only. */
    style: "filled" | "outlined";
    corners: "square" | "rounded";
    /** Colour of header strips (NPC heads, table heads, stat-block bars, cues). */
    headers: "dark" | "accent";
  };
};

/** Paper presets: the colours that go with a page tone, so a theme starts from a set that fits together. */
export const PAPERS: { id: string; label: string; colors: Pick<ThemeColors, "paper" | "box" | "card">; texture: boolean }[] = [
  { id: "bone", label: "Bone", colors: { paper: "#f6f1e7", box: "#ebe4d6", card: "#fbf8f1" }, texture: true },
  { id: "white", label: "White", colors: { paper: "#ffffff", box: "#f1ece3", card: "#faf8f4" }, texture: false },
];

export const DEFAULT_COLORS: ThemeColors = {
  accent: "#c8102e",
  ink: "#000000",
  ...PAPERS[0].colors,
  dark: "#000000",
  onDark: "#ffffff",
  onDarkSoft: "#e9e4dc",
  onDarkMuted: "#bdb7ad",
  darkLine: "#444444",
  onAccent: "#ffffff",
  muted: "#5c5c5c",
  line: "#b9ad98",
  lineSoft: "#d9d0bf",
};

export const DEFAULT_THEME: Omit<Theme, "id" | "name"> = {
  colors: DEFAULT_COLORS,
  fonts: { display: "barlow-condensed", body: "crimson-pro", ui: "inter", logo: "cinzel-decorative" },
  paper: { texture: true, grain: true },
  ornaments: { set: "norse", off: [] },
  page: {
    brand: "Sagas",
    logo: "raven",
    colophon: "Designed in Denmark",
    badge: "5E-compatible",
    runningHead: "brand-title",
    footer: "page-number",
    tabs: true,
    dropcap: true,
    artPlaceholders: true,
  },
  boxes: { style: "filled", corners: "square", headers: "dark" },
};

const HEX = /^#[0-9a-f]{6}$/i;
export const SAFE_THEME_ID = /^[a-z0-9][a-z0-9-]{0,60}$/;

/** The accent as #rrggbb, from a preset id ("teal") or a colour. */
export function accentHex(accent: string | undefined): string {
  if (!accent) return DEFAULT_COLORS.accent;
  const preset = ACCENTS.find((a) => a.id === accent);
  if (preset) return preset.hex;
  return HEX.test(accent) ? accent.toLowerCase() : DEFAULT_COLORS.accent;
}

type Obj = Record<string, unknown>;
const obj = (v: unknown): Obj => (v && typeof v === "object" && !Array.isArray(v) ? (v as Obj) : {});
const str = (v: unknown, d: string) => (typeof v === "string" ? v : d);
const bool = (v: unknown, d: boolean) => (typeof v === "boolean" ? v : d);
const pick = <T extends string>(v: unknown, opts: readonly T[], d: T): T => (opts.includes(v as T) ? (v as T) : d);
const hex = (v: unknown, d: string) => (typeof v === "string" && HEX.test(v) ? v.toLowerCase() : d);

/** Old themes (one flat list: accent, ornaments, paper, footer, tabs, artPlaceholders) in the new shape. */
function fromV1(data: Obj): Obj {
  const white = data.paper === "white";
  const paper = PAPERS[white ? 1 : 0];
  return {
    colors: { accent: accentHex(typeof data.accent === "string" ? data.accent : undefined), ...paper.colors },
    paper: { texture: paper.texture },
    ornaments: { set: data.ornaments === "simple" || data.ornaments === false ? "plain" : "norse" },
    page: { footer: data.footer, tabs: data.tabs, artPlaceholders: data.artPlaceholders },
  };
}

/** A theme from its YAML, filling in anything missing from the default. Reads old (flat) theme files too. */
export function parseTheme(id: string, text: string): Theme {
  let data: Obj = {};
  try {
    data = obj(load(text));
  } catch {}
  return normalizeTheme({ ...(typeof data.colors === "object" ? data : { ...data, ...fromV1(data) }), id });
}

/** Any partial theme object made whole and safe. */
export function normalizeTheme(data: Obj): Theme {
  const d = DEFAULT_THEME;
  const c = obj(data.colors);
  const colors = Object.fromEntries(Object.entries(d.colors).map(([k, v]) => [k, hex(c[k], v)])) as ThemeColors;
  const fo = obj(data.fonts);
  const fonts = Object.fromEntries(
    (Object.keys(d.fonts) as FontRole[]).map((r) => [r, FONTS.some((f) => f.id === fo[r]) ? String(fo[r]) : d.fonts[r]]),
  ) as ThemeFonts;
  const pa = obj(data.paper);
  const o = obj(data.ornaments);
  const pg = obj(data.page);
  const b = obj(data.boxes);
  return {
    id: str(data.id, ""),
    name: typeof data.name === "string" && data.name.trim() ? data.name : str(data.id, "Theme"),
    colors,
    fonts,
    paper: { texture: bool(pa.texture, d.paper.texture), grain: bool(pa.grain, d.paper.grain) },
    ornaments: {
      set: ORNAMENT_SETS.some((s) => s.id === o.set) ? String(o.set) : d.ornaments.set,
      off: Array.isArray(o.off) ? (o.off.filter((s) => SLOTS.some((x) => x.id === s)) as OrnamentSlot[]) : [],
    },
    page: {
      brand: str(pg.brand, d.page.brand),
      logo: str(pg.logo, d.page.logo),
      colophon: str(pg.colophon, d.page.colophon),
      badge: str(pg.badge, d.page.badge),
      runningHead: pick(pg.runningHead, ["brand-title", "title", "none"] as const, d.page.runningHead),
      footer: pick(pg.footer, ["timeline", "page-number"] as const, d.page.footer),
      tabs: bool(pg.tabs, d.page.tabs),
      dropcap: bool(pg.dropcap, d.page.dropcap),
      artPlaceholders: bool(pg.artPlaceholders, d.page.artPlaceholders),
    },
    boxes: {
      style: pick(b.style, ["filled", "outlined"] as const, d.boxes.style),
      corners: pick(b.corners, ["square", "rounded"] as const, d.boxes.corners),
      headers: pick(b.headers, ["dark", "accent"] as const, d.boxes.headers),
    },
  };
}

export function themeYaml(t: Theme): string {
  const { id: _id, ...rest } = t; // eslint-disable-line @typescript-eslint/no-unused-vars
  return `# A Sagas manual theme. Edit it on the Themes page (/manual/themes).\n${dump(rest, { lineWidth: -1, flowLevel: 2 })}`;
}

/** The theme a manual gets: its theme file, then the look settings written in manual.yml itself on top. */
export function resolveTheme(theme: Theme | undefined, s: ManualSettings): Theme {
  const t = theme ?? { ...DEFAULT_THEME, id: "", name: "" };
  const white = s.paper === "white" ? PAPERS[1] : s.paper === "tinted" ? PAPERS[0] : null;
  return {
    ...t,
    colors: { ...t.colors, ...(s.accent ? { accent: accentHex(s.accent) } : {}), ...(white ? white.colors : {}) },
    paper: white ? { ...t.paper, texture: white.texture } : t.paper,
    ornaments: s.ornaments === undefined ? t.ornaments : { set: s.ornaments ? "norse" : "plain", off: [] },
    page: {
      ...t.page,
      footer: s.footer ?? t.page.footer,
      tabs: s.tabs ?? t.page.tabs,
      artPlaceholders: s.artPlaceholders ?? t.page.artPlaceholders,
    },
  };
}

/** manual.yml keys that override the theme: picking a theme removes them so the theme shows. */
export const LOOK_KEYS = ["accent", "ornaments", "paper", "footer", "tabs", "artPlaceholders"] as const;

export const slugifyTheme = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60) || "theme";

/** One line that tells themes apart in a list: ornaments and paper. */
export function themeSummary(t: Theme) {
  const set = ORNAMENT_SETS.find((s) => s.id === t.ornaments.set)?.name ?? "Plain";
  const paper = PAPERS.find((p) => p.colors.paper === t.colors.paper)?.label.toLowerCase() ?? "custom";
  return `${set === "Plain rules" ? "Plain rules" : `${set} ornaments`} · ${paper} paper`;
}
