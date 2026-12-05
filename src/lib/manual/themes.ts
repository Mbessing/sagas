import { dump, load } from "js-yaml";
import { ACCENTS, type ManualSettings } from "./types";
import { HANDS, LINE_ENDS, LINE_LOOKS, lookOf, LINE_PATTERNS, MARKS, ORNAMENT_SETS, type Hand, type LineEnds, type LinePattern, type OrnamentSlot } from "./ornaments";
import { FONTS, type FontRole } from "./fonts";

/**
 * A theme is the whole look of a manual, in six groups that match the Themes page: colour and paper,
 * type, ornaments, brand, page furniture and boxes. Any manual can use one with `theme: <id>` in its
 * manual.yml. Themes live in content/manual-themes/<id>.yml and are made on the Themes page
 * (/manual/themes). The look is the same on every page, cover included; a theme never changes the
 * structure of a manual. Nothing in the stylesheet belongs to one theme: every colour, font, drawing
 * and brand mark comes from here.
 */
export type ThemeColors = {
  /** Headings, rules, ornaments, tabs. */
  accent: string;
  /** The page. Boxes, cards and lines are worked out from it. */
  paper: string;
  /** Body text. Quiet text is worked out from it. */
  ink: string;
  /** Dark strips and the cover. Text on dark is worked out from it. */
  dark: string;
  /** What the pages are made of: paper, or another surface. */
  material: Material;
  /** The type of paper (paper only). */
  texture: Texture;
  /** The type of the other materials (see KINDS); the first one when unset. */
  kind: string;
  /** Fine grain on box fills. */
  grain: boolean;
};

export type ArtEdge = "torn" | "deckle" | "brush" | "straight";
export const ART_EDGES: ArtEdge[] = ["torn", "deckle", "brush", "straight"];

/** The three lines a theme defines, from bold to quiet. Each component picks one of them, or none. */
export type LineRole = "major" | "minor" | "hairline";
export const LINE_ROLES: LineRole[] = ["major", "minor", "hairline"];
export type Use = LineRole | "none";
export const USES: Use[] = ["major", "minor", "hairline", "none"];
export type RoleLine = {
  /** A LINE_LOOKS id (pattern and hand). */
  look: string;
  weight: "thin" | "regular" | "bold";
  colour: "accent" | "head" | "ink" | "faded";
};
/** The boxes with their own look on top of "All boxes". */
export type BoxId = "readAloud" | "tip" | "sidebar" | "ruleBox" | "secrets" | "rewards" | "cue" | "scale" | "handout";
export const BOX_IDS: BoxId[] = ["readAloud", "tip", "sidebar", "ruleBox", "secrets", "rewards", "cue", "scale", "handout"];
/** Boxes drawn with rules above and below (they follow All boxes → Lines); the others have no line unless set. */
export const RULED_BOXES: BoxId[] = ["tip", "sidebar", "ruleBox", "secrets", "rewards"];
/** The cards that can have a line above them. */
export type CardId = "npc" | "location" | "item" | "spell" | "map";
export const CARD_IDS: CardId[] = ["npc", "location", "item", "spell", "map"];
export type Rows = "same" | "stripes" | "banded" | Use;
/** The three kinds of box a theme defines (Foundations → Surfaces). Each box and card picks one of them, or none. */
export type SurfaceId = "panel" | "frame" | "quiet";
export const SURFACE_IDS: SurfaceId[] = ["panel", "frame", "quiet"];
export type SurfaceUse = SurfaceId | "none";
export const SURFACE_USES: SurfaceUse[] = ["panel", "frame", "quiet", "none"];
export type Surface = { fill: "none" | "faint" | "light" | "strong"; border: "none" | "thin" | "regular" | "dashed"; corners: "square" | "rounded"; grain: boolean };
/** Everything that sits on a surface: the boxes, the cards and the stat block. */
export type SurfaceTarget = BoxId | CardId | "statblock";
export const SURFACE_TARGETS: SurfaceTarget[] = [...BOX_IDS, ...CARD_IDS, "statblock"];
/** A box's own fill colour: the theme's box colour, or a soft tint of its own (like the DMG's green sidebars). */
export type Tint = "theme" | "sage" | "sky" | "rose" | "sand";
export const TINTS: Tint[] = ["theme", "sage", "sky", "rose", "sand"];
export const TINT_HEX: Record<Exclude<Tint, "theme">, string> = { sage: "#d6e3cf", sky: "#d3e0e8", rose: "#ecd8d1", sand: "#ebdfc4" };
export type BoxOwn = { fill: "same" | "filled" | "outlined"; line: "same" | BoxRules };
/** Where each component uses a line, and the looks a box or card has of its own. */
export type ThemeParts = {
  chapterTitle: Use;
  sectionTitle: Use;
  smallHeading: Use;
  divider: "hook" | Use;
  tableRows: "stripes" | "banded" | Use;
  /** Quick stats and the scene list: like tables ("same"), or their own rows. */
  quickRows: Rows;
  listRows: Rows;
  /** A line under each image's caption. */
  image: Use;
  sceneTitle: Use;
  sceneFacts: "rules" | Use;
  /** Bars between the parts of a stat block: a tapered rulebook bar, one of the lines, or none. */
  statBars: Use | "tapered";
  statFill: "filled" | "none";
  cover: Use;
  lastPage: Use;
  box: Record<BoxId, BoxOwn>;
  card: Record<CardId, Use>;
  /** The surface each box, card and the stat block sits on. */
  surface: Record<SurfaceTarget, SurfaceUse>;
  /** Which blocks show their icon. */
  tint: Record<BoxId, Tint>;
  icon: Record<IconTarget, boolean>;
  /** Where the icon sits: before the name, or at the right edge of the block. */
  iconPlace: Record<IconTarget, IconPlace>;
  /** The icon's colour. */
  iconColour: Record<IconTarget, IconColour>;
};
export type IconPlace = "before" | "right";
export type IconColour = "accent" | "head" | "ink" | "faded";
export const ICON_COLOURS: IconColour[] = ["accent", "head", "ink", "faded"];
/** Game icons (stat block, item, spell) can move; the small box symbols always sit before the text. */
export const PLACEABLE_ICONS: IconTarget[] = ["statblock", "item", "spell"];

