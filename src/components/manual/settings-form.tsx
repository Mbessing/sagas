"use client";

import * as React from "react";
import { dump, load } from "js-yaml";
import { Check, ExternalLink, ImagePlus, Loader2, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { adventureLine } from "@/lib/manual/render";
import { uploadImage } from "./block-forms";
import type { ManualSettings } from "@/lib/manual/types";
import { LOOK_KEYS, themeSummary, type Theme } from "@/lib/manual/themes";
import { Button, Field, Switch, TextArea, TextInput, Tip } from "./ui";

/**
 * The title page as a form (StyleSettings below holds the manual-wide look). Each change rewrites only its own line of manual.yml,
 * so comments and order in the file stay as they are.
 */
export function setYamlKey(text: string, key: string, value: unknown) {
  const lines = text.split("\n");
  const at = lines.findIndex((l) => new RegExp(`^${key}\\s*:`).test(l));
  const empty = value === "" || value === undefined || value === null;
  const line = empty ? null : dump({ [key]: value }, { lineWidth: -1 }).trimEnd();
  if (at >= 0) {
    if (line === null) lines.splice(at, 1);
    else lines[at] = line;
  } else if (line !== null) {
    while (lines.length && lines[lines.length - 1] === "") lines.pop();
    lines.push(line, "");
  }
  return lines.join("\n");
}

function read(text: string): Partial<ManualSettings> {
  try {
    return (load(text) ?? {}) as Partial<ManualSettings>;
  } catch {
    return {};
  }
}

/** Where each field prints, so focusing it can point the preview there. */
const SPOT: Record<string, string> = {
  title: ".tp-title, .ht-title",
  subtitle: ".tp-subtitle, .ht-subtitle",
  series: ".tp-series, .ht-series",
  tagline: ".tp-tagline",
  cover: ".title-page",
  players: ".ht-facts, .tp-facts, .bc-facts",
  level: ".ht-facts, .tp-facts, .bc-facts",
  length: ".tp-facts, .bc-facts, .glance-bar",
  back: ".bc-main",
  backImage: ".back-cover",
  barcode: ".bc-barcode",
  version: ".imprint-edition",
  date: ".imprint-edition",
};

/** A heading over a group of fields, like the other forms. */
const Group = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="mt-10 first:mt-8">
    <h3 className="border-b border-border pb-2 text-[13px] font-medium">{title}</h3>
    <div className="mt-5 grid gap-4">{children}</div>
  </section>
);

/** A switch with its label on the left, one line. */
const SwitchRow = ({ label, hint, checked, onChange }: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void }) => (
  <div className="flex items-center justify-between gap-3 text-[13px]">
    <span>
      <span className="block font-medium">{label}</span>
      {hint && <span className="block text-[12px] text-muted-foreground">{hint}</span>}
    </span>
    <Switch checked={checked} onChange={onChange} label={label} />
  </div>
);

/** A page-shaped image well: drop or click to upload, then Replace or Remove. The path itself lives in Code. */
function ArtPicker({ value, onChange, slug, name, label }: { value: string; onChange: (v: string) => void; slug: string; name: string; label: string }) {
  const file = React.useRef<HTMLInputElement>(null);
  const [busy, setBusy] = React.useState(false);
  const [over, setOver] = React.useState(false);
  const [error, setError] = React.useState("");
  const shown = /^(\/|https:\/\/)/.test(value) ? value : "";
  const choose = async (f?: File) => {
    if (!f) return;
    if (!/^image\/(png|jpeg|webp)$/.test(f.type)) return setError("Use a JPG, PNG or WebP image.");
    setBusy(true);
    setError("");
    try {
      onChange(await uploadImage(slug, f, name, 2600));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="grid content-start gap-1.5">
      <input ref={file} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={(e) => (choose(e.target.files?.[0]), (e.target.value = ""))} />
      <div
        className="group relative"
        onDragOver={(e) => (e.preventDefault(), setOver(true))}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => (e.preventDefault(), setOver(false), choose(e.dataTransfer.files?.[0]))}
      >
        <button
          type="button"
          aria-label={shown ? `Replace ${label}` : `Add ${label}`}
          onClick={() => file.current?.click()}
          className={cn(
            "relative grid aspect-[210/297] w-full place-items-center overflow-hidden rounded-lg border text-muted-foreground transition-colors",
            shown ? "border-border" : "border-dashed border-foreground/25 bg-muted/60 hover:border-foreground/45 hover:text-foreground",
            over && "border-solid border-foreground/60 bg-muted",
          )}
        >
          {shown ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={shown} alt="" className="absolute inset-0 size-full object-cover" />
          ) : (
            <span className="grid justify-items-center gap-1 px-2 text-center text-[12px] leading-tight">
              <ImagePlus className="size-5" />
              Add image
            </span>
          )}
          {busy && (
            <span className="absolute inset-0 grid place-items-center bg-black/45 text-white">
              <Loader2 className="size-5 animate-spin" />
            </span>
          )}
        </button>
        {shown && !busy && (
          <div className="absolute right-1.5 top-1.5 flex gap-1 opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100">
            {[
              { l: "Replace image", i: <ImagePlus />, f: () => file.current?.click() },
              { l: "Remove image", i: <Trash2 />, f: () => onChange("") },
            ].map((x) => (
              <Tip key={x.l} label={x.l}>
                <button
                  type="button"
                  aria-label={x.l}
                  onClick={x.f}
                  className="grid size-7 place-items-center rounded-md bg-background/90 text-foreground shadow-sm backdrop-blur hover:bg-background [&_svg]:size-3.5"
                >
                  {x.i}
                </button>
              </Tip>
            ))}
          </div>
        )}
      </div>
      {error && <p className="text-[11.5px] leading-snug text-destructive">{error}</p>}
    </div>
  );
}

