"use client";

import * as React from "react";
import { AlertTriangle, Check, ChevronRight, ImageUp, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";
import { DEFAULT_THEME, PAPERS, type Theme, type ThemeColors } from "@/lib/manual/themes";
import { ACCENTS } from "@/lib/manual/types";
import { FONTS, FONT_ROLES, fontStack } from "@/lib/manual/fonts";
import { ORNAMENT_SETS, SLOTS } from "@/lib/manual/ornaments";
import { contrast } from "@/lib/manual/theme-css";
import { Row, Switch } from "./settings-form";
import { IconButton, Segmented, Select, TextInput, Tip } from "./ui";

type Group = "colors" | "fonts" | "paper" | "ornaments" | "page" | "boxes";

const COLOR_FIELDS: { key: keyof ThemeColors; label: string }[] = [
  { key: "ink", label: "Text" },
  { key: "paper", label: "Page" },
  { key: "box", label: "Boxes" },
  { key: "card", label: "Cards" },
  { key: "dark", label: "Dark strips" },
  { key: "onDark", label: "Text on dark" },
  { key: "onDarkSoft", label: "Soft text on dark" },
  { key: "onDarkMuted", label: "Quiet text on dark" },
  { key: "darkLine", label: "Lines on dark" },
  { key: "onAccent", label: "Text on colour" },
  { key: "muted", label: "Quiet text" },
  { key: "line", label: "Outlines" },
  { key: "lineSoft", label: "Table lines" },
];

/** Every setting of a theme, in six groups, each with a reset to the house default. */
export function ThemeFields({ theme: t, onChange }: { theme: Theme; onChange: (patch: Partial<Theme>) => void }) {
  const set = <G extends Group>(g: G, patch: Partial<Theme[G]>) => onChange({ [g]: { ...t[g], ...patch } } as Partial<Theme>);
  const isDefault = (g: Group) => JSON.stringify(t[g]) === JSON.stringify(DEFAULT_THEME[g]);
  const reset = (g: Group) => onChange({ [g]: DEFAULT_THEME[g] } as Partial<Theme>);
  const c = t.colors;
  const paperPreset = PAPERS.find((p) => p.colors.paper === c.paper && p.colors.box === c.box && p.colors.card === c.card)?.id ?? "custom";
  const warnings = [
    contrast(c.ink, c.paper) < 7 && "Text is hard to read on the page.",
    contrast(c.accent, c.paper) < 3 && "The colour is faint on the page.",
    contrast(c.onDark, c.dark) < 4.5 && "Text on dark strips is hard to read.",
    contrast(c.onAccent, c.accent) < 3 && "Text on the colour is hard to read.",
  ].filter(Boolean) as string[];
  const ornamentSet = ORNAMENT_SETS.find((s) => s.id === t.ornaments.set) ?? ORNAMENT_SETS[0];

  return (
    <div className="mt-2">
      <Section title="Colour" changed={!isDefault("colors")} onReset={() => reset("colors")}>
        <Row label="Accent" hint="Headings, rules, ornaments">
          <AccentPicker value={c.accent} onChange={(v) => set("colors", { accent: v })} />
        </Row>
        <Row label="Paper">
          <Segmented
            value={paperPreset}
            onChange={(id) => {
              const p = PAPERS.find((x) => x.id === id);
              if (p) onChange({ colors: { ...c, ...p.colors }, paper: { ...t.paper, texture: p.texture } });
            }}
            options={[...PAPERS.map((p) => ({ id: p.id, label: p.label })), ...(paperPreset === "custom" ? [{ id: "custom", label: "Custom" }] : [])]}
          />
        </Row>
        <More label="All colours">
          <div className="grid grid-cols-2 gap-x-3 gap-y-2 pt-1">
            {COLOR_FIELDS.map((f) => (
              <ColorField key={f.key} label={f.label} value={c[f.key]} onChange={(v) => set("colors", { [f.key]: v })} />
            ))}
          </div>
        </More>
        {warnings.length > 0 && (
          <div className="mt-2 flex gap-2 rounded-md bg-amber-500/10 px-3 py-2 text-[12.5px] text-amber-800 dark:text-amber-300">
            <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
            <span>{warnings.join(" ")}</span>
          </div>
        )}
      </Section>

      <Section title="Type" changed={!isDefault("fonts")} onReset={() => reset("fonts")}>
        {FONT_ROLES.map((r) => (
          <Row key={r.id} label={r.label} hint={r.hint}>
            <Select
              aria-label={r.label}
              value={t.fonts[r.id]}
              onChange={(e) => set("fonts", { [r.id]: e.target.value })}
              options={[...FONTS.filter((f) => f.roles.includes(r.id)), ...FONTS.filter((f) => !f.roles.includes(r.id))].map((f) => ({ value: f.id, label: f.family }))}
              style={{ fontFamily: fontStack(t.fonts[r.id]) }}
            />
          </Row>
        ))}
      </Section>

      <Section title="Texture" changed={!isDefault("paper")} onReset={() => reset("paper")}>
        <Row label="Paper texture" hint="A faint mottle on every page">
          <Switch checked={t.paper.texture} onChange={(v) => set("paper", { texture: v })} label="Paper texture" />
        </Row>
        <Row label="Box grain" hint="Fine grain on filled boxes">
          <Switch checked={t.paper.grain} onChange={(v) => set("paper", { grain: v })} label="Box grain" />
        </Row>
      </Section>

      <Section title="Ornaments" changed={!isDefault("ornaments")} onReset={() => reset("ornaments")}>
        <Row label="Set">
          <Segmented value={t.ornaments.set} onChange={(v) => set("ornaments", { set: v, off: [] })} options={ORNAMENT_SETS.map((s) => ({ id: s.id, label: s.name }))} />
        </Row>
        <div className="grid gap-0.5 pb-1">
          {SLOTS.filter((s) => ornamentSet.slots[s.id]).map((s) => {
            const on = !t.ornaments.off.includes(s.id);
            return (
              <label key={s.id} className="flex cursor-pointer items-center gap-2.5 rounded-md px-1 py-1 text-[13px] hover:bg-muted">
                <input
                  type="checkbox"
                  checked={on}
                  onChange={() => set("ornaments", { off: on ? [...t.ornaments.off, s.id] : t.ornaments.off.filter((x) => x !== s.id) })}
                  className="size-3.5 accent-[var(--primary)]"
                />
                {s.label}
              </label>
            );
          })}
          <p className="px-1 pt-1 text-[12px] text-muted-foreground">Anything unticked gets a plain rule.</p>
        </div>
      </Section>

      <Section title="Page" changed={!isDefault("page")} onReset={() => reset("page")}>
        <Row label="Brand" hint="Cover, running head, last page">
          <TextInput value={t.page.brand} onChange={(e) => set("page", { brand: e.target.value })} placeholder="None" />
        </Row>
        <Row label="Logo">
          <LogoPicker value={t.page.logo} onChange={(v) => set("page", { logo: v })} />
        </Row>
        <Row label="Last page line" hint="Under the brand">
          <TextInput value={t.page.colophon} onChange={(e) => set("page", { colophon: e.target.value })} placeholder="None" />
        </Row>
        <Row label="Cover badge">
          <TextInput value={t.page.badge} onChange={(e) => set("page", { badge: e.target.value })} placeholder="None" />
        </Row>
        <Row label="Running head" hint="Top of left pages">
          <Segmented
            value={t.page.runningHead}
            onChange={(v) => set("page", { runningHead: v })}
            options={[
              { id: "brand-title", label: "Brand + title" },
              { id: "title", label: "Title" },
              { id: "none", label: "None" },
            ]}
          />
        </Row>
        <Row label="Page footer">
          <Segmented
            value={t.page.footer}
            onChange={(v) => set("page", { footer: v })}
            options={[
              { id: "timeline", label: "Timeline", tip: "Every scene along the foot of the page" },
              { id: "page-number", label: "Number" },
            ]}
          />
        </Row>
        <Row label="Scene tabs" hint="Numbered tabs on the page edge">
          <Switch checked={t.page.tabs} onChange={(v) => set("page", { tabs: v })} label="Scene tabs" />
        </Row>
        <Row label="Drop caps" hint="Big first letter in chapters">
          <Switch checked={t.page.dropcap} onChange={(v) => set("page", { dropcap: v })} label="Drop caps" />
        </Row>
        <Row label="Art frames" hint="Where scene art will go">
          <Switch checked={t.page.artPlaceholders} onChange={(v) => set("page", { artPlaceholders: v })} label="Art frames" />
        </Row>
      </Section>

      <Section title="Boxes" changed={!isDefault("boxes")} onReset={() => reset("boxes")}>
        <Row label="Style">
          <Segmented
            value={t.boxes.style}
            onChange={(v) => set("boxes", { style: v })}
            options={[
              { id: "filled", label: "Filled" },
              { id: "outlined", label: "Outlined" },
            ]}
          />
        </Row>
        <Row label="Corners">
          <Segmented
            value={t.boxes.corners}
            onChange={(v) => set("boxes", { corners: v })}
            options={[
              { id: "square", label: "Square" },
              { id: "rounded", label: "Rounded" },
            ]}
          />
        </Row>
        <Row label="Header strips" hint="NPCs, tables, stat blocks">
          <Segmented
            value={t.boxes.headers}
            onChange={(v) => set("boxes", { headers: v })}
            options={[
              { id: "dark", label: "Dark" },
              { id: "accent", label: "Colour" },
            ]}
          />
        </Row>
      </Section>
    </div>
  );
}

function Section({ title, changed, onReset, children }: { title: string; changed: boolean; onReset: () => void; children: React.ReactNode }) {
  return (
    <section className="mt-6">
      <div className="flex h-8 items-center justify-between border-b border-border">
        <h2 className="text-[13px] font-medium">{title}</h2>
        {changed && (
          <IconButton label="Reset to default" className="size-7 [&_svg]:size-3.5" onClick={onReset}>
            <RotateCcw />
          </IconButton>
        )}
      </div>
      <div className="pt-1">{children}</div>
    </section>
  );
}

function More({ label, children }: { label: string; children: React.ReactNode }) {
  const [open, setOpen] = React.useState(false);
  return (
    <div className="py-1">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex h-7 items-center gap-1 rounded-md text-[13px] text-muted-foreground hover:text-foreground">
        <ChevronRight className={cn("size-4 transition-transform", open && "rotate-90")} />
        {label}
      </button>
      {open && children}
    </div>
  );
}

const HEX = /^#[0-9a-f]{6}$/i;

function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const [text, setText] = React.useState(value);
  React.useEffect(() => setText(value), [value]); // eslint-disable-line react-hooks/set-state-in-effect
  return (
    <label className="flex min-w-0 items-center gap-2">
      <span className="relative size-7 shrink-0 overflow-hidden rounded-md border border-border" style={{ background: value }}>
        <input type="color" value={value} onChange={(e) => onChange(e.target.value)} aria-label={label} className="absolute inset-0 cursor-pointer opacity-0" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[12px] text-muted-foreground">{label}</span>
        <input
          value={text}
          onChange={(e) => (setText(e.target.value), HEX.test(e.target.value) && onChange(e.target.value.toLowerCase()))}
          spellCheck={false}
          className="w-full bg-transparent font-mono text-[12px] outline-none"
        />
      </span>
    </label>
  );
}

function AccentPicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const custom = !ACCENTS.some((a) => a.hex === value);
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {ACCENTS.map((a) => {
        const on = value === a.hex;
        return (
          <Tip key={a.id} label={a.label}>
            <button
              type="button"
              aria-label={a.label}
              aria-pressed={on}
              onClick={() => onChange(a.hex)}
              className="grid size-6 place-items-center rounded-full ring-offset-2 ring-offset-background aria-pressed:ring-2 aria-pressed:ring-foreground"
              style={{ background: a.hex }}
            >
              {on && <Check className="size-3.5 text-white" />}
            </button>
          </Tip>
        );
      })}
      <Tip label={custom ? value : "Any colour"}>
        <label
          className={cn("relative grid size-6 cursor-pointer place-items-center rounded-full ring-offset-2 ring-offset-background", custom && "ring-2 ring-foreground")}
          style={{ background: custom ? value : "conic-gradient(#c8102e, #9a6f0e, #4a6b23, #0d6a6a, #24508f, #6a2f80, #c8102e)" }}
        >
          <input type="color" aria-label="Any colour" value={value} onChange={(e) => onChange(e.target.value)} className="absolute inset-0 cursor-pointer opacity-0" />
        </label>
      </Tip>
    </div>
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
      <div className="flex items-center gap-1.5">
        <Segmented
          value={custom ? "image" : value}
          onChange={(v) => (v === "image" ? file.current?.click() : onChange(v))}
          options={[
            { id: "raven", label: "Raven" },
            { id: "none", label: "None" },
            { id: "image", label: "Image", icon: <ImageUp /> },
          ]}
        />
        {custom && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={value} alt="" className="size-7 rounded border border-border object-contain p-0.5" />
        )}
      </div>
      <input ref={file} type="file" accept="image/svg+xml,image/png,image/jpeg,image/webp" hidden onChange={(e) => (upload(e.target.files?.[0]), (e.target.value = ""))} />
      {error && <p className="mt-1 text-[12px] text-primary">{error}</p>}
    </div>
  );
}