/** Blocks that carry an icon: a game icon (stat block, item, spell) or a small symbol by the label. */
export type IconTarget = "statblock" | "item" | "spell" | "quickstats" | "scale" | "tip" | "cue" | "ruleBox" | "secrets" | "rewards" | "handout";
export const ICON_TARGETS: IconTarget[] = ["statblock", "item", "spell", "quickstats", "scale", "tip", "cue", "ruleBox", "secrets", "rewards", "handout"];

export type BoxRules = "arrows" | "folded" | Use;
export const BOX_RULES: BoxRules[] = ["arrows", "folded", "major", "minor", "hairline", "none"];
/** The line a Markdown --- divider prints as. */
export type Divider = "hook" | "line" | "plain" | "space";
export const DIVIDERS: Divider[] = ["hook", "line", "plain", "space"];

export type ThemeFonts = Record<FontRole, string>;

/** Ornament switches: each one covers a few places in the book. */
export type OrnamentGroup = "cover" | "headings" | "boxes" | "lastPage";

export const ORNAMENT_GROUPS: { id: OrnamentGroup; label: string; hint: string; slots: OrnamentSlot[] }[] = [
  { id: "headings", label: "Chapter titles", hint: "Under each chapter title and Contents", slots: ["chapterRule"] },
  { id: "cover", label: "Cover", hint: "After the series name and above the facts", slots: ["coverSeries", "coverRule"] },
  { id: "lastPage", label: "Last page", hint: "Above your name at the end", slots: ["colophon"] },
];

export type TextSize = "small" | "regular" | "large";
export type HeadingScale = "compact" | "regular" | "large";
export const TEXT_SCALE: Record<TextSize, number> = { small: 0.94, regular: 1, large: 1.07 };
export const HEADING_SCALE: Record<HeadingScale, number> = { compact: 0.88, regular: 1, large: 1.14 };

