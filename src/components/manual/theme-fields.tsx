"use client";

import * as React from "react";
import { HexColorPicker } from "react-colorful";
import { AlertTriangle, BookCheck, BookImage, BookOpen, Layers, Check, RectangleHorizontal, ChevronDown, ChevronRight, Clapperboard, Gem, Heading, Heading1, Heading2, Heading3, IdCard, Image as ImageIcon, ImageUp, KeyRound, Lightbulb, List, ListOrdered, Map as MapIcon, MapPin, MessageSquareQuote, Music, Palette, PanelLeft, PenTool, ScrollText, Star, Swords, Table, WandSparkles, SeparatorHorizontal, Signature, BookMarked, Skull, SquareDashed, Type, UserRound, Users, Workflow } from "lucide-react";
import { cn } from "@/lib/utils";
import { BOX_IDS, CARD_IDS, SURFACE_IDS, SURFACE_TARGETS, type Surface, type SurfaceId, type SurfaceTarget, type SurfaceUse, RULED_BOXES, DEFAULT_THEME, KINDS, LINE_ROLES, MATERIALS, TEXTURES, kindOf, type Material, PAPERS, contrast, mixHex, palette, type BoxId, type CardId, type LineRole, type RoleLine, type Theme, type ThemeGroup, type Use, ICON_TARGETS, ICON_COLOURS, PLACEABLE_ICONS, type IconTarget, TEXT_SCALE, HEADING_SCALE, TINTS, TINT_HEX } from "@/lib/manual/themes";
import { ACCENTS } from "@/lib/manual/types";
import { FONTS, fontById, fontStack, type FontRole } from "@/lib/manual/fonts";
import { ROLE_WEIGHT, surfaceOf } from "@/lib/manual/theme-css";
import { LINE_LOOKS, handRuleSvg, svgUrl } from "@/lib/manual/ornaments";
import { BLOCKS, CREATURES } from "@/lib/manual/snippets";
import { Popover, Segmented, Switch, TextInput, Tip } from "./ui";

/** Where a section sits in the guide. */
export type SectionId = "colour" | "background" | "type" | "lines" | "surfaces" | "text" | "boxes" | "cards" | "scenes" | "pages" | "brand";

type Section = { id: SectionId; part: "Foundations" | "Blocks" | "Brand"; label: string; hint: string; icon: React.ReactNode; fields: string[]; summary: (t: Theme) => string };

const EDGE_LABEL = { torn: "Torn", deckle: "Deckle", brush: "Brush", straight: "Straight" } as const;
const DIAGRAM_LABEL = { filled: "Panel", ruled: "Ruled", outlined: "Outlined", edge: "Accent edge" } as const;
const READ_LABEL = { label: "Label", icon: "Icon", edge: "Edge", plain: "Plain" } as const;
const CUE_LABEL = { aside: "Aside", line: "Own line", runin: "Run-in" } as const;
export const USE_LABEL: Record<Use | "arrows" | "folded" | "hook" | "stripes" | "banded" | "rules" | "same", string> = {
  major: "Major", minor: "Minor", hairline: "Hairline", none: "None", arrows: "Arrows", folded: "Folded", hook: "Hook", stripes: "Stripes", banded: "Banded", rules: "Thin rules", same: "Same",
};
const lineText = (u: string) => (u === "none" ? "No line" : `${USE_LABEL[u as keyof typeof USE_LABEL]} line`);

/**
 * The parts of the book a theme styles: one per block in Insert (same names and icons), plus titles and pages.
 * Each lists the settings it owns ("<group>.<setting>" paths into the theme, deeper for parts).
 */
type Component = { id: string; section: SectionId; sel?: string; label: string; hint: string; icon: React.ReactNode; fields: string[]; summary: (t: Theme) => string; own?: (t: Theme) => boolean };
const BOX_LABEL: Record<BoxId, { label: string; hint: string; icon: React.ReactNode }> = {
  readAloud: { label: "Read-aloud", hint: "Text the DM reads to the table", icon: <MessageSquareQuote /> },
  tip: { label: "DM tip", hint: "Advice for running the scene", icon: <Lightbulb /> },
  sidebar: { label: "Sidebar", hint: "Lore, background or a variant", icon: <PanelLeft /> },
  ruleBox: { label: "Rule box", hint: "A rule explained in plain words", icon: <BookMarked /> },
  secrets: { label: "Secrets and clues", hint: "Facts the DM hands out", icon: <KeyRound /> },
  rewards: { label: "Rewards", hint: "What the characters get", icon: <Star /> },
  cue: { label: "Soundtrack cue", hint: "Which track to start", icon: <Music /> },
  scale: { label: "Scaling", hint: "What to change for 3, 4 and 5–6 players", icon: <Users /> },
  handout: { label: "Handout", hint: "Text the players get to read", icon: <ScrollText /> },
};
const CARD_LABEL: Record<CardId, { label: string; hint: string; icon: React.ReactNode }> = {
  npc: { label: "NPC", hint: "A person the characters meet", icon: <UserRound /> },
  location: { label: "Location", hint: "A place, with what to read out", icon: <MapPin /> },
  item: { label: "Item", hint: "Treasure and magic items", icon: <Gem /> },
  spell: { label: "Spell", hint: "Spell cards", icon: <WandSparkles /> },
  map: { label: "Battle map", hint: "A map in the box, with its lettered areas", icon: <MapIcon /> },
};
export const SURFACE_LABEL: Record<SurfaceUse, string> = { panel: "Panel", frame: "Frame", quiet: "Quiet", none: "None" };
const boxSummary = (t: Theme, id: BoxId) => {
  const l = t.parts.box[id].line;
  return [SURFACE_LABEL[t.parts.surface[id]], l === "arrows" ? "Arrows" : l === "folded" ? "Folded" : l === "none" || l === "same" ? "" : lineText(l)].filter(Boolean).join(" · ");
};
const rowsText = (v: string) => (v === "stripes" ? "Stripes" : v === "banded" ? "Banded" : v === "none" ? "Plain rows" : `${USE_LABEL[v as Use]} line under each row`);
function boxComponent(section: SectionId) {
  return (id: BoxId): Component => ({
    id,
    section,
    ...BOX_LABEL[id],
    fields: [`parts.surface.${id}`, `parts.tint.${id}`, ...(id === "readAloud" ? ["boxes.readAloud"] : id === "cue" ? ["boxes.cue"] : []), `parts.box.${id}.line`],
    summary: (t: Theme) => (id === "readAloud" ? [READ_LABEL[t.boxes.readAloud], boxSummary(t, id)].join(" · ") : id === "cue" ? [CUE_LABEL[t.boxes.cue], boxSummary(t, id)].join(" · ") : boxSummary(t, id)),
  });
}
function cardComponent(section: SectionId) {
  return (id: CardId): Component => ({
    id,
    section,
    ...CARD_LABEL[id],
    fields: [`parts.surface.${id}`, `parts.card.${id}`],
    summary: (t: Theme) => [SURFACE_LABEL[t.parts.surface[id]], t.parts.card[id] === "none" ? "" : `${USE_LABEL[t.parts.card[id]]} line ${id === "map" ? "above" : "between"}`].filter(Boolean).join(" · "),
  });
}
export const COMPONENTS: Component[] = [
  { id: "chapterTitle", section: "text", label: "Chapter titles", hint: "The title of each chapter, and Contents", icon: <Heading1 />, fields: ["parts.chapterTitle"], summary: (t) => lineText(t.parts.chapterTitle) },
  { id: "sectionTitle", section: "text", label: "Section titles", hint: "Headings inside a chapter", icon: <Heading2 />, fields: ["parts.sectionTitle"], summary: (t) => lineText(t.parts.sectionTitle) },
  { id: "smallHeading", section: "text", label: "Small headings", hint: "The smallest headings", icon: <Heading3 />, fields: ["parts.smallHeading"], summary: (t) => lineText(t.parts.smallHeading) },
  { id: "divider", section: "text", label: "Divider", hint: "Between entries, where the text has ---", icon: <SeparatorHorizontal />, fields: ["parts.divider"], summary: (t) => USE_LABEL[t.parts.divider] },
  { id: "table", section: "text", label: "Table", hint: "Rows in every table", icon: <Table />, fields: ["parts.tableRows"], summary: (t) => rowsText(t.parts.tableRows) },
  { id: "image", section: "text", label: "Image", hint: "A picture with a caption", icon: <ImageIcon />, fields: ["parts.image"], summary: (t) => (t.parts.image === "none" ? "No line" : `${USE_LABEL[t.parts.image]} line under the caption`) },
  ...(["readAloud", "tip", "sidebar", "ruleBox", "cue", "secrets", "scale", "rewards"] as BoxId[]).map(boxComponent("boxes")),
  { id: "statblock", section: "cards", label: "Stat block", hint: "A creature's full stats", icon: <Skull />, fields: ["parts.surface.statblock", "parts.statBars"], summary: (t) => `${SURFACE_LABEL[t.parts.surface.statblock]} · ${t.parts.statBars === "tapered" ? "Tapered" : USE_LABEL[t.parts.statBars]} bars` },
  { id: "quickstats", section: "cards", label: "Quick stats", hint: "One line per creature in a scene", icon: <Swords />, fields: ["parts.quickRows"], summary: (t) => (t.parts.quickRows === "same" ? "Same as tables" : rowsText(t.parts.quickRows)) },
  ...(["npc", "location", "item", "spell"] as CardId[]).map(cardComponent("cards")),
  boxComponent("cards")("handout"),
  { id: "sceneTitle", section: "scenes", label: "Scene titles", hint: "The title of each scene", icon: <Heading1 />, fields: ["parts.sceneTitle"], summary: (t) => lineText(t.parts.sceneTitle) },
  { id: "sceneFacts", section: "scenes", label: "Scene settings", hint: "Time, type, map and music under the title", icon: <Clapperboard />, fields: ["parts.sceneFacts"], summary: (t) => USE_LABEL[t.parts.sceneFacts] },
  { id: "art", section: "scenes", label: "Scene art", hint: "The picture at the top of each scene", icon: <ImageIcon />, fields: ["page.artEdge", "page.artPlaceholders"], summary: (t) => `${EDGE_LABEL[t.page.artEdge]} edge` },
  { id: "diagram", section: "scenes", label: "Scene diagram", hint: "How the scenes connect", icon: <Workflow />, fields: ["boxes.diagram", "boxes.arrows"], summary: (t) => `${DIAGRAM_LABEL[t.boxes.diagram]} · ${t.boxes.arrows === "curved" ? "Curved" : "Square"} arrows` },
  { id: "sceneList", section: "scenes", label: "Scene table", hint: "All scenes with times and maps", icon: <ListOrdered />, fields: ["parts.listRows"], summary: (t) => (t.parts.listRows === "same" ? "Same as tables" : rowsText(t.parts.listRows)) },
  cardComponent("scenes")("map"),
  { id: "cover", section: "pages", label: "Cover", hint: "The outside of the book", icon: <BookImage />, fields: ["page.coverTitle", "page.coverShade", "page.coverBrand", "page.coverFacts", "parts.cover"], summary: (t) => `Title at the ${t.page.coverTitle} · ${lineText(t.parts.cover)}` },
  { id: "contents", section: "pages", label: "Contents", hint: "The list of chapters", icon: <List />, fields: ["page.leaders"], summary: (t) => (t.page.leaders === "dots" ? "Dotted" : t.page.leaders === "line" ? "Ruled" : "Plain") },
  { id: "lastPage", section: "pages", label: "Last page", hint: "The end of the book", icon: <BookCheck />, fields: ["page.signOff", "parts.lastPage"], summary: (t) => (t.page.signOff ? `Sign-off · ${lineText(t.parts.lastPage)}` : "No sign-off") },
];
const comps = (s: SectionId) => COMPONENTS.filter((c) => c.section === s);
const fieldsIn = (s: SectionId, own: string[]) => [...own, ...comps(s).flatMap((c) => c.fields)];