export function SettingsForm({
  value,
  onChange,
  error,
  slug,
  onSpot,
}: {
  value: string;
  onChange: (v: string) => void;
  error?: string;
  slug: string;
  /** A field got focus (its selector on the pages), or focus left the form (null). */
  onSpot?: (selector: string | null) => void;
}) {
  const s = read(value);
  const str = (k: keyof ManualSettings) => (s[k] === undefined || s[k] === null ? "" : String(s[k]));
  const set = (k: keyof ManualSettings, v: unknown) => onChange(setYamlKey(value, k, v));
  const text = (k: keyof ManualSettings, label: string, placeholder?: string, hint?: string) => (
    <Field label={label} hint={hint}>
      <TextInput data-spot={k} value={str(k)} placeholder={placeholder} onChange={(e) => set(k, e.target.value)} />
    </Field>
  );
  const line = adventureLine(s);

  return (
    <div
      className="h-full overflow-y-auto"
      onFocus={(e) => {
        const k = (e.target as HTMLElement).closest("[data-spot]")?.getAttribute("data-spot");
        onSpot?.(k && SPOT[k] ? SPOT[k] : null);
      }}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget as Node | null) && onSpot?.(null)}
    >
      <div className="mx-auto max-w-xl px-7 py-8">
        <h2 className="text-lg font-semibold">Covers &amp; title page</h2>
        <p className="mt-1 text-[13px] text-muted-foreground">The words and art. The theme sets the look.</p>
        {error && <p className="mt-4 border-l-2 border-primary bg-muted px-3 py-2 text-[13px]">{error}</p>}

        <Group title="Front cover">
          <div className="grid grid-cols-[120px_1fr] gap-6">
            <div data-spot="cover">
              <ArtPicker value={str("cover")} onChange={(v) => set("cover", v)} slug={slug} name="cover" label="cover art" />
            </div>
            <div className="grid content-start gap-4">
              {text("title", "Title", "Title of the adventure")}
              {text("subtitle", "Subtitle", "DM manual")}
              {text("series", "Series", "Optional")}
            </div>
          </div>
          <Field label="Tagline">
            <TextArea data-spot="tagline" rows={2} value={str("tagline")} placeholder="One line that sells the night" onChange={(e) => set("tagline", e.target.value)} />
          </Field>
          {str("cover") && (
            <SwitchRow label="Title on the art" hint="Off when the art already shows it" checked={s.coverText !== false} onChange={(on) => set("coverText", on ? "" : false)} />
          )}
        </Group>

        <Group title="At the table">
          <div className="grid grid-cols-3 gap-3">
            {text("players", "Players", "3–6")}
            {text("level", "Level", "5")}
            {text("length", "Length", "3–4 hours")}
          </div>
          {line && (
            <p className="-mt-2 text-[12px] text-muted-foreground">
              Title page: <span className="italic">{line}</span>
            </p>
          )}
        </Group>

        <Group title="Back cover">
          <div className="grid grid-cols-[120px_1fr] gap-6">
            <div data-spot="backImage">
              <ArtPicker value={str("backImage")} onChange={(v) => set("backImage", v)} slug={slug} name="back-cover" label="back cover art" />
            </div>
            <Field label="Blurb" className="flex flex-col">
              <TextArea
                data-spot="back"
                className="min-h-[148px] flex-1"
                value={str("back")}
                placeholder="A few lines that make someone want to play it."
                onChange={(e) => set("back", e.target.value)}
              />
            </Field>
          </div>
          <div data-spot="barcode">
            <SwitchRow label="Barcode space" hint="A white box for print" checked={s.barcode === true} onChange={(on) => set("barcode", on ? true : "")} />
          </div>
        </Group>

        <Group title="Edition">
          <div className="grid grid-cols-2 gap-3">
            {text("version", "Version", "0.1")}
            {text("date", "Date", "December 2026")}
          </div>
        </Group>
      </div>
    </div>
  );
}