export type Theme = {
  id: string;
  name: string;
  colors: ThemeColors;
  fonts: ThemeFonts;
  /** The three lines (Foundations → Lines). */
  lines: Record<LineRole, RoleLine>;
  /** Each component's line and own look (Components). */
  parts: ThemeParts;
  /** The three surfaces (Foundations → Surfaces). */
  surfaces: Record<SurfaceId, Surface>;
  /** Text size and heading scale (Foundations → Type). */
  sizes: { text: TextSize; headings: HeadingScale };
  ornaments: {
    /** The ORNAMENT_SETS id it started from (a label; line, ends and mark below are what count). */
    set: string;
    /** The printer's rule every line uses ("none": plain rules everywhere). */
    line: LinePattern;
    /** Caps at the ends of lines and on frame corners. */
    ends: LineEnds;
    /** A MARKS id in the middle of dividers and at the start of chapter rules, or "none". */
    mark: string;
    /** How steady the hand that draws the lines is ("clean": perfect vector lines). */
    hand: Hand;
    /** Small nicks in the ink, like an old letterpress page. */
    worn: boolean;
    /** Groups switched to the plain rule. */
    off: OrnamentGroup[];
    /** The line under scene titles too (off: scene titles only have the facts row's thin rule). */
    sceneLine: boolean;
    /** The divider between entries (a --- line): a pen line with a hook, the theme's line, a thin rule, or space only. */
    divider: Divider;
  };
  brand: {
    /** On the cover, in the running head and on the last page. Empty hides it. */
    name: string;
    /** "raven" (built in), "none", or an image (data: URL or https URL). */
    logo: string;
    /** Small line under the brand on the last page. */
    colophon: string;
    /** Badge at the foot of the cover. */
    badge: string;
  };
  page: {
    /** Left running head: brand and title, title alone, or nothing. */
    footer: "timeline" | "page-number";
    tabs: boolean;
    dropcap: boolean;
    /** How many lines of text the drop cap spans. */
    dropcapLines: 2 | 3;
    artPlaceholders: boolean;
    /** The edge where scene art meets the text. Every scene gets its own shape of it. */
    artEdge: ArtEdge;
    /** Cover: the title block at the foot of the cover art, or at its head. */
    coverTitle: "bottom" | "top";
    /** Cover: how dark the shade over the art behind the title is. */
    coverShade: "none" | "soft" | "strong";
    /** Cover: the players, level and length row. */
    coverFacts: boolean;
    /** Cover: logo and name at the top. */
    coverBrand: boolean;
    /** Contents: what joins each chapter to its page number. */
    leaders: "dots" | "line" | "none";
    /** Last page: the logo, name and last-page line at the end of the book. */
    signOff: boolean;
  };
  boxes: {
    /** Filled boxes on the paper, or outlines only. */
    style: "filled" | "outlined";
    corners: "square" | "rounded";
    /** Colour of header strips (NPC heads, table heads, stat-block bars, cues). */
    headers: "dark" | "accent";
    /** The rules above and below tips, sidebars, secrets and rewards: arrow ends, a plain rule, the theme's line, or none. */
    rules: BoxRules;
    /** The scene diagram ([scene flow]): the scene cards, and how the arrows run between them. */
    diagram: "filled" | "ruled" | "outlined" | "edge";
    arrows: "curved" | "square";
    /** How a read-aloud box is marked: a "Read aloud" label, a small icon, an accent edge with the label, or plain. */
    readAloud: "label" | "icon" | "edge" | "plain";
    /** How a soundtrack cue prints: a grey italic aside, the track on its own line, or a run-in line. */
    cue: "aside" | "line" | "runin";
  };
};

export type ThemeGroup = Exclude<keyof Theme, "id" | "name">;

/** Every colour the stylesheet uses, worked out from the four a theme sets. */
export type Palette = {
  accent: string;
  onAccent: string;
  ink: string;
  muted: string;
  paper: string;
  box: string;
  card: string;
  line: string;
  lineSoft: string;
  dark: string;
  onDark: string;
  onDarkSoft: string;
  onDarkMuted: string;
  darkLine: string;
};

