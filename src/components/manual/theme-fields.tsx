"use client";

import * as React from "react";
import { HexColorPicker } from "react-colorful";
import { AlertTriangle, Check, ChevronDown, ImageUp, LayoutTemplate, Palette, PenTool, Signature, SquareDashed, Type } from "lucide-react";
import { cn } from "@/lib/utils";
import { DEFAULT_THEME, ORNAMENT_GROUPS, PAPERS, contrast, palette, type Theme, type ThemeGroup } from "@/lib/manual/themes";
import { ACCENTS } from "@/lib/manual/types";
import { FONTS, FONT_ROLES, fontById, fontStack, type FontRole } from "@/lib/manual/fonts";
import { LINE_ENDS, LINE_PATTERNS, MARKS, ORNAMENT_SETS, lineSvg, markSvg, svgUrl, type LineStyle } from "@/lib/manual/ornaments";
import { Popover, Segmented, Switch, TextInput, Tip } from "./ui";

/** The six groups of a theme, as the Themes page lists them. Each one is a group of the theme file. */
export const CATEGORIES: { id: ThemeGroup; label: string; hint: string; icon: React.ReactNode; summary: (t: Theme) => string }[] = [
  {
    id: "colors",
    label: "Colour & paper",
    hint: "The accent, the paper and the dark strips",
    icon: <Palette />,
    summary: (t) => `${ACCENTS.find((a) => a.hex === t.colors.accent)?.label ?? "Custom"} accent · ${PAPERS.find((p) => p.paper === t.colors.paper)?.label ?? "Custom"} paper`,
  },
  { id: "fonts", label: "Type", hint: "Fonts for headings, text, boxes and brand", icon: <Type />, summary: (t) => [...new Set([t.fonts.display, t.fonts.body])].map((f) => fontById(f).family).join(" · ") },
  {
    id: "ornaments",
    label: "Ornaments",
    hint: "The lines, marks and frames on every page",
    icon: <PenTool />,
    summary: (t) => {
      const o = t.ornaments;
      const set = presetOf(t);
      const n = t.ornaments.line === "none" ? 0 : ORNAMENT_GROUPS.filter((g) => o.off.includes(g.id)).length;
      const look = o.line === "none" ? "Plain rules" : set ? set.name : `${LINE_PATTERNS.find((l) => l.id === o.line)?.label} · ${MARKS.find((m) => m.id === o.mark)?.label}`;
      return `${look}${n ? ` · ${n} off` : ""}`;
    },
  },
  {
    id: "brand",
    label: "Brand",
    hint: "Name, logo and the lines on the cover and last page",
    icon: <Signature />,
    summary: (t) => [t.brand.name || "No name", t.brand.logo === "raven" ? "Raven" : t.brand.logo === "none" ? "No logo" : "Own logo"].join(" · "),
  },
  {
    id: "page",
    label: "Page",
    hint: "Running head, footer, drop caps and art frames",
    icon: <LayoutTemplate />,
    summary: (t) => `${t.page.footer === "timeline" ? "Timeline" : "Page numbers"}${t.page.dropcap ? " · Drop caps" : ""}`,
  },
  {
    id: "boxes",
    label: "Boxes",
    hint: "How read-aloud, tips, NPCs and stat blocks look",
    icon: <SquareDashed />,
    summary: (t) => `${t.boxes.style === "filled" ? "Filled" : "Outlined"} · ${t.boxes.corners === "square" ? "Square" : "Rounded"} · ${t.boxes.headers === "dark" ? "Dark" : "Accent"} strips`,
  },
];

export const isDefaultGroup = (t: Theme, g: ThemeGroup) => JSON.stringify(t[g]) === JSON.stringify(DEFAULT_THEME[g]);

