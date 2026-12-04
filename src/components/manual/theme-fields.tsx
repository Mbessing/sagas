"use client";

import * as React from "react";
import { AlertTriangle, Check, ChevronDown, ImageUp, LayoutTemplate, Palette, PenTool, Signature, SquareDashed, Type } from "lucide-react";
import { cn } from "@/lib/utils";
import { DEFAULT_THEME, ORNAMENT_GROUPS, PAPERS, contrast, palette, type Theme, type ThemeGroup } from "@/lib/manual/themes";
import { ACCENTS } from "@/lib/manual/types";
import { FONTS, FONT_ROLES, fontById, fontStack, type FontRole } from "@/lib/manual/fonts";
import { ORNAMENT_SETS } from "@/lib/manual/ornaments";
import { Popover, Segmented, Switch, TextInput, Tip } from "./ui";

/** The six groups of a theme, as the Themes page lists them. Each one is a group of the theme file. */
export const CATEGORIES: { id: ThemeGroup; label: string; icon: React.ReactNode; summary: (t: Theme) => string }[] = [
  {
    id: "colors",
    label: "Colour & paper",
    icon: <Palette />,
    summary: (t) => `${ACCENTS.find((a) => a.hex === t.colors.accent)?.label ?? "Custom"} · ${PAPERS.find((p) => p.paper === t.colors.paper)?.label ?? "Custom"} paper`,
  },
  { id: "fonts", label: "Type", icon: <Type />, summary: (t) => [...new Set([t.fonts.display, t.fonts.body])].map((f) => fontById(f).family).join(" · ") },
  {
    id: "ornaments",
    label: "Ornaments",
    icon: <PenTool />,
    summary: (t) => {
      const set = ORNAMENT_SETS.find((s) => s.id === t.ornaments.set);
      const n = groupsOf(t.ornaments.set).filter((g) => t.ornaments.off.includes(g.id)).length;
      return `${set?.name ?? "Plain rules"}${n ? ` · ${n} off` : ""}`;
    },
  },
  { id: "brand", label: "Brand", icon: <Signature />, summary: (t) => [t.brand.name || "No name", t.brand.logo === "raven" ? "Raven" : t.brand.logo === "none" ? "No logo" : "Own logo"].join(" · ") },
  {
    id: "page",
    label: "Page",
    icon: <LayoutTemplate />,
    summary: (t) => `${t.page.footer === "timeline" ? "Timeline" : "Page numbers"}${t.page.tabs ? " · Tabs" : ""}${t.page.dropcap ? " · Drop caps" : ""}`,
  },
  {
    id: "boxes",
    label: "Boxes",
    icon: <SquareDashed />,
    summary: (t) => `${t.boxes.style === "filled" ? "Filled" : "Outlined"} · ${t.boxes.corners === "square" ? "Square" : "Rounded"} · ${t.boxes.headers === "dark" ? "Dark" : "Colour"} strips`,
  },
];

export const isDefaultGroup = (t: Theme, g: ThemeGroup) => JSON.stringify(t[g]) === JSON.stringify(DEFAULT_THEME[g]);

const groupsOf = (setId: string) => {
  const set = ORNAMENT_SETS.find((s) => s.id === setId) ?? ORNAMENT_SETS[0];
  return ORNAMENT_GROUPS.filter((g) => g.slots.some((s) => set.slots[s]));
};