/**
 * The Themes page as a small design guide: the foundations every page is built from, then the components made of
 * them, then the brand. Every setting lives in exactly one place.
 */
export const SECTIONS: Section[] = [
  {
    id: "colour",
    part: "Foundations",
    label: "Colour",
    hint: "Accent, text and cover. Boxes and lines are mixed from them",
    icon: <Palette />,
    fields: ["colors.accent", "colors.ink", "colors.dark"],
    summary: (t) => `${ACCENTS.find((a) => a.hex === t.colors.accent)?.label ?? "Custom"} accent`,
  },
  {
    id: "background",
    part: "Foundations",
    label: "Background",
    hint: "The paper every page is printed on",
    icon: <Layers />,
    fields: ["colors.material", "colors.paper", "colors.texture", "colors.kind"],
    summary: (t) => {
      const m = t.colors.material;
      const type = m === "paper" ? TEXTURES.find((x) => x.id === t.colors.texture)?.label : KINDS[m].find((x) => x.id === kindOf(m, t.colors.kind))?.label;
      return `${type} ${MATERIALS.find((x) => x.id === m)!.label.toLowerCase()}`;
    },
  },
  {
    id: "type",
    part: "Foundations",
    label: "Type",
    hint: "One font for each job",
    icon: <Type />,
    fields: ["fonts.display", "fonts.body", "sizes.text", "sizes.headings", "page.dropcap", "fonts.initial", "page.dropcapLines", "fonts.logo"],
    summary: (t) => [...new Set([t.fonts.display, t.fonts.body])].map((f) => fontById(f).family).join(" · "),
  },
  {
    id: "lines",
    part: "Foundations",
    label: "Lines",
    hint: "Three lines, from bold to quiet. Each component picks one, or none",
    icon: <PenTool />,
    fields: [...LINE_ROLES.flatMap((r) => [`lines.${r}.look`, `lines.${r}.weight`, `lines.${r}.colour`]), "ornaments.worn"],
    summary: (t) => LINE_ROLES.map((r) => LINE_LOOKS.find((l) => l.id === t.lines[r].look)?.label ?? "Custom").join(" · "),
  },
  {
    id: "surfaces",
    part: "Foundations",
    label: "Surfaces",
    hint: "Three kinds of box. Each box and card picks one, or none",
    icon: <RectangleHorizontal />,
    fields: SURFACE_IDS.flatMap((x) => [`surfaces.${x}.fill`, `surfaces.${x}.border`, `surfaces.${x}.corners`, `surfaces.${x}.grain`]),
    summary: () => "Panel · Frame · Quiet",
  },
  { id: "text", part: "Blocks", label: "Text", hint: "Titles, headings, dividers and tables", icon: <Heading />, fields: fieldsIn("text", []), summary: (t) => `${USE_LABEL[t.parts.chapterTitle]} chapter line` },
  {
    id: "boxes",
    part: "Blocks",
    label: "Boxes",
    hint: "Read-aloud text, tips, sidebars, secrets and rewards",
    icon: <SquareDashed />,
    fields: fieldsIn("boxes", []),
    summary: (t) => `${SURFACE_LABEL[t.parts.surface.readAloud]} read-aloud`,
  },
  { id: "cards", part: "Blocks", label: "Cards", hint: "Stat blocks, NPCs, locations, items and spells", icon: <IdCard />, fields: fieldsIn("cards", []), summary: (t) => `${t.parts.statBars === "tapered" ? "Tapered" : USE_LABEL[t.parts.statBars]} stat block bars` },
  { id: "scenes", part: "Blocks", label: "Scenes", hint: "Scene titles, facts, art and the diagram", icon: <Clapperboard />, fields: fieldsIn("scenes", []), summary: (t) => `${EDGE_LABEL[t.page.artEdge]} art edge` },
  { id: "pages", part: "Blocks", label: "Pages", hint: "Cover, contents and the last page", icon: <BookOpen />, fields: fieldsIn("pages", []), summary: (t) => `Title at the ${t.page.coverTitle}` },
  {
    id: "brand",
    part: "Brand",
    label: "Brand",
    hint: "Your name and logo on the cover and the last page",
    icon: <Signature />,
    fields: ["brand.name", "brand.logo", "brand.colophon", "brand.badge"],
    summary: (t) => [t.brand.name || "No name", t.brand.logo === "raven" ? "Raven" : t.brand.logo === "none" ? "No logo" : "Own logo"].join(" · "),
  },
];

/** The component a setting belongs to, if any. */
export const componentOf = (field: string) => COMPONENTS.find((c) => c.fields.includes(field) || c.fields.some((f) => f.startsWith(field + ".")));
export const componentById = (id: string | null) => COMPONENTS.find((c) => c.id === id);

/** Where each block is on the pages, to find and mark it. */
export const BLOCK_SEL: Record<string, string> = {
  chapterTitle: ".chapter:not(.scene) .ch-head > h1.ch-title, h2.toc-title",
  sectionTitle: ".ch-body h2",
  smallHeading: ".ch-body h3",
  divider: ".ch-body hr",
  table: "table:not(.evening)",
  image: "figure.fig",
  readAloud: ".read-aloud",
  tip: ".tip",
  sidebar: ".sidebar:not(.rule-box)",
  ruleBox: ".sidebar.rule-box",
  cue: ".cue",
  secrets: ".secrets",
  scale: ".scale",
  rewards: ".rewards",
  statblock: ".statblock",
  quickstats: ".quickstats",
  npc: ".npc",
  location: ".location",
  item: ".item:not(.spell)",
  spell: ".item.spell",
  handout: ".handout",
  sceneTitle: ".scene .ch-head > h1.ch-title",
  sceneFacts: ".scene-info",
  art: ".opener-art, .closer-art",
  diagram: ".scene-flow",
  sceneList: "table.evening",
  map: ".map-card",
  cover: ".title-page",
  contents: ".toc",
  lastPage: ".colophon",
};

/** The section a setting belongs to. */
export function sectionOf(field: string): SectionId {
  const c = componentOf(field);
  if (c) return c.section;
  const hit = SECTIONS.find((s) => s.fields.includes(field) || s.fields.some((f) => f.startsWith(field + ".")));
  if (hit) return hit.id;
  const g = field.split(".")[0];
  return g === "fonts" || g === "sizes" ? "type" : g === "lines" || g === "ornaments" ? "lines" : g === "surfaces" ? "surfaces" : g === "boxes" ? "boxes" : g === "brand" ? "brand" : g === "page" ? "pages" : "colour";
}

const getIn = (t: Theme, path: string): unknown => path.split(".").reduce<unknown>((o, k) => (o && typeof o === "object" ? (o as Record<string, unknown>)[k] : undefined), t);
/** A copy of o with the value at path set (path below o). */
const setIn = (o: unknown, keys: string[], v: unknown): unknown => (keys.length ? { ...(o as object), [keys[0]]: setIn((o as Record<string, unknown>)?.[keys[0]], keys.slice(1), v) } : v);
const fieldsOf = (id: SectionId, sub?: string | null) => componentById(sub ?? null)?.fields ?? SECTIONS.find((s) => s.id === id)!.fields;
/** Is every setting in this section (or one component in it) at its default? */
export const isDefaultSection = (t: Theme, id: SectionId, sub?: string | null) =>
  fieldsOf(id, sub).every((f) => JSON.stringify(getIn(t, f)) === JSON.stringify(getIn(DEFAULT_THEME as Theme, f)));
/** The patch that puts this section (or one component) back to the default. */
export function resetSection(t: Theme, id: SectionId, sub?: string | null): Partial<Theme> {
  let next: unknown = t;
  for (const f of fieldsOf(id, sub)) next = setIn(next, f.split("."), getIn(DEFAULT_THEME as Theme, f));
  const n = next as Theme;
  const out: Record<string, unknown> = {};
  for (const f of fieldsOf(id, sub)) out[f.split(".")[0]] = n[f.split(".")[0] as keyof Theme];
  return out as Partial<Theme>;
}