/** The starting point a theme's line, ends and mark match exactly, if any. */
const presetOf = (t: Theme) => ORNAMENT_SETS.find((s) => s.style.line === t.ornaments.line && s.style.ends === t.ornaments.ends && s.style.mark === t.ornaments.mark);
/** A line style drawn as a CSS background, w mm long (the sample keeps its shape: size it by width only). */
const lineBg = (st: LineStyle, color: string, w: number) => `${svgUrl(lineSvg(st, color, w))} center / 100% auto no-repeat`;

/** Hovering a setting tells the page preview which parts to mark (null when the pointer leaves). */
export const SpotContext = React.createContext<(field: string | null) => void>(() => {});

/** The settings of one group. */
export function CategoryFields({ category, theme: t, onChange }: { category: ThemeGroup; theme: Theme; onChange: (patch: Partial<Theme>) => void }) {
  const set = <G extends ThemeGroup>(g: G, patch: Partial<Theme[G]>) => onChange({ [g]: { ...t[g], ...patch } } as Partial<Theme>);
  const p = palette(t.colors);

  if (category === "colors") {
    const c = t.colors;
    const warnings = [
      contrast(c.ink, c.paper) < 7 && "Text is hard to read on the paper.",
      contrast(c.accent, c.paper) < 3 && "The accent is faint on the paper.",
      contrast(p.onDark, c.dark) < 4.5 && "Text on dark strips is hard to read.",
    ].filter(Boolean) as string[];
    return (
      <>
        <Item field="colors.accent" label="Accent" hint="Headings, rules and ornaments">
          <ColorField label="Accent" value={c.accent} presets={ACCENTS.map((a) => ({ label: a.label, hex: a.hex }))} onChange={(v) => set("colors", { accent: v })} />
        </Item>
        <Item field="colors.paper" label="Paper" hint="The page. Boxes, cards and lines are tinted to match">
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
        <Item field="colors.ink" label="Text" hint="Running text. Quiet text and captions are a lighter shade of it">
          <ColorField label="Text" value={c.ink} presets={[{ label: "Black", hex: "#000000" }, { label: "Ink", hex: "#1d1a16" }, { label: "Sepia", hex: "#3b2a1a" }, { label: "Slate", hex: "#1f2933" }]} onChange={(v) => set("colors", { ink: v })} />
        </Item>
        <Item field="colors.dark" label="Dark" hint="The cover and the strips on NPCs, tables and cues">
          <ColorField
            label="Dark"
            value={c.dark}
            presets={[{ label: "Black", hex: "#000000" }, { label: "Charcoal", hex: "#1f1d1b" }, { label: "Navy", hex: "#121a2b" }, { label: "Oxblood", hex: "#2a0f12" }, { label: "Forest", hex: "#132016" }]}
            onChange={(v) => set("colors", { dark: v })}
          />
        </Item>
        {warnings.length > 0 && (
          <p className="flex gap-2 rounded-lg bg-amber-500/10 px-3 py-2 text-[12.5px] text-amber-800 dark:text-amber-300">
            <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
            <span>{warnings.join(" ")}</span>
          </p>
        )}
        <Divider />
        <SwitchItem field="colors.texture" label="Paper texture" hint="A faint mottle on every page, like real paper" checked={c.texture} onChange={(v) => set("colors", { texture: v })} />
        <SwitchItem field="colors.grain" label="Box grain" hint="A fine grain inside filled boxes" checked={c.grain} onChange={(v) => set("colors", { grain: v })} />
      </>
    );
  }

  if (category === "fonts")
    return (
      <>
        {FONT_ROLES.map((r) => (
          <Item key={r.id} field={`fonts.${r.id}`} label={r.label} hint={r.hint}>
            <FontPicker role={r.id} value={t.fonts[r.id]} onChange={(v) => set("fonts", { [r.id]: v })} />
          </Item>
        ))}
      </>
    );

  if (category === "ornaments") {
    const o = t.ornaments;
    const st: LineStyle = { line: o.line, ends: o.ends, mark: o.mark };
    const preset = presetOf(t);
    const change = (patch: Partial<LineStyle>) => {
      const next = { ...st, ...patch };
      const match = ORNAMENT_SETS.find((s) => s.style.line === next.line && s.style.ends === next.ends && s.style.mark === next.mark);
      set("ornaments", { ...patch, set: match?.id ?? "custom" });
    };
    const plain = o.line === "none";
    return (
      <>
        <Item field="ornaments.set" label="Style" hint="A starting point. Change the line, ends or mark below to make it your own">
          <div role="radiogroup" className="grid grid-cols-2 gap-2">
            {ORNAMENT_SETS.map((s) => {
              const on = preset?.id === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => set("ornaments", { set: s.id, ...s.style })}
                  className={cn("overflow-hidden rounded-lg border text-left transition-colors", on ? "border-foreground ring-1 ring-foreground" : "border-border hover:border-foreground/40")}
                >
                  <span className="relative block h-10" style={{ background: p.paper }}>
                    {s.style.line === "none" ? (
                      <span className="absolute inset-x-4 top-1/2 h-px" style={{ background: p.accent }} />
                    ) : (
                      <span className="absolute inset-x-3 top-1/2 h-4 -translate-y-1/2" style={{ background: lineBg(s.style, p.accent, 34) }} />
                    )}
                  </span>
                  <span className="block border-t border-border px-2.5 py-1.5">
                    <span className="block text-[12.5px] font-medium">{s.name}</span>
                    <span className="block truncate text-[11.5px] text-muted-foreground">{s.hint}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </Item>
        <Divider />
        <Item field="ornaments.line" label="Line" hint="The rule used under titles, on boxes and in dividers">
          <div role="radiogroup" className="grid grid-cols-2 gap-1.5">
            {LINE_PATTERNS.map((l) => {
              const on = o.line === l.id;
              return (
                <button
                  key={l.id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => change({ line: l.id })}
                  className={cn("flex h-9 items-center gap-2 rounded-md border px-2 text-left transition-colors", on ? "border-foreground ring-1 ring-foreground" : "border-border hover:border-foreground/40")}
                >
                  <span className="h-3 w-12 shrink-0" style={l.id === "none" ? { background: `linear-gradient(${p.ink}, ${p.ink}) center / 100% 1px no-repeat` } : { background: lineBg({ line: l.id, ends: "none", mark: "none" }, p.ink, 16) }} />
                  <span className={cn("truncate text-[12px]", on ? "font-medium" : "text-muted-foreground")}>{l.label}</span>
                </button>
              );
            })}
          </div>
        </Item>
        {!plain && (
          <>
            <Item field="ornaments.ends" label="Ends" hint="Caps at both ends of a line and on the corners of frames">
              <Choices
                value={o.ends}
                onChange={(v) => change({ ends: v })}
                paper={p.paper}
                options={LINE_ENDS.map((e) => ({ id: e.id, label: e.label, sample: <i className="absolute inset-x-2 top-1/2 h-3 -translate-y-1/2" style={{ background: lineBg({ line: o.line, ends: e.id, mark: "none" }, p.accent, 14) }} /> }))}
              />
            </Item>
            <Item field="ornaments.mark" label="Mark" hint="In the middle of dividers and at the start of chapter rules">
              <div role="radiogroup" className="grid grid-cols-7 gap-1.5">
                {MARKS.map((m) => {
                  const on = o.mark === m.id;
                  return (
                    <Tip key={m.id} label={m.label}>
                      <button
                        type="button"
                        role="radio"
                        aria-checked={on}
                        aria-label={m.label}
                        onClick={() => change({ mark: m.id })}
                        className={cn("grid aspect-square w-full place-items-center rounded-md border transition-colors", on ? "border-foreground ring-1 ring-foreground" : "border-border hover:border-foreground/40")}
                        style={{ background: p.paper }}
                      >
                        {m.id === "none" ? (
                          <span className="h-px w-4" style={{ background: p.accent }} />
                        ) : (
                          <svg viewBox="0 0 10 10" className="size-6" dangerouslySetInnerHTML={{ __html: markSvg(m.id, 5, 5, 8, p.accent) }} />
                        )}
                      </button>
                    </Tip>
                  );
                })}
              </div>
              <p className="mt-2 text-[11.5px] text-muted-foreground">Icon marks are from game-icons.net. The last page credits them when one is used.</p>
            </Item>
            <Divider />
            <p className="-mb-2 text-[12px] text-muted-foreground">Where to use them. Anything switched off gets a plain rule.</p>
            {ORNAMENT_GROUPS.map((g) => (
              <SwitchItem
                key={g.id}
                field={`ornaments.${g.id}`}
                label={g.label}
                hint={g.hint}
                checked={!o.off.includes(g.id)}
                onChange={(on) => set("ornaments", { off: on ? o.off.filter((x) => x !== g.id) : [...o.off, g.id] })}
              />
            ))}
          </>
        )}
      </>
    );
  }

  if (category === "brand")
    return (
      <>
        <Item field="brand.name" label="Name" hint="On the cover, in the running head and on the last page">
          <TextInput value={t.brand.name} onChange={(e) => set("brand", { name: e.target.value })} placeholder="None" />
        </Item>
        <Item field="brand.logo" label="Logo" hint="Next to the name. An SVG or PNG under 200 KB">
          <LogoPicker value={t.brand.logo} onChange={(v) => set("brand", { logo: v })} />
        </Item>
        <Item field="brand.colophon" label="Last-page line" hint="A small line under the name at the end of the book">
          <TextInput value={t.brand.colophon} onChange={(e) => set("brand", { colophon: e.target.value })} placeholder="None" />
        </Item>
        <Item field="brand.badge" label="Cover badge" hint="A small label at the foot of the cover">
          <TextInput value={t.brand.badge} onChange={(e) => set("brand", { badge: e.target.value })} placeholder="None" />
        </Item>
      </>
    );

  if (category === "page") {
    return (
      <>
        <Item field="page.footer" label="Footer" hint="The foot of each page">
          <Choices
            value={t.page.footer}
            onChange={(v) => set("page", { footer: v })}
            options={[
              { id: "page-number", label: "Page number", sample: <Mini><Lines /><i className="absolute bottom-1.5 left-1.5 size-[3px] bg-current" /></Mini> },
              {
                id: "timeline",
                label: "Timeline",
                sample: (
                  <Mini>
                    <Lines />
                    <i className="absolute bottom-1.5 left-1.5 right-1.5 flex justify-between">
                      {[0, 1, 2, 3, 4].map((k) => <i key={k} className={cn("size-[4px] rounded-full", k === 2 ? "bg-[var(--sample-accent)]" : "bg-current opacity-40")} />)}
                    </i>
                  </Mini>
                ),
              },
            ]}
            accent={p.accent}
          />
        </Item>
        <Divider />
        <SwitchItem field="page.dropcap" label="Drop caps" hint="A big first letter at the start of each chapter" checked={t.page.dropcap} onChange={(v) => set("page", { dropcap: v })} />
        <SwitchItem field="page.artPlaceholders" label="Art frames" hint="Marks where scene art will go until it exists" checked={t.page.artPlaceholders} onChange={(v) => set("page", { artPlaceholders: v })} />
        <Item field="page.artEdge" label="Art edge" hint="Where scene art meets the text. Each scene gets its own shape">
          <Choices
            value={t.page.artEdge}
            onChange={(v) => set("page", { artEdge: v })}
            options={(["torn", "deckle", "brush", "straight"] as const).map((id) => ({
              id,
              label: { torn: "Torn", deckle: "Deckle", brush: "Brush", straight: "Straight" }[id],
              sample: <Mini><EdgeSample kind={id} /></Mini>,
            }))}
          />
        </Item>
      </>
    );
  }

  const box = (o: { fill?: boolean; round?: boolean; strip?: string }) => (
    <i
      className="absolute inset-x-2 bottom-2 top-2 overflow-hidden"
      style={{
        background: o.fill === false ? "transparent" : p.box,
        boxShadow: o.fill === false ? `inset 0 0 0 1px ${p.line}` : undefined,
        borderRadius: o.round ? 5 : 0,
      }}
    >
      {o.strip && <i className="absolute inset-x-0 top-0 h-[7px]" style={{ background: o.strip }} />}
    </i>
  );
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
      <Item field="boxes.corners" label="Corners" hint="The corners of every box">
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
      <Item field="boxes.headers" label="Header strips" hint="The bar on top of NPCs, tables, stat blocks and cues">
        <Choices
          value={t.boxes.headers}
          onChange={(v) => set("boxes", { headers: v })}
          paper={p.paper}
          options={[
            { id: "dark", label: "Dark", sample: box({ fill: t.boxes.style === "filled", round: t.boxes.corners === "rounded", strip: p.dark }) },
            { id: "accent", label: "Accent", sample: box({ fill: t.boxes.style === "filled", round: t.boxes.corners === "rounded", strip: p.accent }) },
          ]}
        />
      </Item>
    </>
  );
}

/* ---------- layout ---------- */

/** A setting: label and hint above a full-width control. Hovering it marks what it changes on the pages. */
function Item({ field, label, hint, children }: { field: string; label: string; hint: string; children: React.ReactNode }) {
  const spot = React.useContext(SpotContext);
  return (
    <div data-field={field} onMouseEnter={() => spot(field)} onMouseLeave={() => spot(null)} className="theme-field -mx-2 rounded-lg px-2 py-1.5 transition-colors">
      <p className="text-[13px] font-medium">{label}</p>
      <p className="text-[12px] leading-snug text-muted-foreground">{hint}</p>
      <div className="mt-2">{children}</div>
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
      className="theme-field -mx-2 flex cursor-pointer items-center gap-3 rounded-lg px-2 py-1.5 transition-colors"
    >
      <span className="min-w-0 flex-1">
        <span className="block text-[13px] font-medium">{label}</span>
        <span className="block text-[12px] leading-snug text-muted-foreground">{hint}</span>
      </span>
      <Switch checked={checked} onChange={onChange} label={label} />
    </label>
  );
}

const Divider = () => <hr className="border-border" />;

/** A small page-shaped sample for the choice cards. */
const Mini = ({ children }: { children: React.ReactNode }) => <i className="absolute inset-x-3 inset-y-1.5 rounded-[2px] bg-background text-foreground shadow-[0_0_0_1px_var(--border)]">{children}</i>;
const Lines = () => (
  <i className="absolute inset-x-1.5 top-[40%] flex flex-col gap-[3px]">
    <i className="h-px bg-current opacity-25" />
    <i className="h-px bg-current opacity-25" />
    <i className="h-px w-2/3 bg-current opacity-25" />
  </i>
);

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
function Choices<T extends string>({ value, onChange, options, paper, accent }: { value: T; onChange: (v: T) => void; options: { id: T; label: string; sample: React.ReactNode }[]; paper?: string; accent?: string }) {
  return (
    <div role="radiogroup" className="grid gap-2" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))`, ["--sample-accent" as string]: accent }}>
      {options.map((o) => {
        const on = value === o.id;
        return (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(o.id)}
            className={cn("overflow-hidden rounded-lg border text-center transition-colors", on ? "border-foreground ring-1 ring-foreground" : "border-border hover:border-foreground/40")}
          >
            <span className="relative block h-12 bg-muted" style={paper ? { background: paper } : undefined}>
              {o.sample}
            </span>
            <span className={cn("block border-t border-border px-1 py-1 text-[12px]", on ? "font-medium" : "text-muted-foreground")}>{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}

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