/** The settings of one group. `field` marks the setting to point at (after a click on the pages). */
export function CategoryFields({ category, theme: t, onChange }: { category: ThemeGroup; theme: Theme; onChange: (patch: Partial<Theme>) => void }) {
  const set = <G extends ThemeGroup>(g: G, patch: Partial<Theme[G]>) => onChange({ [g]: { ...t[g], ...patch } } as Partial<Theme>);

  if (category === "colors") {
    const c = t.colors;
    const p = palette(c);
    const warnings = [
      contrast(c.ink, c.paper) < 7 && "Text is hard to read on the page.",
      contrast(c.accent, c.paper) < 3 && "The accent is faint on the page.",
      contrast(p.onDark, c.dark) < 4.5 && "Text on dark strips is hard to read.",
    ].filter(Boolean) as string[];
    return (
      <>
        <Item field="colors.accent" label="Accent" hint="Headings, rules, ornaments and tabs">
          <ColorChoice value={c.accent} presets={ACCENTS.map((a) => ({ label: a.label, hex: a.hex }))} onChange={(v) => set("colors", { accent: v })} />
        </Item>
        <Item field="colors.paper" label="Paper" hint="Boxes, cards and lines follow it">
          <ColorChoice
            value={c.paper}
            presets={PAPERS.map((x) => ({ label: x.label, hex: x.paper }))}
            onChange={(v) => {
              const preset = PAPERS.find((x) => x.paper === v);
              set("colors", { paper: v, ...(preset ? { texture: preset.texture } : {}) });
            }}
            light
          />
        </Item>
        <div className="grid grid-cols-2 gap-3">
          <Item field="colors.ink" label="Text" hint="Running text">
            <ColorInput label="Text" value={c.ink} onChange={(v) => set("colors", { ink: v })} />
          </Item>
          <Item field="colors.dark" label="Dark" hint="Strips and cover">
            <ColorInput label="Dark" value={c.dark} onChange={(v) => set("colors", { dark: v })} />
          </Item>
        </div>
        {warnings.length > 0 && (
          <p className="flex gap-2 rounded-lg bg-amber-500/10 px-3 py-2 text-[12.5px] text-amber-800 dark:text-amber-300">
            <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
            <span>{warnings.join(" ")}</span>
          </p>
        )}
        <Divider />
        <SwitchItem field="colors.texture" label="Paper texture" hint="A faint mottle on every page" checked={c.texture} onChange={(v) => set("colors", { texture: v })} />
        <SwitchItem field="colors.grain" label="Box grain" hint="Fine grain in filled boxes" checked={c.grain} onChange={(v) => set("colors", { grain: v })} />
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
    const groups = groupsOf(t.ornaments.set);
    return (
      <>
        <Item field="ornaments.set" label="Set">
          <Segmented full value={t.ornaments.set} onChange={(v) => set("ornaments", { set: v, off: [] })} options={ORNAMENT_SETS.map((s) => ({ id: s.id, label: s.name }))} />
        </Item>
        <Divider />
        {groups.map((g) => (
          <SwitchItem
            key={g.id}
            field={`ornaments.${g.id}`}
            label={g.label}
            hint={g.hint}
            checked={!t.ornaments.off.includes(g.id)}
            onChange={(on) => set("ornaments", { off: on ? t.ornaments.off.filter((x) => x !== g.id) : [...t.ornaments.off, g.id] })}
          />
        ))}
        <p className="text-[12px] text-muted-foreground">Anything switched off gets a plain rule.</p>
      </>
    );
  }

  if (category === "brand")
    return (
      <>
        <Item field="brand.name" label="Name" hint="Cover, running head and last page">
          <TextInput value={t.brand.name} onChange={(e) => set("brand", { name: e.target.value })} placeholder="None" />
        </Item>
        <Item field="brand.logo" label="Logo">
          <LogoPicker value={t.brand.logo} onChange={(v) => set("brand", { logo: v })} />
        </Item>
        <Item field="brand.colophon" label="Last-page line" hint="Under the brand at the end of the book">
          <TextInput value={t.brand.colophon} onChange={(e) => set("brand", { colophon: e.target.value })} placeholder="None" />
        </Item>
        <Item field="brand.badge" label="Cover badge">
          <TextInput value={t.brand.badge} onChange={(e) => set("brand", { badge: e.target.value })} placeholder="None" />
        </Item>
      </>
    );

  if (category === "page")
    return (
      <>
        <Item field="page.runningHead" label="Running head" hint="Top of left pages">
          <Segmented
            full
            value={t.page.runningHead}
            onChange={(v) => set("page", { runningHead: v })}
            options={[
              { id: "brand-title", label: "Brand + title" },
              { id: "title", label: "Title" },
              { id: "none", label: "None" },
            ]}
          />
        </Item>
        <Item field="page.footer" label="Footer">
          <Segmented
            full
            value={t.page.footer}
            onChange={(v) => set("page", { footer: v })}
            options={[
              { id: "page-number", label: "Page number" },
              { id: "timeline", label: "Timeline", tip: "Every scene along the foot of the page" },
            ]}
          />
        </Item>
        <Divider />
        <SwitchItem field="page.tabs" label="Scene tabs" hint="Numbered tabs on the page edge" checked={t.page.tabs} onChange={(v) => set("page", { tabs: v })} />
        <SwitchItem field="page.dropcap" label="Drop caps" hint="Big first letter in chapters" checked={t.page.dropcap} onChange={(v) => set("page", { dropcap: v })} />
        <SwitchItem field="page.artPlaceholders" label="Art frames" hint="Where scene art will go" checked={t.page.artPlaceholders} onChange={(v) => set("page", { artPlaceholders: v })} />
      </>
    );

  return (
    <>
      <Item field="boxes.style" label="Style">
        <Segmented
          full
          value={t.boxes.style}
          onChange={(v) => set("boxes", { style: v })}
          options={[
            { id: "filled", label: "Filled" },
            { id: "outlined", label: "Outlined" },
          ]}
        />
      </Item>
      <Item field="boxes.corners" label="Corners">
        <Segmented
          full
          value={t.boxes.corners}
          onChange={(v) => set("boxes", { corners: v })}
          options={[
            { id: "square", label: "Square" },
            { id: "rounded", label: "Rounded" },
          ]}
        />
      </Item>
      <Item field="boxes.headers" label="Header strips" hint="NPCs, tables, stat blocks and cues">
        <Segmented
          full
          value={t.boxes.headers}
          onChange={(v) => set("boxes", { headers: v })}
          options={[
            { id: "dark", label: "Dark" },
            { id: "accent", label: "Accent" },
          ]}
        />
      </Item>
    </>
  );
}

/* ---------- layout ---------- */

/** A setting: label (and hint) above a full-width control. */
function Item({ field, label, hint, children }: { field: string; label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div data-field={field} className="theme-field -mx-2 rounded-lg px-2 py-1">
      <p className="text-[13px] font-medium">{label}</p>
      {hint && <p className="text-[12px] text-muted-foreground">{hint}</p>}
      <div className="mt-2">{children}</div>
    </div>
  );
}

/** An on/off setting: label (and hint) with the switch on the right. */
function SwitchItem({ field, label, hint, checked, onChange }: { field: string; label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label data-field={field} className="theme-field -mx-2 flex cursor-pointer items-center gap-3 rounded-lg px-2 py-1">
      <span className="min-w-0 flex-1">
        <span className="block text-[13px] font-medium">{label}</span>
        {hint && <span className="block text-[12px] text-muted-foreground">{hint}</span>}
      </span>
      <Switch checked={checked} onChange={onChange} label={label} />
    </label>
  );
}

const Divider = () => <hr className="border-border" />;

/* ---------- controls ---------- */

const HEX = /^#[0-9a-f]{6}$/i;

/** A swatch and its hex code, in the shape of a text field. */
function ColorInput({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const [text, setText] = React.useState(value);
  React.useEffect(() => setText(value), [value]); // eslint-disable-line react-hooks/set-state-in-effect
  return (
    <div className="flex h-8 items-center gap-2 rounded-lg border border-input bg-background pl-1 pr-2.5 shadow-[0_1px_1px_rgb(0_0_0/0.04)] focus-within:border-foreground/40 focus-within:ring-2 focus-within:ring-foreground/10">
      <span className="relative size-6 shrink-0 overflow-hidden rounded-md border border-black/10" style={{ background: value }}>
        <input type="color" value={value} onChange={(e) => onChange(e.target.value)} aria-label={`${label} colour`} className="absolute inset-0 cursor-pointer opacity-0" />
      </span>
      <input
        value={text}
        aria-label={`${label} hex code`}
        onChange={(e) => (setText(e.target.value), HEX.test(e.target.value) && onChange(e.target.value.toLowerCase()))}
        onBlur={() => setText(value)}
        spellCheck={false}
        className="w-full min-w-0 bg-transparent font-mono text-[12.5px] uppercase outline-none"
      />
    </div>
  );
}

/** Preset swatches plus "any colour". */
function ColorChoice({ value, presets, onChange, light }: { value: string; presets: { label: string; hex: string }[]; onChange: (v: string) => void; light?: boolean }) {
  const custom = !presets.some((a) => a.hex === value);
  const ring = "ring-offset-2 ring-offset-background";
  return (
    <div className="flex flex-wrap items-center gap-2">
      {presets.map((a) => {
        const on = value === a.hex;
        return (
          <Tip key={a.hex} label={a.label}>
            <button
              type="button"
              aria-label={a.label}
              aria-pressed={on}
              onClick={() => onChange(a.hex)}
              className={cn("grid size-7 place-items-center rounded-full", ring, light && "border border-black/15", on && "ring-2 ring-foreground")}
              style={{ background: a.hex }}
            >
              {on && <Check className={cn("size-3.5", light ? "text-black" : "text-white")} />}
            </button>
          </Tip>
        );
      })}
      <Tip label={custom ? `Custom ${value}` : "Any colour"}>
        <label
          className={cn("relative grid size-7 cursor-pointer place-items-center rounded-full border border-black/10", ring, custom && "ring-2 ring-foreground")}
          style={{ background: custom ? value : light ? "conic-gradient(#f6f1e7, #fff8dc, #eef2f0, #ece6f2, #f6f1e7)" : "conic-gradient(#c8102e, #9a6f0e, #4a6b23, #0d6a6a, #24508f, #6a2f80, #c8102e)" }}
        >
          <input type="color" aria-label="Any colour" value={value} onChange={(e) => onChange(e.target.value)} className="absolute inset-0 cursor-pointer opacity-0" />
          {custom && <Check className={cn("size-3.5", contrast(value, "#000000") > 8 ? "text-black" : "text-white")} />}
        </label>
      </Tip>
      {custom && <span className="font-mono text-[12px] uppercase text-muted-foreground">{value}</span>}
    </div>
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