/** Paper presets. Each has hand-tuned box, card and line colours; any other paper gets worked-out ones. */
/** Textures over the page colour, multiplied in, so any paper colour shows through. */
export type Texture = "none" | "aged" | "mottled" | "speckled" | "linen";
export const TEXTURES: { id: Texture; label: string; hint: string }[] = [
  { id: "none", label: "Smooth", hint: "Clean, flat paper" },
  { id: "aged", label: "Aged", hint: "Stains, foxing and worn edges, like an old book" },
  { id: "mottled", label: "Mottled", hint: "Soft cloudy patches, like hand-made paper" },
  { id: "speckled", label: "Speckled", hint: "Small flecks in the sheet, like recycled paper" },
  { id: "linen", label: "Linen", hint: "Fine crossing threads, like linen-finish paper" },
];
/** What the pages look printed on. Each has its own surface, multiplied over the page colour. */
export type Material = "paper" | "parchment" | "stone" | "wood" | "canvas" | "grid";
export const MATERIALS: { id: Material; label: string; hint: string; colour: string }[] = [
  { id: "paper", label: "Paper", hint: "Book paper, with a finish of your choice", colour: "#f6f1e7" },
  { id: "parchment", label: "Parchment", hint: "Old hide with darkened edges, for ancient and magical stories", colour: "#efe2c4" },
  { id: "stone", label: "Stone", hint: "Weathered rock, for ruins, dungeons and the underworld", colour: "#e4e2dd" },
  { id: "wood", label: "Wood", hint: "A pale plank with long grain, for taverns, ships and the wild", colour: "#eadbc0" },
  { id: "canvas", label: "Canvas", hint: "Coarse cloth, for maps, tents and field notes", colour: "#ece6d8" },
  { id: "grid", label: "Grid", hint: "Squared paper, for lab notes, case files and modern stories", colour: "#fbfbf8" },
];
/** The types of each material besides paper (paper's types are TEXTURES). The first is the default. */
export const KINDS: Record<Exclude<Material, "paper">, { id: string; label: string; hint: string }[]> = {
  parchment: [
    { id: "worn", label: "Worn", hint: "Cloudy, with darkened edges" },
    { id: "clean", label: "Clean", hint: "Soft cloudy hide, even to the edges" },
  ],
  stone: [
    { id: "rough", label: "Rough", hint: "Pitted, weathered rock" },
    { id: "smooth", label: "Smooth", hint: "Worn smooth, like old flagstones" },
  ],
  wood: [
    { id: "coarse", label: "Coarse", hint: "Bold grain, like a rough plank" },
    { id: "fine", label: "Fine", hint: "Quiet grain, like planed wood" },
  ],
  canvas: [
    { id: "coarse", label: "Coarse", hint: "A heavy weave, like sailcloth" },
    { id: "fine", label: "Fine", hint: "A tight weave, like a book cloth" },
  ],
  grid: [
    { id: "squares", label: "Squares", hint: "5 mm squares" },
    { id: "dots", label: "Dots", hint: "A 5 mm dot grid" },
    { id: "ruled", label: "Ruled", hint: "Lines across, like a notebook" },
  ],
};
/** The material's type, or its first one. */
export const kindOf = (m: Material, k: string) => (m === "paper" ? "" : KINDS[m].some((x) => x.id === k) ? k : KINDS[m][0].id);
/** A texture from a theme file: its id, or the older on/off switch (on was the aged paper). */
const textureOf = (v: unknown, d: Texture): Texture => (v === true ? "aged" : v === false ? "none" : TEXTURES.some((x) => x.id === v) ? (v as Texture) : d);

export const PAPERS: { id: string; label: string; paper: string; box: string; card: string; line: string; lineSoft: string; texture: Texture }[] = [
  { id: "bone", label: "Bone", paper: "#f6f1e7", box: "#ebe4d6", card: "#fbf8f1", line: "#b9ad98", lineSoft: "#d9d0bf", texture: "aged" },
  { id: "white", label: "White", paper: "#ffffff", box: "#f1ece3", card: "#faf8f4", line: "#b9ad98", lineSoft: "#d9d0bf", texture: "none" },
];

