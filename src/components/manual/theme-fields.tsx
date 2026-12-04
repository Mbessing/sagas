"use client";

import * as React from "react";
import { HexColorPicker } from "react-colorful";
import { AlertTriangle, BookOpen, Layers, Check, ChevronDown, Heading, Image as ImageIcon, ImageUp, Palette, PenTool, Signature, SquareDashed, Type, Workflow } from "lucide-react";
import { cn } from "@/lib/utils";
import { BOX_RULES, DIVIDERS, type Divider, DEFAULT_THEME, KINDS, MATERIALS, TEXTURES, kindOf, type Material, ORNAMENT_GROUPS, PAPERS, contrast, mixHex, palette, type BoxRules, type Theme, type ThemeGroup } from "@/lib/manual/themes";
import { ACCENTS } from "@/lib/manual/types";
import { FONTS, fontById, fontStack, type FontRole } from "@/lib/manual/fonts";
import { surfaceOf } from "@/lib/manual/theme-css";
import { LINE_LOOKS, handRuleSvg, lookOf, svgUrl, type Hand, type LineLook } from "@/lib/manual/ornaments";
import { Popover, Segmented, Switch, TextInput, Tip } from "./ui";

/** Where a section sits in the guide. */
export type SectionId = "colour" | "background" | "type" | "lines" | "headings" | "boxes" | "art" | "diagram" | "pages" | "brand";

type Section = { id: SectionId; part: "Foundations" | "Components" | "Brand"; label: string; hint: string; icon: React.ReactNode; fields: string[]; summary: (t: Theme) => string };

const EDGE_LABEL = { torn: "Torn", deckle: "Deckle", brush: "Brush", straight: "Straight" } as const;
const DIAGRAM_LABEL = { filled: "Panel", ruled: "Ruled", outlined: "Outlined", edge: "Accent edge" } as const;
const READ_LABEL = { label: "Label", icon: "Icon", edge: "Edge", plain: "Plain" } as const;
const RULE_LABEL = { arrows: "Arrows", plain: "Plain", line: "Theme line", none: "None" } as const;
const DIVIDER_LABEL = { hook: "Hook", line: "Theme line", plain: "Plain", space: "Space" } as const;

/**
 * The Themes page as a small design guide: the foundations every page is built from, then the elements made of
 * them, then the brand. Every setting lives in exactly one section ("<group>.<setting>" paths into the theme file).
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
    fields: ["fonts.display", "fonts.body", "page.dropcap", "fonts.initial", "fonts.logo"],
    summary: (t) => [...new Set([t.fonts.display, t.fonts.body])].map((f) => fontById(f).family).join(" · "),
  },
  {
    id: "lines",
    part: "Foundations",
    label: "Lines",
    hint: "The one drawn line the whole book uses. Each component chooses whether it draws it",
    icon: <PenTool />,
    fields: ["ornaments.line", "ornaments.hand", "ornaments.worn", "ornaments.ends", "ornaments.mark", "ornaments.set"],
    summary: (t) => (lookOf(t.ornaments.line, t.ornaments.hand)?.label ?? "Custom") + (t.ornaments.worn && t.ornaments.line !== "none" ? " · Worn" : ""),
  },
  {
    id: "headings",
    part: "Components",
    label: "Headings",
    hint: "Chapter and scene titles, and the dividers between entries",
    icon: <Heading />,
    fields: ["ornaments.headings", "ornaments.sceneLine", "ornaments.divider"],
    summary: (t) => `${t.ornaments.off.includes("headings") ? "Plain rule" : "Theme line"} · ${DIVIDER_LABEL[t.ornaments.divider]} dividers`,
  },
  {
    id: "boxes",
    part: "Components",
    label: "Boxes",
    hint: "Read-aloud text, tips, sidebars and stat blocks",
    icon: <SquareDashed />,
    fields: ["boxes.style", "boxes.corners", "boxes.readAloud", "boxes.rules", "colors.grain"],
    summary: (t) => `${t.boxes.style === "filled" ? "Filled" : "Outlined"} · ${RULE_LABEL[t.boxes.rules]}`,
  },
  {
    id: "art",
    part: "Components",
    label: "Scene art",
    hint: "The picture at the top of each scene",
    icon: <ImageIcon />,
    fields: ["page.artEdge", "page.artPlaceholders"],
    summary: (t) => `${EDGE_LABEL[t.page.artEdge]} edge`,
  },
  {
    id: "diagram",
    part: "Components",
    label: "Diagram",
    hint: "The scene diagram: how the scenes connect",
    icon: <Workflow />,
    fields: ["boxes.diagram", "boxes.arrows"],
    summary: (t) => `${DIAGRAM_LABEL[t.boxes.diagram]} · ${t.boxes.arrows === "curved" ? "Curved" : "Square"} arrows`,
  },
  {
    id: "pages",
    part: "Components",
    label: "Pages",
    hint: "Cover, contents and the last page",
    icon: <BookOpen />,
    fields: ["page.coverTitle", "page.coverShade", "page.coverFacts", "page.coverBrand", "ornaments.cover", "page.leaders", "page.signOff", "ornaments.lastPage"],
    summary: (t) => `Title at the ${t.page.coverTitle} · ${t.page.leaders === "dots" ? "Dotted" : t.page.leaders === "line" ? "Ruled" : "Plain"} contents`,
  },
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

/** The section a setting (or a page part's pick field, like "ornaments.cover") belongs to. */
export function sectionOf(field: string): SectionId {
  const hit = SECTIONS.find((s) => s.fields.includes(field));
  if (hit) return hit.id;
  const g = field.split(".")[0];
  return ["colors.paper", "colors.texture", "colors.material", "colors.kind"].includes(field) ? "background" : g === "fonts" ? "type" : g === "ornaments" ? (["ornaments.cover", "ornaments.lastPage"].includes(field) ? "pages" : ["ornaments.headings", "ornaments.sceneLine", "ornaments.divider"].includes(field) ? "headings" : "lines") : g === "boxes" ? "boxes" : g === "brand" ? "brand" : g === "page" ? (/^page\.(cover|leaders|signOff)/.test(field) ? "pages" : "art") : "colour";
}