/** Hovering a setting tells the page preview which parts to mark (null when the pointer leaves). */
export const SpotContext = React.createContext<(field: string | null) => void>(() => {});


/** The settings of one section, with a specimen of what they make at the top. */
export function CategoryFields({ category, sub, onSub, theme: t, onChange }: { category: SectionId; sub: string | null; onSub: (id: string) => void; theme: Theme; onChange: (patch: Partial<Theme>) => void }) {
  const set = <G extends ThemeGroup>(g: G, patch: Partial<Theme[G]>) => onChange({ [g]: { ...t[g], ...patch } } as Partial<Theme>);
  const p = palette(t.colors);
  const spotCtx = React.useContext(SpotContext);

  if (category === "colour") {
    const c = t.colors;
    const warnings = [
      contrast(c.ink, c.paper) < 7 && "Text is hard to read on the paper.",
      contrast(c.accent, c.paper) < 3 && "The accent is faint on the paper.",
      contrast(p.onDark, c.dark) < 4.5 && "Text on the cover is hard to read.",
    ].filter(Boolean) as string[];
    return (
      <>
        <Item field="colors.accent" label="Accent" hint="Drop caps, names and page numbers. Headings use a darker shade of it">
          <ColorField label="Accent" value={c.accent} presets={ACCENTS.map((a) => ({ label: a.label, hex: a.hex }))} onChange={(v) => set("colors", { accent: v })} />
        </Item>
        <Item field="colors.ink" label="Text" hint="All running text. Captions are a lighter shade of it">
          <ColorField label="Text" value={c.ink} presets={[{ label: "Black", hex: "#000000" }, { label: "Ink", hex: "#1d1a16" }, { label: "Sepia", hex: "#3b2a1a" }, { label: "Slate", hex: "#1f2933" }]} onChange={(v) => set("colors", { ink: v })} />
        </Item>
        <Item field="colors.dark" label="Cover" hint="Behind the title on the cover, where the art doesn't reach">
          <ColorField
            label="Cover"
            value={c.dark}
            presets={[{ label: "Black", hex: "#000000" }, { label: "Charcoal", hex: "#1f1d1b" }, { label: "Navy", hex: "#121a2b" }, { label: "Oxblood", hex: "#2a0f12" }, { label: "Forest", hex: "#132016" }]}
            onChange={(v) => set("colors", { dark: v })}
          />
        </Item>
        {warnings.length > 0 && (
          <p className="flex gap-2 rounded-md border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[12.5px] text-[color-mix(in_oklab,#b45309_75%,var(--foreground))]">
            <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
            <span>{warnings.join(" ")}</span>
          </p>
        )}
      </>
    );
  }

  if (category === "background") {
    const c = t.colors;
    return (
      <>
        <Item field="colors.material" label="Material" hint="What the pages look printed on. Picking one also sets a colour that suits it">
          <Choices
            value={c.material}
            onChange={(v) => set("colors", { material: v, kind: "", paper: MATERIALS.find((m) => m.id === v)!.colour })}
            options={MATERIALS.map((m) => ({ id: m.id, label: m.label, tip: m.hint, sample: <TextureSample id={m.id === "paper" ? "aged" : m.id} kind={m.id === "paper" ? undefined : ""} paper={m.colour} /> }))}
            columns={3}
          />
        </Item>
        <Item field="colors.paper" label="Colour" hint="The page colour. Boxes and table stripes are a shade of it">
          <ColorField
            label="Paper"
            value={c.paper}
            presets={[...PAPERS.map((x) => ({ label: x.label, hex: x.paper })), { label: "Parchment", hex: "#f1e6cf" }, { label: "Ash", hex: "#eeedea" }, { label: "Sage", hex: "#eef0e8" }]}
            onChange={(v) => {
              const preset = PAPERS.find((x) => x.paper === v);
              set("colors", { paper: v, ...(preset ? { texture: preset.texture } : {}) });
            }}
          />
        </Item>
        {c.material === "paper" ? (
          <Item field="colors.texture" label="Type" hint="The kind of paper. Prints as part of the page">
            <Choices
              value={c.texture}
              onChange={(v) => set("colors", { texture: v })}
              paper={c.paper}
              options={TEXTURES.map((x) => ({ id: x.id, label: x.label, tip: x.hint, sample: <TextureSample id={x.id} /> }))}
              columns={3}
            />
          </Item>
        ) : (
          <Item field="colors.kind" label="Type" hint="The kind of surface. Prints as part of the page">
            <Choices
              value={kindOf(c.material, c.kind)}
              onChange={(v) => set("colors", { kind: v })}
              paper={c.paper}
              options={KINDS[c.material].map((x) => ({ id: x.id, label: x.label, tip: x.hint, sample: <TextureSample id={c.material} kind={x.id} /> }))}
              columns={3}
            />
          </Item>
        )}
      </>
    );
  }

  if (category === "type") {
    const f = t.fonts;
    return (
      <>
        <Item field="fonts.display" label="Headings" hint="Chapter titles, section headings and short labels">
          <FontPicker role="display" value={f.display} onChange={(v) => set("fonts", { display: v })} />
        </Item>
        <Item field="fonts.body" label="Text" hint="Everything you read: paragraphs, boxes and tables">
          <FontPicker role="body" value={f.body} onChange={(v) => set("fonts", { body: v })} />
        </Item>
        <Item field="sizes.text" label="Text size" hint="Paragraphs, boxes, cards and tables">
          <Choices paper={p.paper} value={t.sizes.text} onChange={(v) => set("sizes", { text: v })} options={(["small", "regular", "large"] as const).map((id) => ({ id, label: id[0].toUpperCase() + id.slice(1), sample: <span className="absolute inset-0 flex items-center justify-center leading-none" style={{ color: p.ink, fontFamily: fontStack(t.fonts.body), fontSize: 15 * TEXT_SCALE[id] ** 3 }}>Aa</span> }))} />
        </Item>
        <Item field="sizes.headings" label="Heading scale" hint="Chapter titles and section headings">
          <Choices paper={p.paper} value={t.sizes.headings} onChange={(v) => set("sizes", { headings: v })} options={(["compact", "regular", "large"] as const).map((id) => ({ id, label: id[0].toUpperCase() + id.slice(1), sample: <span className="absolute inset-0 flex items-center justify-center font-bold uppercase leading-none" style={{ color: p.accent, fontFamily: fontStack(t.fonts.display), fontSize: 17 * HEADING_SCALE[id] ** 2 }}>Aa</span> }))} />
        </Item>
        <div>
          <SwitchItem field="page.dropcap" label="Drop cap" hint="A big first letter at the start of each chapter, in its own font" checked={t.page.dropcap} onChange={(v) => set("page", { dropcap: v })} />
          {t.page.dropcap && (
            <div data-field="fonts.initial" className="mt-1.5">
              <FontPicker role="initial" value={f.initial} onChange={(v) => set("fonts", { initial: v })} />
            </div>
          )}
          {t.page.dropcap && (
            <div data-field="page.dropcapLines" className="mt-3">
              <FieldContext.Provider value="page.dropcapLines"><Choices paper={p.paper} value={String(t.page.dropcapLines)} onChange={(v) => set("page", { dropcapLines: Number(v) as 2 | 3 })} options={(["2", "3"] as const).map((id) => ({ id, label: `${id} lines`, sample: <DropCapSample lines={Number(id)} ink={p.ink} accent={p.accent} font={fontStack(t.fonts.initial)} /> }))} /></FieldContext.Provider>
            </div>
          )}
        </div>
        <Item field="fonts.logo" label="Brand name" hint="Your name on the cover and the last page">
          <FontPicker role="logo" value={f.logo} onChange={(v) => set("fonts", { logo: v })} />
        </Item>
      </>
    );
  }

  if (category === "brand")
    return (
      <>
        <Item field="brand.name" label="Name" hint="On the cover, at the top of left pages and on the last page">
          <TextInput value={t.brand.name} onChange={(e) => set("brand", { name: e.target.value })} placeholder="None" />
        </Item>
        <Item field="brand.logo" label="Logo" hint="Next to the name. An SVG or PNG under 200 KB">
          <LogoPicker value={t.brand.logo} onChange={(v) => set("brand", { logo: v })} />
        </Item>
        <Item field="brand.colophon" label="Last-page line" hint="A short line under your name at the end of the book">
          <TextInput value={t.brand.colophon} onChange={(e) => set("brand", { colophon: e.target.value })} placeholder="None" />
        </Item>
        <Item field="brand.badge" label="Cover badge" hint="A small label at the bottom of the cover">
          <TextInput value={t.brand.badge} onChange={(e) => set("brand", { badge: e.target.value })} placeholder="None" />
        </Item>
      </>
    );

  const setPart = (patch: Partial<Theme["parts"]>) => set("parts", patch);
  const P0 = t.parts;
  const setBox = (id: BoxId, patch: Partial<Theme["parts"]["box"][BoxId]>) => setPart({ box: { ...t.parts.box, [id]: { ...t.parts.box[id], ...patch } } });

  if (category === "surfaces") return <SurfacesPanel t={t} p={p} onSurface={(x, patch) => set("surfaces", { [x]: { ...t.surfaces[x], ...patch } } as Partial<Theme["surfaces"]>)} />;
  const surfaceChoice = (k: SurfaceTarget) => (
    <Item field={`parts.surface.${k}`} label="Surface" hint="One of the theme's surfaces (Foundations → Surfaces), or none">
      <Choices value={P0.surface[k]} onChange={(v) => setPart({ surface: { ...P0.surface, [k]: v } })} paper={p.paper} options={(["panel", "frame", "quiet", "none"] as const).map((x) => ({ id: x, label: SURFACE_LABEL[x], sample: x === "none" ? null : <i className="absolute inset-x-2 inset-y-2" style={surfaceStyle(t, p, t.surfaces[x])} /> }))} />
    </Item>
  );

  if (category === "lines")
    return <LinesPanel t={t} p={p} onRole={(r, patch) => set("lines", { [r]: { ...t.lines[r], ...patch } } as Partial<Theme["lines"]>)} onWorn={(v) => set("ornaments", { worn: v })} />;

  // A component's own settings, under a short note on what the block is for (the page doubles as its documentation).
  const c = componentById(sub);
  if (c && c.section === category) {
    const own = componentFields(c.id);
    const hasIcon = (ICON_TARGETS as string[]).includes(c.id);
    return (
      <>
        <BlockDoc id={c.id} />
        {own}
        {hasIcon && (
          <SwitchItem field={`parts.icon.${c.id}`} label="Icon" hint={c.id === "statblock" || c.id === "item" || c.id === "spell" ? "A game icon picked from the name. Each block can choose its own or hide it" : "A small symbol in front of the box"} checked={t.parts.icon[c.id as IconTarget]} onChange={(v) => setPart({ icon: { ...t.parts.icon, [c.id]: v } })} />
        )}
        {hasIcon && t.parts.icon[c.id as IconTarget] && <IconLook t={t} p={p} k={c.id as IconTarget} setPart={setPart} />}
      </>
    );
  }
  function componentFields(id: string): React.ReactNode {
    const P = t.parts;
    const roles = ["major", "minor", "hairline", "none"] as const;
    if (id === "chapterTitle" || id === "sectionTitle" || id === "smallHeading" || id === "sceneTitle")
      return <LineChoice t={t} p={p} field={`parts.${id}`} label="Line under the title" hint="One of the theme's lines, or none" value={P[id]} options={roles} onChange={(v) => setPart({ [id]: v })} />;
    if (id === "divider") return <LineChoice t={t} p={p} field="parts.divider" label="Line" hint="How the line between entries prints. None leaves only space" value={P.divider} options={["hook", ...roles] as const} onChange={(v) => setPart({ divider: v })} />;
    if (id === "table") return <LineChoice t={t} p={p} field="parts.tableRows" label="Rows" hint="Stripes behind every other row, banded (a faint tint between the stripes too), or a line under each row" value={P.tableRows} options={["stripes", "banded", "major", "minor", "hairline", "none"] as const} labels={{ none: "Plain" }} onChange={(v) => setPart({ tableRows: v })} />;
    if (id === "image") return <LineChoice t={t} p={p} field="parts.image" label="Line under the caption" hint="Sets the picture and its caption off from the text" value={P.image} options={roles} onChange={(v) => setPart({ image: v })} />;
    if (id === "quickstats" || id === "sceneList") {
      const k = id === "quickstats" ? "quickRows" : "listRows";
      return <LineChoice t={t} p={p} field={`parts.${k}`} label="Rows" hint="Like every other table, or rows of its own" value={P[k]} options={["same", "stripes", "banded", "major", "minor", "hairline", "none"] as const} labels={{ same: "Same as tables", none: "Plain" }} onChange={(v) => setPart({ [k]: v })} />;
    }
    if (id === "sceneFacts") return <LineChoice t={t} p={p} field="parts.sceneFacts" label="Lines" hint="Above and below the time, type, map and music" value={P.sceneFacts} options={["rules", "major", "minor", "hairline", "none"] as const} onChange={(v) => setPart({ sceneFacts: v })} />;
    if (id === "statblock")
      return (
        <>
          {surfaceChoice("statblock")}
          <LineChoice t={t} p={p} field="parts.statBars" label="Bars" hint="The lines between the parts of a stat block" value={P.statBars} options={["tapered", ...roles] as const} labels={{ tapered: "Tapered" }} onChange={(v) => setPart({ statBars: v })} />
        </>
      );
    if ((CARD_IDS as string[]).includes(id)) {
      const k = id as CardId;
      return (
        <>
          {surfaceChoice(k)}
          <LineChoice t={t} p={p} field={`parts.card.${k}`} label={k === "map" ? "Line above" : "Line between"} hint={k === "map" ? "Sets each one apart from the text before it" : "Between two in a row, so each one starts clearly"} value={P.card[k]} options={roles} onChange={(v) => setPart({ card: { ...P.card, [k]: v } })} />
        </>
      );
    }
    if ((BOX_IDS as string[]).includes(id)) {
      const k = id as BoxId;
      const o = P.box[k];
      const filled = P.surface[k] !== "none" && t.surfaces[P.surface[k] as SurfaceId]?.fill !== "none";
      const ln = o.line === "same" ? (RULED_BOXES.includes(k) ? "arrows" : "none") : o.line;
      return (
        <>
          {surfaceChoice(k)}
          {filled && (
            <Item field={`parts.tint.${k}`} label="Tint" hint="The fill colour: the theme's box colour, or a soft tint of its own">
              <Choices value={P.tint[k]} onChange={(v) => setPart({ tint: { ...P.tint, [k]: v } })} paper={p.paper} options={TINTS.map((x) => ({ id: x, label: x === "theme" ? "Theme" : x[0].toUpperCase() + x.slice(1), sample: <i className="absolute inset-x-2 inset-y-2" style={{ background: x === "theme" ? p.box : TINT_HEX[x] }} /> }))} />
            </Item>
          )}
          {k === "readAloud" && (
            <Item field="boxes.readAloud" label="Marker" hint="How the text you read out to the table is marked">
              <Choices value={t.boxes.readAloud} onChange={(v) => set("boxes", { readAloud: v })} paper={p.paper} options={(["label", "icon", "edge", "plain"] as const).map((x) => ({ id: x, label: READ_LABEL[x], sample: <ReadSample kind={x} filled={filled} p={p} /> }))} />
            </Item>
          )}
          {k === "cue" && (
            <Item field="boxes.cue" label="Style" hint="How a cue prints. When it names the scene's own track, only the instruction prints">
              <Choices value={t.boxes.cue} onChange={(v) => set("boxes", { cue: v })} paper={p.paper} options={(["aside", "line", "runin"] as const).map((x) => ({ id: x, label: CUE_LABEL[x], sample: <CueSample kind={x} p={p} /> }))} />
            </Item>
          )}
          {RULED_BOXES.includes(k) ? (
            <LineChoice t={t} p={p} field={`parts.box.${k}.line`} label="Lines" hint="Above and below the box" value={ln} options={["arrows", "folded", "major", "minor", "hairline", "none"] as const} onChange={(v) => setBox(k, { line: v })} />
          ) : (
            <LineChoice t={t} p={p} field={`parts.box.${k}.line`} label="Lines" hint="A line above and below the box" value={ln === "arrows" || ln === "folded" ? "none" : ln} options={["none", "major", "minor", "hairline"] as const} onChange={(v) => setBox(k, { line: v })} />
          )}
        </>
      );
    }
    if (id === "art")
      return (
        <>
          <Item field="page.artEdge" label="Edge" hint="Where the picture meets the text. Each scene gets its own shape, so no two look the same">
            <Choices value={t.page.artEdge} onChange={(v) => set("page", { artEdge: v })} options={(["torn", "deckle", "brush", "straight"] as const).map((x) => ({ id: x, label: EDGE_LABEL[x], sample: <Mini><EdgeSample kind={x} /></Mini> }))} />
          </Item>
          <SwitchItem field="page.artPlaceholders" label="Frame where art is missing" hint="Draws an empty frame for scenes that have no art yet, so you can see where it will go" checked={t.page.artPlaceholders} onChange={(v) => set("page", { artPlaceholders: v })} />
        </>
      );
    if (id === "diagram")
      return (
        <>
          <Item field="boxes.diagram" label="Scenes" hint="How each scene card looks">
            <Choices value={t.boxes.diagram} onChange={(v) => set("boxes", { diagram: v })} paper={p.paper} options={(["filled", "ruled", "outlined", "edge"] as const).map((x) => ({ id: x, label: DIAGRAM_LABEL[x], sample: <FlowSample card={x} arrows={t.boxes.arrows} round={t.boxes.corners === "rounded"} p={p} /> }))} />
          </Item>
          <Item field="boxes.arrows" label="Arrows" hint="How the arrows run from one scene to the next">
            <Choices value={t.boxes.arrows} onChange={(v) => set("boxes", { arrows: v })} paper={p.paper} options={(["curved", "square"] as const).map((x) => ({ id: x, label: x === "curved" ? "Curved" : "Square", sample: <FlowSample card={t.boxes.diagram} arrows={x} round={t.boxes.corners === "rounded"} p={p} /> }))} />
          </Item>
        </>
      );
    const pg = t.page;
    if (id === "cover")
      return (
        <>
          <Item field="page.coverTitle" label="Title" hint="Where the title sits on the cover art">
            <Segmented full value={pg.coverTitle} onChange={(v) => set("page", { coverTitle: v })} options={[{ id: "bottom", label: "Bottom" }, { id: "top", label: "Top" }]} />
          </Item>
          <Item field="page.coverShade" label="Shade" hint="A dark fade over the art, so the title reads on any picture">
            <Segmented full value={pg.coverShade} onChange={(v) => set("page", { coverShade: v })} options={[{ id: "none", label: "None" }, { id: "soft", label: "Soft" }, { id: "strong", label: "Strong" }]} />
          </Item>
          <SwitchItem field="page.coverBrand" label="Logo and name" hint="Your brand at the top of the cover" checked={pg.coverBrand} onChange={(v) => set("page", { coverBrand: v })} />
          <SwitchItem field="page.coverFacts" label="Players, level and length" hint="The facts row under the title" checked={pg.coverFacts} onChange={(v) => set("page", { coverFacts: v })} />
          <LineChoice t={t} p={p} field="parts.cover" label="Line" hint="After the series name and above the facts" value={t.parts.cover} options={roles} onChange={(v) => setPart({ cover: v })} />
        </>
      );
    if (id === "contents")
      return (
        <Item field="page.leaders" label="Leaders" hint="What leads from each chapter to its page number. The title's line follows Chapter titles">
          <Choices paper={p.paper} value={pg.leaders} onChange={(v) => set("page", { leaders: v })} options={(["dots", "line", "none"] as const).map((id) => ({ id, label: id === "dots" ? "Dots" : id === "line" ? "Line" : "None", sample: (
            <span className="absolute inset-x-2.5 top-1/2 flex -translate-y-1/2 items-end gap-1 text-[10px] leading-none" style={{ color: p.ink, fontFamily: fontStack(t.fonts.body) }}>
              <span>Scene</span>
              <span className="mb-[2px] flex-1" style={id === "dots" ? { borderBottom: `1.5px dotted ${p.ink}`, opacity: 0.6 } : id === "line" ? { borderBottom: `1px solid ${p.ink}`, opacity: 0.45 } : undefined} />
              <span>7</span>
            </span>
          ) }))} />
        </Item>
      );
    if (id === "lastPage")
      return (
        <>
          <SwitchItem field="page.signOff" label="Sign-off" hint="Your logo, name and last-page line under the final chapter" checked={pg.signOff} onChange={(v) => set("page", { signOff: v })} />
          {pg.signOff && <LineChoice t={t} p={p} field="parts.lastPage" label="Line" hint="Above your name at the end" value={t.parts.lastPage} options={roles} onChange={(v) => setPart({ lastPage: v })} />}
        </>
      );
    return null;
  }

  // A Blocks section: its shared settings (Boxes), then its blocks.
  const spotRow = spotCtx;
  const list = (
    <div className="-mx-2 flex flex-col">
      {comps(category).map((x) => (
        <button
          key={x.id}
          type="button"
          onClick={() => onSub(x.id)}
          onMouseEnter={() => spotRow(`block:${x.id}`)}
          onMouseLeave={() => spotRow(null)}
          className="flex items-center gap-3 rounded-md px-2 py-2 text-left transition-colors hover:bg-muted [&>svg]:size-[18px] [&>svg]:shrink-0 [&>svg]:text-muted-foreground"
        >
          {x.icon}
          <span className="min-w-0 flex-1">
            <span className="block text-[13px] font-medium">{x.label}</span>
            <span className="block truncate text-[12px] text-muted-foreground">{x.summary(t)}</span>
          </span>
          {x.own?.(t) && <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">Own look</span>}
          <ChevronRight className="size-4 shrink-0 text-muted-foreground/60" />
        </button>
      ))}
    </div>
  );
  return list;
}

/** A small picture of one of the theme's lines (or of a box's arrows), for the choice cards. */
function lineSample(t: Theme, p: ReturnType<typeof palette>, u: string, inset = "inset-x-2") {
  if (u === "stripes" || u === "banded") {
    const stripe = mixHex(p.box, "#e9d9a8", 0.3);
    return (
      <span className={cn("absolute inset-y-2 flex flex-col justify-center", inset)}>
        {[0, 1, 2, 3].map((n) => <i key={n} className="h-[5px]" style={{ background: n % 2 === 0 ? stripe : u === "banded" ? mixHex(p.paper, stripe, 0.4) : "transparent" }} />)}
      </span>
    );
  }
  if (u === "none" || u === "same" || u === "rules") return null;
  if (u === "hook")
    return <i className={cn("absolute top-1/2 h-[5px] -translate-y-[1px]", inset)} style={{ background: p.line, WebkitMask: "url(/manual-assets/edges/divider.svg) center / 100% 100% no-repeat", mask: "url(/manual-assets/edges/divider.svg) center / 100% 100% no-repeat" }} />;
  if (u === "tapered")
    return <i className={cn("absolute top-1/2 h-[3px] -translate-y-1/2", inset)} style={{ background: mixHex(p.accent, "#1c0b06", 0.42), clipPath: "polygon(0 50%, 3% 0, 97% 0, 100% 50%, 97% 100%, 3% 100%)" }} />;
  if (u === "folded")
    return (
      <span className={cn("absolute top-1/2 h-[18px] -translate-y-1/2", inset)}>
        <i className="absolute inset-x-0 top-[4px] bottom-[4px]" style={{ background: p.box }} />
        <i className="absolute inset-x-0 top-[4px] h-[2px]" style={{ background: p.accent }} />
        <i className="absolute inset-x-0 bottom-[4px] h-[2px]" style={{ background: p.accent }} />
        {(["top-0 left-[2px]", "top-0 right-[2px]", "bottom-0 left-[2px]", "bottom-0 right-[2px]"] as const).map((pos, n) => (
          <i key={pos} className={cn("absolute size-[4px]", pos)} style={{ background: p.accent, clipPath: ["polygon(100% 0, 100% 100%, 0 100%)", "polygon(0 0, 100% 100%, 0 100%)", "polygon(0 0, 100% 0, 100% 100%)", "polygon(0 0, 100% 0, 0 100%)"][n] }} />
        ))}
      </span>
    );
  if (u === "arrows")
    return <i className={cn("absolute top-1/2 h-[6px] -translate-y-1/2", inset)} style={{ background: p.ink, clipPath: "polygon(0 50%, 5px 0, 5px calc(50% - .5px), calc(100% - 5px) calc(50% - .5px), calc(100% - 5px) 0, 100% 50%, calc(100% - 5px) 100%, calc(100% - 5px) calc(50% + .5px), 5px calc(50% + .5px), 5px 100%)" }} />;
  return <i className={cn("absolute top-1/2 -translate-y-1/2", inset)} style={{ height: Math.round(12 * ROLE_WEIGHT[t.lines[u as LineRole].weight]), background: roleBg(t, p, u as LineRole) }} />;
}

/** Pick a line for a component: some of None, Major, Minor, Hairline, and the component's own extra kinds. */
function LineChoice<T extends string>({ t, p, field, label, hint, value, options, labels, onChange }: { t: Theme; p: ReturnType<typeof palette>; field: string; label: string; hint: string; value: T; options: readonly T[]; labels?: Partial<Record<T, string>>; onChange: (v: T) => void }) {
  return (
    <Item field={field} label={label} hint={hint}>
      <Choices value={value} onChange={onChange} paper={p.paper} options={options.map((id) => ({ id, label: labels?.[id] ?? USE_LABEL[id as keyof typeof USE_LABEL] ?? id, sample: lineSample(t, p, id) }))} />
    </Item>
  );
}

const WEIGHT_LABEL = { thin: "Thin", regular: "Regular", bold: "Bold" } as const;
const COLOUR_LABEL = { accent: "Accent", head: "Heading", ink: "Text", faded: "Faded" } as const;

/** Lines: the three lines as short rows, each drawn under a sample of where it goes. Click one to change it. */
function LinesPanel({ t, p, onRole, onWorn }: { t: Theme; p: ReturnType<typeof palette>; onRole: (r: LineRole, patch: Partial<RoleLine>) => void; onWorn: (v: boolean) => void }) {
  const [open, setOpen] = React.useState<LineRole | null>(null);
  const spot = React.useContext(SpotContext);
  const used = (r: LineRole) => {
    const names = COMPONENTS.filter((c) => c.fields.some((f) => f.startsWith("parts.") && getIn(t, f) === r)).map((c) => c.label);
    const boxes = BOX_IDS.filter((b) => t.parts.box[b].line === r).length;
    if (boxes) names.push(boxes === 1 ? "1 box" : `${boxes} boxes`);
    return names.length ? names.join(", ") : "Not used yet";
  };
  const head = mixHex(p.accent, "#1c0b06", 0.42);
  const sample = (r: LineRole) => {
    const h = Math.round(12 * ROLE_WEIGHT[t.lines[r].weight]);
    const text = r === "major" ? "Chapter" : r === "minor" ? "Section" : "Walker · 13 HP";
    return (
      <span className="absolute inset-x-3 top-1/2 -translate-y-1/2">
        <span
          className="block truncate leading-none"
          style={r === "hairline" ? { font: `400 11px/1 ${fontStack(t.fonts.body)}`, color: p.ink } : { font: `700 ${r === "major" ? 17 : 13}px/1 ${fontStack(t.fonts.display)}`, textTransform: "uppercase", color: head }}
        >
          {text}
        </span>
        <span className="mt-0.5 block" style={{ height: h, background: roleBg(t, p, r) }} />
      </span>
    );
  };
  return (
    <>
      <p className="text-[12.5px] leading-snug text-muted-foreground">Three lines, from bold to quiet. Each block picks one of them, or none.</p>
      <div className="flex flex-col gap-2">
        {LINE_ROLES.map((r) => {
          const L = t.lines[r];
          const on = open === r;
          return (
            <div key={r} data-field={`lines.${r}.look`} onMouseEnter={() => spot(`lines.${r}.look`)} onMouseLeave={() => spot(null)} className={cn("theme-field overflow-hidden rounded-lg border transition-colors", on ? "border-foreground/30" : "border-border")}>
              <button type="button" aria-expanded={on} onClick={() => setOpen(on ? null : r)} className="flex w-full items-center gap-3 p-2 text-left hover:bg-muted/50">
                <span className="relative h-12 w-28 shrink-0 overflow-hidden rounded-md shadow-[inset_0_0_0_1px_var(--border)]" style={{ background: p.paper }}>
                  {sample(r)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[13px] font-medium">{USE_LABEL[r]}</span>
                  <span className="block truncate text-[12px] text-muted-foreground">
                    {[LINE_LOOKS.find((l) => l.id === L.look)?.label ?? "Custom", WEIGHT_LABEL[L.weight], COLOUR_LABEL[L.colour]].join(" · ")}
                  </span>
                  <span className="block truncate text-[12px] text-muted-foreground/80">{used(r)}</span>
                </span>
                <ChevronDown className={cn("size-4 shrink-0 text-muted-foreground transition-transform", on && "rotate-180")} />
              </button>
              {on && (
                <div className="space-y-3 border-t border-border px-3 pb-3 pt-3">
                  <div>
                    <p className="mb-1.5 text-[12.5px]">Look</p>
                    <div role="radiogroup" className="grid grid-cols-7 gap-1">
                      {LINE_LOOKS.map((l) => (
                        <Tip key={l.id} label={l.label} side="top" className="block">
                          <button
                            type="button"
                            role="radio"
                            aria-checked={L.look === l.id}
                            aria-label={l.label}
                            onClick={() => onRole(r, { look: l.id })}
                            className={cn("relative block h-8 w-full rounded-md border transition-colors", L.look === l.id ? "border-foreground/70" : "border-border hover:border-foreground/30")}
                            style={{ background: p.paper }}
                          >
                            <i className="absolute inset-x-1.5 top-1/2 -translate-y-1/2" style={{ height: Math.round(10 * ROLE_WEIGHT[L.weight]), background: roleBg(t, p, r, l.id) }} />
                          </button>
                        </Tip>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="mb-1.5 text-[12.5px]">Weight</p>
                    <Choices paper={p.paper} value={L.weight} onChange={(v) => onRole(r, { weight: v })} options={(["thin", "regular", "bold"] as const).map((id) => ({ id, label: WEIGHT_LABEL[id], sample: <i className="absolute inset-x-3 top-1/2 -translate-y-1/2" style={{ height: Math.round(10 * ROLE_WEIGHT[id]), background: roleBg(t, p, r, L.look) }} /> }))} />
                  </div>
                  <div>
                    <p className="mb-1.5 text-[12.5px]">Colour</p>
                    <Segmented full value={L.colour} onChange={(v) => onRole(r, { colour: v })} options={(["accent", "head", "ink", "faded"] as const).map((id) => ({ id, label: COLOUR_LABEL[id] }))} />
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
      <SwitchItem field="ornaments.worn" label="Worn ink" hint="Small gaps in the ink, like an old printed page" checked={t.ornaments.worn} onChange={onWorn} />
    </>
  );
}

/** One of the theme's lines as a CSS background, for samples (look: try another look in this line's weight and colour). */
function roleBg(t: Theme, p: ReturnType<typeof palette>, r: LineRole, look?: string) {
  const L = t.lines[r];
  const lk = LINE_LOOKS.find((x) => x.id === (look ?? L.look)) ?? LINE_LOOKS[0];
  const head = mixHex(p.accent, "#1c0b06", 0.42);
  const col = L.colour === "accent" ? p.accent : L.colour === "head" ? head : L.colour === "ink" ? p.ink : mixHex(head, p.paper, 0.45);
  return `${svgUrl(handRuleSvg({ line: lk.line, ends: "none", mark: "none" }, col, p.paper, 40, { hand: lk.hand, worn: t.ornaments.worn, seed: 3 }).replace("<svg ", "<svg preserveAspectRatio='none' "))} center / 100% 100% no-repeat`;
}

/** A tiny read-aloud box: a label line, an icon, or an accent edge, over three italic text lines. */
/** A two-line cue, drawn in each style. */
function CueSample({ kind, p }: { kind: Theme["boxes"]["cue"]; p: { ink: string; accent: string } }) {
  const bar = (w: string, c: string, h = 2) => <span style={{ display: "inline-block", width: w, height: h, background: c, borderRadius: 1, verticalAlign: "middle" }} />;
  const grey = `color-mix(in srgb, ${p.ink} 45%, transparent)`;
  return (
    <span className="absolute inset-x-3 top-1/2 flex -translate-y-1/2 flex-col gap-[5px] pt-2 leading-none">
      {kind === "line" ? (
        <>
          <span className="flex h-[6px] items-center gap-1">{bar("8px", p.accent, 6)}{bar("34%", p.accent, 3)}</span>
          <span className="flex h-[6px] items-center">{bar("100%", p.ink)}</span>
        </>
      ) : kind === "runin" ? (
        <>
          <span className="flex h-[6px] items-center gap-1">{bar("30%", p.accent, 3)}{bar("66%", p.ink)}</span>
          <span className="flex h-[6px] items-center">{bar("70%", p.ink)}</span>
        </>
      ) : (
        <>
          <span className="flex h-[6px] items-center">{bar("100%", grey)}</span>
          <span className="flex h-[6px] items-center">{bar("62%", grey)}</span>
        </>
      )}
    </span>
  );
}

function ReadSample({ kind, filled, p }: { kind: Theme["boxes"]["readAloud"]; filled: boolean; p: { ink: string; accent: string; box: string } }) {
  const edge = kind === "edge";
  const x0 = kind === "icon" ? 17 : edge ? 13 : 11;
  return (
    <svg viewBox="0 0 80 34" className="absolute inset-0 size-full">
      {!edge && filled && <rect x={6} y={4} width={68} height={26} fill={p.box} />}
      {!edge && !filled && <rect x={6} y={4} width={68} height={26} fill="none" stroke={p.ink} strokeOpacity={0.35} strokeWidth={0.5} />}
      {edge && <rect x={8} y={5} width={1.6} height={24} fill={p.accent} />}
      {(kind === "label" || edge) && <rect x={x0} y={8} width={18} height={2.2} fill={p.accent} />}
      {kind === "icon" && <circle cx={11.5} cy={10} r={2.6} fill="none" stroke={p.accent} strokeWidth={1.1} />}
      {[kind === "label" || edge ? 14 : 9, kind === "label" || edge ? 19 : 14, kind === "label" || edge ? 24 : 19].map((y, i) => (
        <rect key={y} x={x0} y={y} width={i === 2 ? 30 : 52 - (x0 - 11)} height={1.6} fill={p.ink} opacity={0.45} transform={`skewX(-12) translate(${y * 0.21} 0)`} />
      ))}
    </svg>
  );
}

/** A tiny scene diagram: one card on top, two below, joined by arrows. */
function FlowSample({ card, arrows, round, p }: { card: Theme["boxes"]["diagram"]; arrows: Theme["boxes"]["arrows"]; round: boolean; p: { ink: string; accent: string; box: string; card: string } }) {
  const box = (x: number, y: number) => {
    const fill = card === "outlined" || card === "ruled" ? "none" : p.card;
    return (
      <g key={`${x}-${y}`}>
        <rect x={x} y={y} width={22} height={9} rx={round && card !== "ruled" ? 1.6 : 0} fill={fill} stroke={card === "outlined" ? p.accent : "none"} strokeOpacity={0.6} strokeWidth={0.6} />
        {card === "ruled" && <path d={`M${x} ${y}h22M${x} ${y + 9}h22`} stroke={p.accent} strokeOpacity={0.6} strokeWidth={0.6} />}
        {card === "edge" && <rect x={x} y={y} width={1.6} height={9} fill={p.accent} />}
        <rect x={x + 4} y={y + 3.6} width={10} height={1.6} fill={p.ink} opacity={0.5} />
      </g>
    );
  };
  const path = (x1: number, x2: number) => (arrows === "curved" ? `M${x1} 13 C${x1} 17, ${x2} 17, ${x2} 21` : `M${x1} 13 V17 H${x2} V21`);
  return (
    <svg viewBox="0 0 80 34" className="absolute inset-0 size-full">
      <path d={path(40, 22)} fill="none" stroke={p.ink} strokeWidth={0.6} opacity={0.7} />
      <path d={path(40, 58)} fill="none" stroke={p.ink} strokeWidth={0.6} opacity={0.7} />
      {box(29, 4)}
      {box(11, 21)}
      {box(47, 21)}
    </svg>
  );
}



/* ---------- layout ---------- */

/** A setting: label and hint above a full-width control. Hovering it marks what it changes on the pages. */
/** The setting a control sits in, so picture tiles can mark the default choice. */
const FieldContext = React.createContext<string | null>(null);

function Item({ field, label, hint, children }: { field: string; label: string; hint: string; children: React.ReactNode }) {
  const spot = React.useContext(SpotContext);
  return (
    <div data-field={field} onMouseEnter={() => spot(field)} onMouseLeave={() => spot(null)} className="theme-field -mx-2 rounded-md px-2 py-1 transition-colors">
      <Tip label={hint} side="top">
        <span className="text-[13px]">{label}</span>
      </Tip>
      <div className="mt-1.5">
        <FieldContext.Provider value={field}>{children}</FieldContext.Provider>
      </div>
    </div>
  );
}

/** An on/off setting: label and hint with the switch on the right. */
/** Where a block's icon sits and its colour, as picture tiles drawn in the theme's colours. */
function IconLook({ t, p, k, setPart }: { t: Theme; p: ReturnType<typeof palette>; k: IconTarget; setPart: (patch: Partial<Theme["parts"]>) => void }) {
  const colourOf = { accent: p.accent, head: mixHex(p.accent, "#1c0b06", 0.42), ink: p.ink, faded: p.muted } as const;
  const col = colourOf[t.parts.iconColour[k]];
  // The tiles preview the block's own icon (a music note for the cue, a bulb for a tip, ...).
  const Glyph = ({ statblock: Skull, item: Gem, spell: WandSparkles, quickstats: Swords, scale: Users, tip: Lightbulb, cue: Music, ruleBox: BookMarked, secrets: KeyRound, rewards: Star, handout: ScrollText } as const)[k];
  const glyph = (c: string, size = 14) => <Glyph style={{ color: c, width: size, height: size }} strokeWidth={2.4} className="shrink-0" />;
  const name = <i className="block h-[3px] w-10 rounded-full" style={{ background: p.accent, opacity: 0.8 }} />;
  return (
    <>
      {PLACEABLE_ICONS.includes(k) && (
        <Item field={`parts.iconPlace.${k}`} label="Icon place" hint="Before the name, or at the right edge">
          <Choices paper={p.paper} value={t.parts.iconPlace[k]} onChange={(v) => setPart({ iconPlace: { ...t.parts.iconPlace, [k]: v } })} options={(["before", "right"] as const).map((id) => ({ id, label: id === "before" ? "Before name" : "Right", sample: (
            <span className={cn("absolute inset-x-3 top-1/2 flex -translate-y-1/2 items-center gap-1.5", id === "right" && "justify-between")}>
              {id === "before" && glyph(col)}
              {name}
              {id === "right" && glyph(col, 18)}
            </span>
          ) }))} />
        </Item>
      )}
      <Item field={`parts.iconColour.${k}`} label="Icon colour" hint="One of the theme's colours">
        <Choices paper={p.paper} value={t.parts.iconColour[k]} onChange={(v) => setPart({ iconColour: { ...t.parts.iconColour, [k]: v } })} options={ICON_COLOURS.map((id) => ({ id, label: COLOUR_LABEL[id], sample: <span className="absolute inset-0 flex items-center justify-center">{glyph(colourOf[id], 18)}</span> }))} />
      </Item>
    </>
  );
}

/** Block id → the Insert item it comes from (same one-line description), or how to write it, plus one tip. */
/** What each block is for, in one line: the Insert item's own one-liner, or ours for blocks that have none. */
const BLOCK_DOCS: Record<string, { insert?: string; what?: string }> = {
  chapterTitle: { what: "The big title that opens a chapter" },
  sectionTitle: { what: "A heading inside a chapter" },
  smallHeading: { what: "A small heading inside a section" },
  divider: { insert: "divider" },
  table: { insert: "table" },
  image: { insert: "image" },
  readAloud: { insert: "read-aloud" },
  tip: { insert: "tip" },
  sidebar: { insert: "sidebar" },
  ruleBox: { insert: "rule" },
  cue: { insert: "cue" },
  secrets: { insert: "secrets" },
  scale: { insert: "scale" },
  rewards: { insert: "rewards" },
  statblock: { insert: "blank" },
  quickstats: { insert: "quickstats" },
  npc: { insert: "npc" },
  location: { insert: "location" },
  item: { insert: "item" },
  spell: { insert: "spell" },
  handout: { insert: "handout" },
  sceneTitle: { what: "The title that opens a scene" },
  sceneFacts: { insert: "scene" },
  art: { what: "The picture above or under a scene" },
  diagram: { what: "How the scenes lead into each other" },
  sceneList: { insert: "evening" },
  map: { insert: "map" },
};

/** What a block is for, in one line. */
function BlockDoc({ id }: { id: string }) {
  const d = BLOCK_DOCS[id];
  const text = d?.what ?? (d?.insert ? [...BLOCKS, ...CREATURES].find((b) => b.id === d.insert)?.hint : undefined);
  if (!text) return null;
  return <p className="rounded-lg bg-muted/60 px-3 py-2.5 text-[12.5px] leading-snug">{text}.</p>;
}

function SwitchItem({ field, label, hint, checked, onChange }: { field: string; label: string; hint: string; checked: boolean; onChange: (v: boolean) => void }) {
  const spot = React.useContext(SpotContext);
  return (
    <label
      data-field={field}
      onMouseEnter={() => spot(field)}
      onMouseLeave={() => spot(null)}
      className="theme-field -mx-2 flex min-h-8 cursor-pointer items-center gap-3 rounded-md px-2 py-1 transition-colors"
    >
      <span className="min-w-0 flex-1">
        <Tip label={hint} side="top">
          <span className="text-[13px]">{label}</span>
        </Tip>
      </span>
      <Switch checked={checked} onChange={onChange} label={label} />
    </label>
  );
}


/** A small page-shaped sample for the choice cards. */
const Mini = ({ children }: { children: React.ReactNode }) => <i className="absolute inset-x-3 inset-y-1.5 rounded-[2px] bg-background text-foreground shadow-[0_0_0_1px_var(--border)]">{children}</i>;

/** A strip of art cut off by the edge kind, for the Art edge choices. */
const EdgeSample = ({ kind }: { kind: string }) => {
  const mask = kind === "straight" ? undefined : `url(/manual-assets/edges/${kind}-1.svg)`;
  return (
    <i
      className="absolute inset-x-0 top-0 h-[85%] rounded-t-[2px] bg-current opacity-60"
      style={{ maskImage: mask, WebkitMaskImage: mask, maskSize: "100% 100%", WebkitMaskSize: "100% 100%", height: kind === "straight" ? "55%" : undefined }}
    />
  );
};

/** Pick one, each choice drawn as a small sample with its name under it. */
function Choices<T extends string>({ value, onChange, options, paper, accent, columns }: { value: T; onChange: (v: T) => void; options: { id: T; label: string; tip?: string; sample: React.ReactNode }[]; paper?: string; accent?: string; columns?: number }) {
  const field = React.useContext(FieldContext);
  const def = field ? getIn(DEFAULT_THEME as Theme, field) : undefined;
  return (
    <div role="radiogroup" className="grid gap-2" style={{ gridTemplateColumns: `repeat(${columns ?? options.length}, minmax(0, 1fr))`, ["--sample-accent" as string]: accent }}>
      {options.map((o) => {
        const on = value === o.id;
        const card = (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(o.id)}
            className={cn("w-full overflow-hidden rounded-md border text-center transition-colors", on ? "border-foreground/70" : "border-border hover:border-foreground/30")}
          >
            <span className={cn("relative block bg-muted", columns ? "h-14" : "h-10")} style={paper ? { background: paper } : undefined}>
              {o.sample}
              {def !== undefined && String(def) === o.id && <span className="absolute right-1 top-0.5 text-[9px] leading-none text-muted-foreground">Default</span>}
            </span>
            <span className={cn("block px-1 pb-1 pt-0.5 text-[12px]", on ? "font-medium text-foreground" : "text-muted-foreground")}>{o.label}</span>
          </button>
        );
        return o.tip ? (
          <Tip key={o.id} label={o.tip} side="top" className="block">
            {card}
          </Tip>
        ) : (
          card
        );
      })}
    </div>
  );
}

/** A patch of a paper texture, multiplied over the paper colour like on the pages. */
const SAMPLE: Record<string, string> = {
  aged: "url(/manual-assets/textures/paper-2r.jpg) 70% 0 / 300% auto no-repeat",
  mottled: "url(/manual-assets/textures/mottled.svg) 0 0 / 260% auto no-repeat",
  speckled: "url(/manual-assets/textures/speckled.svg) 0 0 / 110px repeat",
  linen: "url(/manual-assets/textures/linen.svg) 0 0 / 48px repeat",
};
const TextureSample = ({ id, kind, paper }: { id: string; kind?: string; paper?: string }) => {
  const bg = kind === undefined ? SAMPLE[id] : surfaceOf(id as Exclude<Material, "paper">, kindOf(id as Material, kind), "/manual-assets/textures", "#000000", "px");
  return (
    <i className="absolute inset-0" style={{ background: paper }}>
      {bg && <i className="absolute inset-0 mix-blend-multiply" style={{ background: bg }} />}
    </i>
  );
};

/* ---------- controls ---------- */

const HEX = /^#[0-9a-f]{6}$/i;

/** The one colour control: a swatch and its name or code; it opens a picker with suggestions and a hex field. */
function ColorField({ label, value, presets, onChange }: { label: string; value: string; presets: { label: string; hex: string }[]; onChange: (v: string) => void }) {
  const [text, setText] = React.useState(value);
  React.useEffect(() => setText(value), [value]); // eslint-disable-line react-hooks/set-state-in-effect
  const name = presets.find((x) => x.hex === value)?.label;
  return (
    <Popover
      width={256}
      className="w-full"
      trigger={({ open, toggle }) => (
        <button
          type="button"
          aria-expanded={open}
          onClick={toggle}
          className="flex h-9 w-full items-center gap-2.5 rounded-lg border border-input bg-background pl-1.5 pr-2.5 text-left shadow-[0_1px_1px_rgb(0_0_0/0.04)] hover:bg-muted/50"
        >
          <span className="size-6 shrink-0 rounded-md shadow-[inset_0_0_0_1px_rgb(0_0_0/0.15)]" style={{ background: value }} />
          <span className="flex-1 truncate text-[13px]">{name ?? "Custom"}</span>
          <span className="font-mono text-[12px] uppercase text-muted-foreground">{value}</span>
          <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
        </button>
      )}
    >
      {() => (
        <div className="p-1.5">
          <div className="flex flex-wrap gap-1.5">
            {presets.map((x) => (
              <Tip key={x.hex} label={x.label}>
                <button
                  type="button"
                  aria-label={x.label}
                  aria-pressed={x.hex === value}
                  onClick={() => onChange(x.hex)}
                  className={cn("grid size-7 place-items-center rounded-md shadow-[inset_0_0_0_1px_rgb(0_0_0/0.15)] ring-offset-2 ring-offset-popover", x.hex === value && "ring-2 ring-foreground")}
                  style={{ background: x.hex }}
                >
                  {x.hex === value && <Check className={cn("size-3.5", contrast(x.hex, "#000000") > 8 ? "text-black" : "text-white")} />}
                </button>
              </Tip>
            ))}
          </div>
          <div className="theme-picker mt-3">
            <HexColorPicker color={value} onChange={(v) => onChange(v.toLowerCase())} />
          </div>
          <div className="mt-3 flex h-8 items-center gap-2 rounded-lg border border-input bg-background px-2.5">
            <span className="text-[12px] text-muted-foreground">Hex</span>
            <input
              value={text}
              aria-label={`${label} hex code`}
              onChange={(e) => {
                const v = e.target.value.startsWith("#") ? e.target.value : `#${e.target.value}`;
                setText(v);
                if (HEX.test(v)) onChange(v.toLowerCase());
              }}
              onBlur={() => setText(value)}
              spellCheck={false}
              className="w-full min-w-0 bg-transparent font-mono text-[12.5px] uppercase outline-none"
            />
          </div>
        </div>
      )}
    </Popover>
  );
}

/** Font menu: every font shown in its own letters, the ones made for this role first. */
function FontPicker({ role, value, onChange }: { role: FontRole; value: string; onChange: (v: string) => void }) {
  const suited = FONTS.filter((f) => f.roles.includes(role));
  const other = FONTS.filter((f) => !f.roles.includes(role));
  const item = (f: (typeof FONTS)[number], close: () => void) => (
    <button
      key={f.id}
      type="button"
      onClick={() => (onChange(f.id), close())}
      className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[15px] hover:bg-muted"
      style={{ fontFamily: fontStack(f.id) }}
    >
      <span className="flex-1 truncate">{f.family}</span>
      {f.id === value && <Check className="size-4 shrink-0" />}
    </button>
  );
  return (
    <Popover
      width={280}
      className="w-full"
      trigger={({ open, toggle }) => (
        <button
          type="button"
          aria-expanded={open}
          onClick={toggle}
          className="flex h-9 w-full items-center gap-2 rounded-lg border border-input bg-background px-2.5 text-left shadow-[0_1px_1px_rgb(0_0_0/0.04)] hover:bg-muted/50"
        >
          <span className="flex-1 truncate text-[15px]" style={{ fontFamily: fontStack(value) }}>
            {fontById(value).family}
          </span>
          <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
        </button>
      )}
    >
      {(close) => (
        <div className="max-h-[360px] overflow-y-auto">
          <p className="px-2 pb-1 pt-1.5 text-[12px] font-medium text-muted-foreground">Suggested</p>
          {suited.map((f) => item(f, close))}
          <p className="px-2 pb-1 pt-2.5 text-[12px] font-medium text-muted-foreground">Other fonts</p>
          {other.map((f) => item(f, close))}
        </div>
      )}
    </Popover>
  );
}

const MAX_LOGO = 200_000;

/** The built-in raven, no logo, or an uploaded image (kept in the theme file as a data URL). */
function LogoPicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const file = React.useRef<HTMLInputElement>(null);
  const [error, setError] = React.useState("");
  const custom = value !== "raven" && value !== "none";
  const upload = (f?: File) => {
    if (!f) return;
    if (f.size > MAX_LOGO) return setError("Use an image under 200 KB (an SVG is best).");
    setError("");
    const r = new FileReader();
    r.onload = () => onChange(String(r.result));
    r.readAsDataURL(f);
  };
  return (
    <div>
      <Segmented
        full
        value={custom ? "image" : value}
        onChange={(v) => (v === "image" ? file.current?.click() : onChange(v))}
        options={[
          { id: "raven", label: "Raven" },
          { id: "none", label: "None" },
          { id: "image", label: custom ? "Replace image" : "Upload", icon: <ImageUp /> },
        ]}
      />
      {custom && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={value} alt="Logo" className="mt-2 h-12 max-w-full rounded-md border border-border object-contain p-1" />
      )}
      <input ref={file} type="file" accept="image/svg+xml,image/png,image/jpeg,image/webp" hidden onChange={(e) => (upload(e.target.files?.[0]), (e.target.value = ""))} />
      {error && <p className="mt-1 text-[12px] text-primary">{error}</p>}
    </div>
  );
}

/** How a surface looks, as inline styles for samples. */
function surfaceStyle(t: Theme, p: ReturnType<typeof palette>, S: Surface, radius = 4): React.CSSProperties {
  return {
    background: S.fill === "none" ? "transparent" : S.fill === "faint" ? mixHex(p.box, p.paper, 0.55) : S.fill === "light" ? p.box : mixHex(p.box, p.ink, 0.1),
    boxShadow: S.border === "thin" ? `inset 0 0 0 1px ${p.line}` : S.border === "regular" ? `inset 0 0 0 2px ${p.line}` : undefined,
    border: S.border === "dashed" ? `1px dashed ${p.line}` : undefined,
    borderRadius: S.corners === "rounded" ? radius : 0,
  };
}

const FILL_NAME = { none: "None", faint: "Faint", light: "Tint", strong: "Shade" } as const;
const BORDER_NAME = { none: "None", thin: "Thin", regular: "Thick", dashed: "Dashed" } as const;
const FILL_TEXT = { none: "No fill", faint: "Faint", light: "Tint", strong: "Shade" } as const;
const BORDER_TEXT = { none: "No border", thin: "Thin border", regular: "Thick border", dashed: "Dashed border" } as const;
const SURFACE_HINT: Record<SurfaceId, string> = { panel: "A tinted box", frame: "A box drawn round the text", quiet: "Set apart by space only" };

/** Surfaces: the three kinds of box as short rows with a sample. Click one to change it. */
function SurfacesPanel({ t, p, onSurface }: { t: Theme; p: ReturnType<typeof palette>; onSurface: (x: SurfaceId, patch: Partial<Surface>) => void }) {
  const [open, setOpen] = React.useState<SurfaceId | null>(null);
  const spot = React.useContext(SpotContext);
  const used = (x: SurfaceId) => {
    const names = SURFACE_TARGETS.filter((k) => t.parts.surface[k] === x).map((k) => componentById(k)?.label ?? k);
    return names.length ? names.join(", ") : "Not used yet";
  };
  const text = (w: string) => <i className="block h-[2px] rounded-full" style={{ width: w, background: p.ink, opacity: 0.32 }} />;
  // A small box drawn with one option changed, so each choice shows what it does.
  const mini = (S2: Surface) => (
    <span className="absolute inset-x-3 inset-y-1.5 flex flex-col justify-center gap-[3px] px-1.5" style={surfaceStyle(t, p, S2, 4)}>
      {text("85%")}
      {text("60%")}
    </span>
  );
  return (
    <>
      <p className="text-[12.5px] leading-snug text-muted-foreground">Three kinds of box. Each box and card picks one of them, or none.</p>
      <div className="flex flex-col gap-2">
        {SURFACE_IDS.map((x) => {
          const S = t.surfaces[x];
          const on = open === x;
          return (
            <div key={x} data-field={`surfaces.${x}.fill`} onMouseEnter={() => spot(`surfaces.${x}.fill`)} onMouseLeave={() => spot(null)} className={cn("theme-field overflow-hidden rounded-lg border transition-colors", on ? "border-foreground/30" : "border-border")}>
              <button type="button" aria-expanded={on} onClick={() => setOpen(on ? null : x)} className="flex w-full items-center gap-3 p-2 text-left hover:bg-muted/50">
                <span className="relative h-12 w-28 shrink-0 overflow-hidden rounded-md p-2 shadow-[inset_0_0_0_1px_var(--border)]" style={{ background: p.paper }}>
                  <span className="flex h-full flex-col justify-center gap-[3px] px-1.5" style={surfaceStyle(t, p, S, 3)}>
                    <i className="block h-[2px] w-2/5 rounded-full" style={{ background: p.accent }} />
                    {text("90%")}
                    {text("65%")}
                  </span>
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[13px] font-medium">{SURFACE_LABEL[x]}</span>
                  <span className="block truncate text-[12px] text-muted-foreground">{[FILL_TEXT[S.fill], BORDER_TEXT[S.border], S.corners === "rounded" ? "Rounded" : "", S.grain && S.fill !== "none" ? "Grain" : ""].filter(Boolean).join(" · ")}</span>
                  <span className="block truncate text-[12px] text-muted-foreground/80">{used(x)}</span>
                </span>
                <ChevronDown className={cn("size-4 shrink-0 text-muted-foreground transition-transform", on && "rotate-180")} />
              </button>
              {on && (
                <div className="space-y-3 border-t border-border px-3 pb-3 pt-3">
                  <p className="text-[12px] text-muted-foreground">{SURFACE_HINT[x]}</p>
                  <div>
                    <p className="mb-1.5 text-[12.5px]">Fill</p>
                    <Choices paper={p.paper} value={S.fill} onChange={(v) => onSurface(x, { fill: v })} options={(["none", "faint", "light", "strong"] as const).map((id) => ({ id, label: FILL_NAME[id], sample: mini({ ...S, fill: id }) }))} />
                  </div>
                  <div>
                    <p className="mb-1.5 text-[12.5px]">Border</p>
                    <Choices paper={p.paper} value={S.border} onChange={(v) => onSurface(x, { border: v })} options={(["none", "thin", "regular", "dashed"] as const).map((id) => ({ id, label: BORDER_NAME[id], sample: mini({ ...S, border: id }) }))} />
                  </div>
                  <div>
                    <p className="mb-1.5 text-[12.5px]">Corners</p>
                    <Choices paper={p.paper} value={S.corners} onChange={(v) => onSurface(x, { corners: v })} options={(["square", "rounded"] as const).map((id) => ({ id, label: id === "square" ? "Square" : "Rounded", sample: mini({ ...S, corners: id }) }))} />
                  </div>
                  {S.fill !== "none" && (
                    <div className="flex items-center justify-between">
                      <span className="text-[12.5px]">Grain</span>
                      <Switch checked={S.grain} onChange={(v) => onSurface(x, { grain: v })} label="Grain" />
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}

/** Tile picture: the initial beside 2 or 3 lines of text, then a full-width line under it. */
function DropCapSample({ lines, ink, accent, font }: { lines: number; ink: string; accent: string; font: string }) {
  const bar = (w: string) => <span className="block h-[2px] rounded-full opacity-40" style={{ width: w, background: ink }} />;
  return (
    <span className="absolute inset-0 flex items-center justify-center">
      <span className="flex w-16 flex-col gap-[5px]">
        <span className="flex gap-1">
          <span className="leading-none" style={{ fontFamily: font, color: accent, fontSize: lines === 3 ? 25 : 16, marginTop: -1 }}>T</span>
          <span className="flex flex-1 flex-col justify-start gap-[5px] pt-[2px]">{Array.from({ length: lines }, (_, i) => <span key={i}>{bar("100%")}</span>)}</span>
        </span>
        {bar("100%")}
      </span>
    </span>
  );
}