/** Mix two #rrggbb colours: t = 0 gives a, 1 gives b. */
export function mixHex(a: string, b: string, t: number) {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [x, y] = [p(a), p(b)];
  return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, "0")).join("");
}
/** Multiply blend: darkens a colour by itself, so a tinted paper gives a box of the same tint. */
const multiply = (a: string, b: string) => {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [x, y] = [p(a), p(b)];
  return "#" + x.map((v, i) => Math.round((v * y[i]) / 255).toString(16).padStart(2, "0")).join("");
};
/** Relative luminance, for picking readable text on a colour. */
export function luminance(hex: string) {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
export const contrast = (a: string, b: string) => {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
};

/** The full palette from accent, paper, text and dark. */
export function palette(c: ThemeColors): Palette {
  const preset = PAPERS.find((p) => p.paper === c.paper);
  // A tinted box: the paper multiplied by itself, then a touch of text colour for white or very light paper.
  const tint = multiply(c.paper, c.paper);
  const box = preset?.box ?? (luminance(tint) > 0.85 ? mixHex(tint, c.ink, 0.06) : tint);
  const darkIsDark = contrast(c.dark, "#ffffff") >= contrast(c.dark, c.ink);
  const onDark = darkIsDark ? "#ffffff" : c.ink;
  return {
    accent: c.accent,
    onAccent: contrast("#ffffff", c.accent) >= contrast(c.ink, c.accent) ? "#ffffff" : c.ink,
    ink: c.ink,
    muted: mixHex(c.ink, c.paper, 0.37),
    paper: c.paper,
    box,
    card: preset?.card ?? mixHex(c.paper, "#ffffff", 0.45),
    line: preset?.line ?? mixHex(box, c.ink, 0.22),
    lineSoft: preset?.lineSoft ?? mixHex(box, c.ink, 0.09),
    dark: c.dark,
    onDark,
    onDarkSoft: darkIsDark ? mixHex(c.paper, c.dark, 0.06) : mixHex(onDark, c.dark, 0.15),
    onDarkMuted: darkIsDark ? mixHex(c.paper, c.dark, 0.25) : mixHex(onDark, c.dark, 0.35),
    darkLine: mixHex(c.dark, onDark, 0.27),
  };
}

export const DEFAULT_COLORS: ThemeColors = { accent: "#c8102e", paper: PAPERS[0].paper, ink: "#000000", dark: "#000000", material: "paper", texture: "aged", kind: "", grain: true };

export const DEFAULT_THEME: Omit<Theme, "id" | "name"> = {
  colors: DEFAULT_COLORS,
  fonts: { display: "crimson-pro", body: "crimson-pro", ui: "inter", logo: "cinzel-decorative", initial: "cinzel-decorative" },
  ornaments: { set: "norse", ...ORNAMENT_SETS[0].style, hand: "clean", worn: false, off: [], sceneLine: false, divider: "hook" },
  brand: { name: "Sagas", logo: "raven", colophon: "Designed in Denmark", badge: "5E-compatible" },
  page: { footer: "page-number", tabs: false, dropcap: true, dropcapLines: 3, artPlaceholders: true, artEdge: "torn", coverTitle: "bottom", coverShade: "strong", coverFacts: true, coverBrand: true, leaders: "dots", signOff: false },
  boxes: { style: "filled", corners: "square", headers: "dark", rules: "arrows", diagram: "filled", arrows: "curved", readAloud: "label", cue: "aside" },
  lines: {
    major: { look: "plain", weight: "regular", colour: "accent" },
    minor: { look: "plain", weight: "regular", colour: "faded" },
    hairline: { look: "plain", weight: "thin", colour: "faded" },
  },
  parts: {
    chapterTitle: "major",
    sectionTitle: "hairline",
    smallHeading: "none",
    divider: "hook",
    tableRows: "stripes",
    quickRows: "same",
    listRows: "same",
    image: "none",
    sceneTitle: "none",
    sceneFacts: "rules",
    statBars: "tapered",
    statFill: "filled",
    cover: "major",
    lastPage: "major",
    box: { ...Object.fromEntries(BOX_IDS.map((b) => [b, { fill: "same", line: RULED_BOXES.includes(b) ? "arrows" : "none" }])), rewards: { fill: "same", line: "minor" } } as Record<BoxId, BoxOwn>,
    card: { npc: "hairline", location: "hairline", item: "hairline", spell: "hairline", map: "none" },
    tint: Object.fromEntries(BOX_IDS.map((k) => [k, "theme"])) as Record<BoxId, Tint>,
    icon: { ...Object.fromEntries(ICON_TARGETS.map((k) => [k, false])), statblock: true } as Record<IconTarget, boolean>,
    iconPlace: Object.fromEntries(ICON_TARGETS.map((k) => [k, "before"])) as Record<IconTarget, IconPlace>,
    iconColour: { ...Object.fromEntries(ICON_TARGETS.map((k) => [k, "accent"])), statblock: "ink", item: "head", spell: "head" } as Record<IconTarget, IconColour>,
    surface: { ...Object.fromEntries(BOX_IDS.map((b) => [b, "panel"])), tip: "quiet", rewards: "none", handout: "frame", npc: "none", location: "none", item: "none", spell: "none", map: "panel", statblock: "none" } as Record<SurfaceTarget, SurfaceUse>,
  },
  surfaces: {
    panel: { fill: "light", border: "none", corners: "square", grain: true },
    frame: { fill: "none", border: "dashed", corners: "square", grain: false },
    quiet: { fill: "faint", border: "none", corners: "square", grain: false },
  },
  sizes: { text: "regular", headings: "regular" },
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

/** Line, ends and mark from a theme file: its own values, else its set's, else the fallback's. */
function ornamentsFrom(o: Obj, fb: Theme["ornaments"]) {
  const preset = ORNAMENT_SETS.find((x) => x.id === o.set);
  const base = preset?.style ?? (o.set === undefined ? fb : ORNAMENT_SETS[0].style);
  return {
    set: preset ? preset.id : o.set === undefined ? fb.set : "custom",
    line: pick(o.line, LINE_PATTERNS.map((x) => x.id), base.line),
    ends: pick(o.ends, LINE_ENDS.map((x) => x.id), base.ends),
    mark: MARKS.some((m) => m.id === o.mark) ? String(o.mark) : base.mark,
  };
}

/** Old themes (one flat list: accent, ornaments, paper, footer, tabs, artPlaceholders) in the current shape. */
function fromV1(data: Obj): Obj {
  const paper = PAPERS[data.paper === "white" ? 1 : 0];
  return {
    colors: { accent: accentHex(typeof data.accent === "string" ? data.accent : undefined), paper: paper.paper, texture: paper.texture },
    ornaments: { set: data.ornaments === "simple" || data.ornaments === false ? "plain" : "norse" },
    page: { footer: data.footer, tabs: data.tabs, artPlaceholders: data.artPlaceholders },
  };
}

/** Themes saved before the six groups (paper texture apart, brand inside page, one switch per ornament place). */
function fromV2(data: Obj): Obj {
  const pa = obj(data.paper);
  const pg = obj(data.page);
  const o = obj(data.ornaments);
  const off = Array.isArray(o.off) ? ORNAMENT_GROUPS.filter((g) => g.slots.some((s) => (o.off as unknown[]).includes(s))).map((g) => g.id) : [];
  return {
    ...data,
    colors: { ...obj(data.colors), texture: pa.texture, grain: pa.grain },
    ornaments: { ...o, off },
    brand: { name: pg.brand, logo: pg.logo, colophon: pg.colophon, badge: pg.badge },
  };
}

/** A theme from its YAML, filling in anything missing from the default. Reads older theme files too. */
export function parseTheme(id: string, text: string): Theme {
  let data: Obj = {};
  try {
    data = obj(load(text));
  } catch {}
  if (typeof data.colors !== "object") data = { ...data, ...fromV1(data) };
  else if (!("brand" in data)) data = fromV2(data);
  return normalizeTheme({ ...data, id });
}

/** Any partial theme object made whole and safe. */
export function normalizeTheme(data: Obj): Theme {
  const d = DEFAULT_THEME;
  const c = obj(data.colors);
  const fo = obj(data.fonts);
  const o = obj(data.ornaments);
  const br = obj(data.brand);
  const pg = obj(data.page);
  const b = obj(data.boxes);
  const offList = Array.isArray(o.off) ? (o.off as unknown[]) : [];
  // Themes from before the three lines: the one theme line becomes Major, every place keeps what it had.
  const ln = obj(data.lines);
  const oldLook = lookOf(pick(o.line, LINE_PATTERNS.map((x) => x.id), d.ornaments.line), pick(o.hand, HANDS.map((x) => x.id), d.ornaments.hand))?.id ?? "ink";
  const role = (r: LineRole, fb: RoleLine): RoleLine => {
    const x = obj(ln[r]);
    return {
      look: LINE_LOOKS.some((l) => l.id === x.look) ? String(x.look) : fb.look,
      weight: pick(x.weight, ["thin", "regular", "bold"] as const, fb.weight),
      colour: pick(x.colour, ["accent", "head", "ink", "faded"] as const, fb.colour),
    };
  };
  const pa = obj(data.parts);
  const oldRules = { plain: "hairline", line: "minor" }[String(b.rules)] ?? b.rules;
  const oldDivider = { line: "major", plain: "hairline", space: "none" }[String(o.divider)] ?? o.divider;
  const asUse = (v: unknown, fb: Use) => pick(v, USES, fb);
  const dp = d.parts;
  const bx = obj(pa.box);
  const cd = obj(pa.card);
  // Themes from before Surfaces: All boxes → Fill and each box's own fill pick Panel or Frame.
  const sf = obj(data.surfaces);
  const oldStyle = pick(b.style, ["filled", "outlined"] as const, "filled");
  const oldRound = pick(b.corners, ["square", "rounded"] as const, "square");
  const fromOld = !data.surfaces;
  const surf = (id: SurfaceId): Surface => {
    const x = obj(sf[id]);
    const fb = d.surfaces[id];
    const base = fromOld ? { ...fb, corners: oldRound, ...(id === "panel" ? { grain: bool(c.grain, fb.grain) } : {}), ...(id === "frame" && oldStyle === "outlined" ? { border: "thin" as const } : {}) } : fb;
    return {
      fill: pick(x.fill, ["none", "faint", "light", "strong"] as const, base.fill),
      border: pick(x.border, ["none", "thin", "regular", "dashed"] as const, base.border),
      corners: pick(x.corners, ["square", "rounded"] as const, base.corners),
      grain: bool(x.grain, base.grain),
    };
  };
  const ps = obj(pa.surface);
  const oldSurface = (id: SurfaceTarget): SurfaceUse => {
    if ((BOX_IDS as string[]).includes(id)) {
      const f = obj(bx[id]).fill;
      const v = f === "filled" || f === "outlined" ? f : oldStyle;
      return id === "handout" && f !== "filled" && f !== "outlined" ? "frame" : v === "outlined" ? "frame" : "panel";
    }
    if (id === "statblock") return "none"; // Stat blocks printed panel-free in the back of the book before this was a setting.
    return dp.surface[id];
  };
  const parts: ThemeParts = {
    chapterTitle: asUse(pa.chapterTitle, offList.includes("headings") ? "hairline" : dp.chapterTitle),
    sectionTitle: asUse(pa.sectionTitle, dp.sectionTitle),
    smallHeading: asUse(pa.smallHeading, dp.smallHeading),
    divider: pick(pa.divider ?? oldDivider, ["hook", ...USES] as const, dp.divider),
    tableRows: pick(pa.tableRows, ["stripes", "banded", ...USES] as const, dp.tableRows),
    quickRows: pick(pa.quickRows, ["same", "stripes", "banded", ...USES] as const, dp.quickRows),
    listRows: pick(pa.listRows, ["same", "stripes", "banded", ...USES] as const, dp.listRows),
    image: asUse(pa.image, dp.image),
    sceneTitle: asUse(pa.sceneTitle, o.sceneLine === true ? "major" : dp.sceneTitle),
    sceneFacts: pick(pa.sceneFacts, ["rules", ...USES] as const, dp.sceneFacts),
    statBars: pick(pa.statBars, ["tapered", ...USES] as const, dp.statBars),
    statFill: pick(pa.statFill, ["filled", "none"] as const, dp.statFill),
    cover: asUse(pa.cover, offList.includes("cover") ? "none" : dp.cover),
    lastPage: asUse(pa.lastPage, offList.includes("lastPage") ? "none" : dp.lastPage),
    box: Object.fromEntries(
      BOX_IDS.map((id) => {
        const x = obj(bx[id]);
        // "Same" lines follow the old All boxes → Lines for ruled boxes; the others had none.
        const ln = pick(x.line, ["same", ...BOX_RULES] as const, "same");
        const own: BoxRules = ln !== "same" ? ln : RULED_BOXES.includes(id) ? pick(oldRules, BOX_RULES, d.boxes.rules) : "none";
        return [id, { fill: "same", line: own }];
      }),
    ) as Record<BoxId, BoxOwn>,
    card: Object.fromEntries(CARD_IDS.map((id) => [id, asUse(cd[id], d.parts.card[id])])) as Record<CardId, Use>,
    surface: Object.fromEntries(SURFACE_TARGETS.map((id) => [id, pick(ps[id], SURFACE_USES, oldSurface(id))])) as Record<SurfaceTarget, SurfaceUse>,
    tint: Object.fromEntries(BOX_IDS.map((id) => [id, pick(obj(pa.tint)[id], TINTS, dp.tint[id])])) as Record<BoxId, Tint>,
    icon: Object.fromEntries(ICON_TARGETS.map((id) => [id, bool(obj(pa.icon)[id], dp.icon[id])])) as Record<IconTarget, boolean>,
    iconPlace: Object.fromEntries(ICON_TARGETS.map((id) => [id, pick(obj(pa.iconPlace)[id], ["before", "right"] as const, dp.iconPlace[id])])) as Record<IconTarget, IconPlace>,
    iconColour: Object.fromEntries(ICON_TARGETS.map((id) => [id, pick(obj(pa.iconColour)[id], ICON_COLOURS, dp.iconColour[id])])) as Record<IconTarget, IconColour>,
  };
  return {
    id: str(data.id, ""),
    name: typeof data.name === "string" && data.name.trim() ? data.name : str(data.id, "Theme"),
    colors: {
      accent: hex(c.accent, d.colors.accent),
      paper: hex(c.paper, d.colors.paper),
      ink: hex(c.ink, d.colors.ink),
      dark: hex(c.dark, d.colors.dark),
      material: MATERIALS.some((m) => m.id === c.material) ? (c.material as Material) : d.colors.material,
      texture: textureOf(c.texture, d.colors.texture),
      kind: typeof c.kind === "string" ? c.kind : "",
      grain: bool(c.grain, d.colors.grain),
    },
    fonts: Object.fromEntries(
      (Object.keys(d.fonts) as FontRole[]).map((r) => [r, FONTS.some((f) => f.id === fo[r]) ? String(fo[r]) : d.fonts[r]]),
    ) as ThemeFonts,
    ornaments: {
      ...ornamentsFrom(o, d.ornaments),
      hand: pick(o.hand, HANDS.map((x) => x.id), d.ornaments.hand),
      worn: bool(o.worn, d.ornaments.worn),
      off: Array.isArray(o.off) ? (o.off.filter((s) => ORNAMENT_GROUPS.some((g) => g.id === s)) as OrnamentGroup[]) : [],
      sceneLine: bool(o.sceneLine, d.ornaments.sceneLine),
      divider: pick(o.divider, DIVIDERS, d.ornaments.divider),
    },
    brand: {
      name: str(br.name, d.brand.name),
      logo: str(br.logo, d.brand.logo),
      colophon: str(br.colophon, d.brand.colophon),
      badge: str(br.badge, d.brand.badge),
    },
    page: {
      footer: pick(pg.footer, ["timeline", "page-number"] as const, d.page.footer),
      tabs: bool(pg.tabs, d.page.tabs),
      dropcap: bool(pg.dropcap, d.page.dropcap),
      dropcapLines: pg.dropcapLines === 2 || pg.dropcapLines === "2" ? 2 : pg.dropcapLines === 3 || pg.dropcapLines === "3" ? 3 : d.page.dropcapLines,
      artPlaceholders: bool(pg.artPlaceholders, d.page.artPlaceholders),
      artEdge: pick(pg.artEdge, ART_EDGES, d.page.artEdge),
      coverTitle: pick(pg.coverTitle, ["bottom", "top"] as const, d.page.coverTitle),
      coverShade: pick(pg.coverShade, ["none", "soft", "strong"] as const, d.page.coverShade),
      coverFacts: bool(pg.coverFacts, d.page.coverFacts),
      coverBrand: bool(pg.coverBrand, d.page.coverBrand),
      leaders: pick(pg.leaders, ["dots", "line", "none"] as const, d.page.leaders),
      signOff: bool(pg.signOff, d.page.signOff),
    },
    boxes: {
      style: pick(b.style, ["filled", "outlined"] as const, d.boxes.style),
      corners: pick(b.corners, ["square", "rounded"] as const, d.boxes.corners),
      headers: pick(b.headers, ["dark", "accent"] as const, d.boxes.headers),
      rules: pick(oldRules, BOX_RULES, d.boxes.rules),
      diagram: pick(b.diagram, ["filled", "ruled", "outlined", "edge"] as const, d.boxes.diagram),
      readAloud: pick(b.readAloud, ["label", "icon", "edge", "plain"] as const, d.boxes.readAloud),
      cue: pick(b.cue, ["aside", "line", "runin"] as const, d.boxes.cue),
      arrows: pick(b.arrows, ["curved", "square"] as const, d.boxes.arrows),
    },
    lines: {
      major: role("major", { ...d.lines.major, look: oldLook }),
      minor: role("minor", d.lines.minor),
      hairline: role("hairline", d.lines.hairline),
    },
    parts,
    surfaces: { panel: surf("panel"), frame: surf("frame"), quiet: surf("quiet") },
    sizes: {
      text: pick(obj(data.sizes).text, ["small", "regular", "large"] as const, d.sizes.text),
      headings: pick(obj(data.sizes).headings, ["compact", "regular", "large"] as const, d.sizes.headings),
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
  const paper = s.paper === "white" ? PAPERS[1] : s.paper === "tinted" ? PAPERS[0] : null;
  return {
    ...t,
    colors: {
      ...t.colors,
      ...(s.accent ? { accent: accentHex(s.accent) } : {}),
      ...(paper ? { paper: paper.paper, texture: paper.texture } : {}),
    },
    ornaments: s.ornaments === undefined ? t.ornaments : { ...t.ornaments, ...ornamentsFrom({ set: s.ornaments ? "norse" : "plain" }, t.ornaments), off: [] },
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
  const o = t.ornaments;
  const set = ORNAMENT_SETS.find((s) => s.style.line === o.line && s.style.ends === o.ends && s.style.mark === o.mark);
  const paper = PAPERS.find((p) => p.paper === t.colors.paper)?.label.toLowerCase() ?? "custom";
  const look = o.line === "none" ? "Plain rules" : set ? `${set.name} ornaments` : `${LINE_PATTERNS.find((l) => l.id === o.line)?.label} rules`;
  return `${look} · ${paper} paper`;
}