/** "ornaments.cover" and the like are switches stored as the list of places that are off. */
const offGroup = (path: string) => ORNAMENT_GROUPS.find((g) => path === `ornaments.${g.id}`)?.id;
const getPath = (t: Theme, path: string) => {
  const off = offGroup(path);
  if (off) return !t.ornaments.off.includes(off);
  const [g, k] = path.split(".");
  return (t as unknown as Record<string, Record<string, unknown>>)[g][k];
};
/** Is every setting in this section at its default? */
export const isDefaultSection = (t: Theme, id: SectionId) =>
  SECTIONS.find((s) => s.id === id)!.fields.every((f) => JSON.stringify(getPath(t, f)) === JSON.stringify(getPath(DEFAULT_THEME as Theme, f)));
/** The patch that puts this section back to the default. */
export function resetSection(t: Theme, id: SectionId): Partial<Theme> {
  const out: Record<string, Record<string, unknown>> = {};
  for (const f of SECTIONS.find((s) => s.id === id)!.fields) {
    const og = offGroup(f);
    if (og) {
      const o = (out.ornaments ?? t.ornaments) as Theme["ornaments"];
      out.ornaments = { ...o, off: DEFAULT_THEME.ornaments.off.includes(og) ? [...new Set([...o.off, og])] : o.off.filter((x) => x !== og) };
      continue;
    }
    const [g, k] = f.split(".");
    out[g] = { ...(out[g] ?? (t as unknown as Record<string, Record<string, unknown>>)[g]), [k]: getPath(DEFAULT_THEME as Theme, f) };
  }
  return out as Partial<Theme>;
}

/** Hovering a setting tells the page preview which parts to mark (null when the pointer leaves). */
export const SpotContext = React.createContext<(field: string | null) => void>(() => {});

/** The heading colour the manual mixes from the accent (manual.css --head). */
const headOf = (accent: string) => mixHex(accent, "#1c0b06", 0.42);