/**
 * Manual settings: which theme the manual uses. The theme holds the whole look (colour, ornaments,
 * paper, footer, tabs, art frames); themes are made and changed on the Themes page.
 */
/** The theme a manual names, and the look keys it sets itself (which win over the theme). */
export function themeOf(value: string) {
  const s = read(value);
  return { current: typeof s.theme === "string" ? s.theme : "", overrides: LOOK_KEYS.filter((k) => s[k] !== undefined) };
}
/** Clear the manual's own look keys, so the theme decides. */
export const clearLook = (value: string) => LOOK_KEYS.reduce((text, k) => setYamlKey(text, k, ""), value);
/** Use this theme (and drop the manual's own look keys). */
export const withThemeId = (value: string, id: string) => clearLook(setYamlKey(value, "theme", id));

export function ManualSettingsBody({ value, onChange, themes }: { value: string; onChange: (v: string) => void; themes: Theme[] }) {
  const s = read(value);
  const current = typeof s.theme === "string" ? s.theme : "";
  const overrides = LOOK_KEYS.filter((k) => s[k] !== undefined);
  const pick = (id: string) => onChange(LOOK_KEYS.reduce((text, k) => setYamlKey(text, k, ""), setYamlKey(value, "theme", id)));
  return (
    <div className="grid gap-3">
      <div className="flex items-center justify-between">
        <p className="text-[13px] font-medium">Theme</p>
        <a href="/manual/themes" target="_blank" className="inline-flex items-center gap-1 text-[12px] text-muted-foreground hover:text-foreground">
          Edit themes <ExternalLink className="size-3" />
        </a>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {themes.map((t) => (
          <ThemeCard key={t.id} theme={t} selected={current === t.id} onClick={() => pick(t.id)} />
        ))}
      </div>
      {!themes.length && <p className="text-[13px] text-muted-foreground">No themes yet. Make one on the Themes page.</p>}
      {current && !themes.some((t) => t.id === current) && <p className="text-[13px] text-primary">The theme &ldquo;{current}&rdquo; doesn&apos;t exist any more. Pick another.</p>}
      {overrides.length > 0 && (
        <div className="flex items-center justify-between gap-3 rounded-md bg-muted px-3 py-2 text-[12px]">
          <span>This manual sets its own {overrides.join(", ")}, which win over the theme.</span>
          <Button onClick={() => onChange(LOOK_KEYS.reduce((text, k) => setYamlKey(text, k, ""), value))}>Use the theme</Button>
        </div>
      )}
    </div>
  );
}

/** A small picture of a theme: its colour, ornament style and paper. */
export function ThemeCard({ theme: t, selected, onClick }: { theme: Theme; selected?: boolean; onClick?: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className="group flex items-center gap-3 rounded-lg border border-border p-2 text-left hover:bg-muted aria-pressed:border-foreground aria-pressed:ring-1 aria-pressed:ring-foreground"
    >
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[13px] font-medium">{t.name}</span>
        <span className="block truncate text-[12px] text-muted-foreground">
          {themeSummary(t)}
        </span>
      </span>
      {selected && <Check className="size-4 shrink-0" />}
    </button>
  );
}

export function Row({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[150px_1fr] items-center gap-4 py-2">
      <div>
        <p className="text-[13px] font-medium">{label}</p>
        {hint && <p className="text-[12px] text-muted-foreground">{hint}</p>}
      </div>
      <div className="justify-self-start">{children}</div>
    </div>
  );
}

export { Switch };
