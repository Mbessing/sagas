"use client";

import * as React from "react";
import { dump, load } from "js-yaml";
import { Check, Code2, ExternalLink } from "lucide-react";
import type { ManualSettings } from "@/lib/manual/types";
import { LOOK_KEYS, themeSummary, type Theme } from "@/lib/manual/themes";
import { Button, Field, Switch, TextArea, TextInput } from "./ui";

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

/** Box art already on the site, offered as cover images. */
const COVER_IMAGES = ["/images/poster-stealing-mjolnir.jpg", "/images/poster-day-zero-v2.jpg", "/images/poster-nine-days-dead.jpg"];

export function SettingsForm({ value, onChange, onShowText, error }: { value: string; onChange: (v: string) => void; onShowText: () => void; error?: string }) {
  const s = read(value);
  const str = (k: keyof ManualSettings) => (s[k] === undefined || s[k] === null ? "" : String(s[k]));
  const set = (k: keyof ManualSettings, v: unknown) => onChange(setYamlKey(value, k, v));
  const text = (k: keyof ManualSettings, label: string, placeholder?: string, hint?: string) => (
    <Field label={label} hint={hint}>
      <TextInput value={str(k)} placeholder={placeholder} onChange={(e) => set(k, e.target.value)} />
    </Field>
  );

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-xl px-7 py-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold">Title page</h2>
          </div>
          <Button onClick={onShowText}>
            <Code2 /> Edit as text
          </Button>
        </div>
        {error && <p className="mt-4 border-l-2 border-primary bg-muted px-3 py-2 text-[13px]">{error}</p>}

        <p className="mt-8 border-b border-border pb-2 text-[13px] font-medium">Cover</p>
        <div className="mt-4 grid gap-4">
          {text("title", "Title", "Stealing Mjölnir")}
          <div className="grid grid-cols-2 gap-3">
            {text("subtitle", "Subtitle", "DM manual")}
            {text("series", "Series line", "A Sagas one-shot")}
          </div>
          <Field label="Tagline">
            <TextArea rows={2} value={str("tagline")} onChange={(e) => set("tagline", e.target.value)} />
          </Field>
          <Field label="Cover image" hint="The box art, behind the title. A path on this site or an https link">
            <TextInput list="cover-images" value={str("cover")} placeholder="/images/poster-stealing-mjolnir.jpg" onChange={(e) => set("cover", e.target.value)} />
            <datalist id="cover-images">
              {COVER_IMAGES.map((u) => (
                <option key={u} value={u} />
              ))}
            </datalist>
          </Field>
          {str("cover") && (
            <label className="flex cursor-pointer items-center justify-between gap-3 text-[13px]">
              <span>
                <span className="block font-medium">Title on top of the image</span>
                <span className="block text-[12px] text-muted-foreground">Switch off when the box art already shows the title</span>
              </span>
              <Switch checked={s.coverText !== false} onChange={(on) => set("coverText", on ? "" : false)} label="Title on top of the image" />
            </label>
          )}
        </div>

        <p className="mt-8 border-b border-border pb-2 text-[13px] font-medium">At the table</p>
        <div className="mt-4 grid grid-cols-3 gap-3">
          {text("players", "Players", "3–6")}
          {text("level", "Level", "5")}
          {text("length", "Length", "3–4 hours")}
        </div>
        <label className="mt-4 flex cursor-pointer items-center justify-between gap-3 text-[13px]">
          <span>
            <span className="block font-medium">Icons on creatures, items and spells</span>
            <span className="block text-[12px] text-muted-foreground">A block can still hide its own icon</span>
          </span>
          <Switch checked={s.icons !== false} onChange={(on) => set("icons", on ? "" : false)} label="Icons on creatures, items and spells" />
        </label>

        <p className="mt-8 border-b border-border pb-2 text-[13px] font-medium">Edition</p>
        <div className="mt-4 grid grid-cols-2 gap-3">
          {text("version", "Version", "0.1")}
          {text("date", "Date", "December 2026")}
        </div>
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