/** The settings of one section, with a specimen of what they make at the top. */
export function CategoryFields({ category, theme: t, onChange }: { category: SectionId; theme: Theme; onChange: (patch: Partial<Theme>) => void }) {
  const set = <G extends ThemeGroup>(g: G, patch: Partial<Theme[G]>) => onChange({ [g]: { ...t[g], ...patch } } as Partial<Theme>);
  const p = palette(t.colors);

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
        <div>
          <SwitchItem field="page.dropcap" label="Drop cap" hint="A big first letter at the start of each chapter, in its own font" checked={t.page.dropcap} onChange={(v) => set("page", { dropcap: v })} />
          {t.page.dropcap && (
            <div data-field="fonts.initial" className="mt-1.5">
              <FontPicker role="initial" value={f.initial} onChange={(v) => set("fonts", { initial: v })} />
            </div>
          )}
        </div>
        <Item field="fonts.logo" label="Brand name" hint="Your name on the cover and the last page">
          <FontPicker role="logo" value={f.logo} onChange={(v) => set("fonts", { logo: v })} />
        </Item>
      </>
    );
  }

  if (category === "headings") {
    const o = t.ornaments;
    const toggle = (g: "headings" | "cover" | "lastPage", on: boolean) => set("ornaments", { off: on ? o.off.filter((x) => x !== g) : [...o.off, g] });
    const dividerSample = (d: Divider) =>
      d === "space" ? null : d === "line" ? (
        <i className="absolute inset-x-2 top-1/2 h-2 -translate-y-1/2" style={{ background: `${svgUrl(handRuleSvg(o.line === "none" ? { line: "single", ends: "none", mark: "none" } : { line: o.line, ends: "none", mark: "none" }, p.accent, p.paper, 40, { hand: o.hand, worn: false, seed: 13 }))} center / 100% 100% no-repeat` }} />
      ) : d === "plain" ? (
        <i className="absolute inset-x-2 top-1/2 h-px" style={{ background: p.line }} />
      ) : (
        <i className="absolute inset-x-2 top-1/2 h-[5px] -translate-y-[1px]" style={{ background: p.line, WebkitMask: "url(/manual-assets/edges/divider.svg) center / 100% 100% no-repeat", mask: "url(/manual-assets/edges/divider.svg) center / 100% 100% no-repeat" }} />
      );
    return (
      <>
        <GroupLabel hint="Under each chapter title and Contents">Chapter titles</GroupLabel>
        <SwitchItem field="ornaments.headings" label="Theme line" hint="Off: a thin plain rule" checked={!o.off.includes("headings")} onChange={(v) => toggle("headings", v)} />
        <GroupLabel hint="Under each scene title">Scene titles</GroupLabel>
        <SwitchItem field="ornaments.sceneLine" label="Theme line" hint="Off: only the thin rule above the time and map" checked={o.sceneLine} onChange={(v) => set("ornaments", { sceneLine: v })} />
        <GroupLabel hint="Between entries, where the text has ---">Dividers</GroupLabel>
        <Item field="ornaments.divider" label="Line" hint="How the line between entries prints">
          <Choices value={o.divider} onChange={(v) => set("ornaments", { divider: v })} paper={p.paper} options={DIVIDERS.map((id) => ({ id, label: DIVIDER_LABEL[id], sample: dividerSample(id) }))} />
        </Item>
      </>
    );
  }

  if (category === "lines") {
    const o = t.ornaments;
    const look = lookOf(o.line, o.hand);
    // Older themes with no line at all ("none") show as Plain; changing a setting below makes it a real plain rule.
    const asLine = o.line === "none" ? { line: "single" as const, hand: "clean" as const } : {};
    const sample = (line: LookLine, hand: Hand, w = 60) =>
      line === "none"
        ? `linear-gradient(${p.accent}, ${p.accent}) left center / 100% 1px no-repeat`
        : `${svgUrl(handRuleSvg({ line, ends: "none", mark: "none" }, p.accent, p.paper, w, { hand, worn: o.worn, seed: 3 }))} left center / 100% 100% no-repeat`;
    return (
      <>
        <Item field="ornaments.line" label="Line" hint="Drawn as vectors, so it prints sharp at any size">
          <div role="radiogroup" className="grid grid-cols-[repeat(auto-fill,minmax(96px,1fr))] gap-2">
            {LINE_LOOKS.map((l) => {
              const on = look?.id === l.id;
              return (
                <Tip key={l.id} label={l.hint} side="top" className="block">
                <button
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => set("ornaments", { line: l.line, hand: l.hand, ends: "none", mark: "none", set: "custom" })}
                  className={cn("w-full overflow-hidden rounded-md border text-center transition-colors", on ? "border-foreground/70" : "border-border hover:border-foreground/30")}
                >
                  <span className="relative block h-9" style={{ background: p.paper }}>
                    <span className="absolute inset-x-3 top-1/2 h-3 -translate-y-1/2" style={{ background: sample(l.line, l.hand, 36) }} />
                  </span>
                  <span className={cn("block px-1 pb-1 pt-0.5 text-[12px]", on ? "font-medium text-foreground" : "text-muted-foreground")}>{l.label}</span>
                </button>
                </Tip>
              );
            })}
          </div>
        </Item>
        <SwitchItem field="ornaments.worn" label="Worn ink" hint="Small gaps in the ink, like an old printed page" checked={o.worn} onChange={(v) => set("ornaments", { ...asLine, worn: v })} />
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

  if (category === "pages") {
    const pg = t.page;
    return (
      <>
        <GroupLabel hint="The outside of the book">Cover</GroupLabel>
        <Item field="page.coverTitle" label="Title" hint="Where the title sits on the cover art">
          <Segmented full value={pg.coverTitle} onChange={(v) => set("page", { coverTitle: v })} options={[{ id: "bottom", label: "Bottom" }, { id: "top", label: "Top" }]} />
        </Item>
        <Item field="page.coverShade" label="Shade" hint="A dark fade over the art, so the title reads on any picture">
          <Segmented full value={pg.coverShade} onChange={(v) => set("page", { coverShade: v })} options={[{ id: "none", label: "None" }, { id: "soft", label: "Soft" }, { id: "strong", label: "Strong" }]} />
        </Item>
        <SwitchItem field="page.coverBrand" label="Logo and name" hint="Your brand at the top of the cover" checked={pg.coverBrand} onChange={(v) => set("page", { coverBrand: v })} />
        <SwitchItem field="page.coverFacts" label="Players, level and length" hint="The facts row under the title" checked={pg.coverFacts} onChange={(v) => set("page", { coverFacts: v })} />
        <SwitchItem field="ornaments.cover" label="Theme line" hint="After the series name and above the facts" checked={!t.ornaments.off.includes("cover")} onChange={(v) => set("ornaments", { off: v ? t.ornaments.off.filter((x) => x !== "cover") : [...t.ornaments.off, "cover"] })} />
        <GroupLabel hint="The list of chapters">Contents</GroupLabel>
        <Item field="page.leaders" label="Leaders" hint="What leads from each chapter to its page number">
          <Segmented full value={pg.leaders} onChange={(v) => set("page", { leaders: v })} options={[{ id: "dots", label: "Dots" }, { id: "line", label: "Line" }, { id: "none", label: "None" }]} />
        </Item>
        <GroupLabel hint="The end of the book">Last page</GroupLabel>
        <SwitchItem field="page.signOff" label="Sign-off" hint="Your logo, name and last-page line under the final chapter" checked={pg.signOff} onChange={(v) => set("page", { signOff: v })} />
        <SwitchItem field="ornaments.lastPage" label="Theme line" hint="Above your name at the end. Off: a thin plain rule" checked={!t.ornaments.off.includes("lastPage")} onChange={(v) => set("ornaments", { off: v ? t.ornaments.off.filter((x) => x !== "lastPage") : [...t.ornaments.off, "lastPage"] })} />
      </>
    );
  }

  if (category === "diagram")
    return (
      <>
      <Item field="boxes.diagram" label="Scenes" hint="How each scene card looks">
        <Choices
          value={t.boxes.diagram}
          onChange={(v) => set("boxes", { diagram: v })}
          paper={p.paper}
          options={(["filled", "ruled", "outlined", "edge"] as const).map((id) => ({ id, label: DIAGRAM_LABEL[id], sample: <FlowSample card={id} arrows={t.boxes.arrows} round={t.boxes.corners === "rounded"} p={p} /> }))}
        />
      </Item>
      <Item field="boxes.arrows" label="Arrows" hint="How the arrows run from one scene to the next">
        <Choices
          value={t.boxes.arrows}
          onChange={(v) => set("boxes", { arrows: v })}
          paper={p.paper}
          options={(["curved", "square"] as const).map((id) => ({ id, label: id === "curved" ? "Curved" : "Square", sample: <FlowSample card={t.boxes.diagram} arrows={id} round={t.boxes.corners === "rounded"} p={p} /> }))}
        />
      </Item>
      </>
    );

  if (category === "art")
    return (
      <>
        <Item field="page.artEdge" label="Edge" hint="Where the picture meets the text. Each scene gets its own shape, so no two look the same">
          <Choices
            value={t.page.artEdge}
            onChange={(v) => set("page", { artEdge: v })}
            options={(["torn", "deckle", "brush", "straight"] as const).map((id) => ({ id, label: EDGE_LABEL[id], sample: <Mini><EdgeSample kind={id} /></Mini> }))}
          />
        </Item>
        <SwitchItem field="page.artPlaceholders" label="Empty frames" hint="Show where art goes before a scene has any" checked={t.page.artPlaceholders} onChange={(v) => set("page", { artPlaceholders: v })} />
      </>
    );

  const box = (o: { fill?: boolean; round?: boolean }) => (
    <i
      className="absolute inset-x-2 bottom-2 top-2 overflow-hidden"
      style={{
        background: o.fill === false ? "transparent" : p.box,
        boxShadow: o.fill === false ? `inset 0 0 0 1px ${p.line}` : undefined,
        borderRadius: o.round ? 5 : 0,
      }}
    />
  );
  const ruleSample = (r: BoxRules) => {
    const arrow = `polygon(0 50%, 5px 0, 5px calc(50% - .5px), calc(100% - 5px) calc(50% - .5px), calc(100% - 5px) 0, 100% 50%, calc(100% - 5px) 100%, calc(100% - 5px) calc(50% + .5px), 5px calc(50% + .5px), 5px 100%)`;
    const ln = (top: boolean) =>
      r === "none" ? null : r === "line" ? (
        <i className={cn("absolute inset-x-2 h-2", top ? "top-1.5" : "bottom-1.5")} style={{ background: `${svgUrl(handRuleSvg(t.ornaments.line === "none" ? { line: "single", ends: "none", mark: "none" } : { line: t.ornaments.line, ends: "none", mark: "none" }, p.ink, p.paper, 40, { hand: t.ornaments.hand, worn: false, seed: 13 }))} center / 100% 100% no-repeat` }} />
      ) : (
        <i className={cn("absolute inset-x-1.5", r === "arrows" ? "h-[6px]" : "h-px", top ? "top-2" : "bottom-2")} style={{ background: p.ink, clipPath: r === "arrows" ? arrow : undefined }} />
      );
    return (
      <>
        <i className="absolute inset-x-2 inset-y-2.5" style={{ background: p.box }} />
        {ln(true)}
        {ln(false)}
      </>
    );
  };
  return (
    <>
      <Item field="boxes.style" label="Style" hint="Tinted boxes, or outlines on the paper">
        <Choices
          value={t.boxes.style}
          onChange={(v) => set("boxes", { style: v })}
          paper={p.paper}
          options={[
            { id: "filled", label: "Filled", sample: box({ round: t.boxes.corners === "rounded" }) },
            { id: "outlined", label: "Outlined", sample: box({ fill: false, round: t.boxes.corners === "rounded" }) },
          ]}
        />
      </Item>
      <Item field="boxes.corners" label="Corners" hint="Square or slightly rounded">
        <Choices
          value={t.boxes.corners}
          onChange={(v) => set("boxes", { corners: v })}
          paper={p.paper}
          options={[
            { id: "square", label: "Square", sample: box({ fill: t.boxes.style === "filled" }) },
            { id: "rounded", label: "Rounded", sample: box({ fill: t.boxes.style === "filled", round: true }) },
          ]}
        />
      </Item>
      <Item field="boxes.readAloud" label="Read-aloud" hint="How the text you read out to the table is marked">
        <Choices
          value={t.boxes.readAloud}
          onChange={(v) => set("boxes", { readAloud: v })}
          paper={p.paper}
          options={(["label", "icon", "edge", "plain"] as const).map((id) => ({ id, label: READ_LABEL[id], sample: <ReadSample kind={id} filled={t.boxes.style === "filled"} p={p} /> }))}
        />
      </Item>
      <Item field="boxes.rules" label="Rules" hint="The lines above and below tips, sidebars, secrets and rewards">
        <Choices value={t.boxes.rules} onChange={(v) => set("boxes", { rules: v })} paper={p.paper} options={BOX_RULES.map((id) => ({ id, label: RULE_LABEL[id], sample: ruleSample(id) }))} />
      </Item>
      <SwitchItem field="colors.grain" label="Grain" hint="A fine texture inside filled boxes" checked={t.colors.grain} onChange={(v) => set("colors", { grain: v })} />
    </>
  );
}

/** A tiny read-aloud box: a label line, an icon, or an accent edge, over three italic text lines. */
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

type LookLine = LineLook["line"];


/* ---------- layout ---------- */

/** A setting: label and hint above a full-width control. Hovering it marks what it changes on the pages. */
function Item({ field, label, hint, children }: { field: string; label: string; hint: string; children: React.ReactNode }) {
  const spot = React.useContext(SpotContext);
  return (
    <div data-field={field} onMouseEnter={() => spot(field)} onMouseLeave={() => spot(null)} className="theme-field -mx-2 rounded-md px-2 py-1 transition-colors">
      <Tip label={hint} side="top">
        <span className="text-[13px]">{label}</span>
      </Tip>
      <div className="mt-1.5">{children}</div>
    </div>
  );
}

/** An on/off setting: label and hint with the switch on the right. */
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

/** A quiet heading over a run of settings, with its note on hover. */
const GroupLabel = ({ children, hint }: { children: React.ReactNode; hint: string }) => (
  <div className="-mb-3 border-t border-border pt-4 first:border-t-0 first:pt-0">
    <Tip label={hint} side="top">
      <span className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">{children}</span>
    </Tip>
  </div>
);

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
