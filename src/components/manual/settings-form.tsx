"use client";

import * as React from "react";
import { dump, load } from "js-yaml";
import { Check, Code2, ExternalLink } from "lucide-react";
import type { ManualSettings } from "@/lib/manual/types";
import { LOOK_KEYS, type Theme } from "@/lib/manual/themes";
import { Button, Field, TextArea, TextInput } from "./ui";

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
        </div>

        <p className="mt-8 border-b border-border pb-2 text-[13px] font-medium">At the table</p>
        <div className="mt-4 grid grid-cols-3 gap-3">
          {text("players", "Players", "3–6")}
          {text("level", "Level", "5")}
          {text("length", "Length", "3–4 hours")}
        </div>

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
      <ThemeSwatch theme={t} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[13px] font-medium">{t.name}</span>
        <span className="block truncate text-[12px] text-muted-foreground">
          {t.ornaments === "norse" ? "Norse ornaments" : "Simple rules"} · {t.paper === "white" ? "white" : "bone"}
        </span>
      </span>
      {selected && <Check className="size-4 shrink-0" />}
    </button>
  );
}

export function ThemeSwatch({ theme: t, size = 36 }: { theme: Pick<Theme, "accent" | "paper" | "ornaments">; size?: number }) {
  return (
    <span
      aria-hidden
      className="relative shrink-0 overflow-hidden rounded-md border border-black/10"
      style={{ width: size, height: size * 1.3, background: t.paper === "white" ? "#fff" : "#f3ede2" }}
    >
      <span className="absolute inset-x-[18%] top-[22%] h-[9%]" style={{ background: "#111" }} />
      <span className="absolute inset-x-[18%] top-[36%]" style={{ height: t.ornaments === "norse" ? 3 : 1.5, background: t.accent }} />
      <span className="absolute inset-x-[18%] top-[50%] h-px bg-black/30" />
      <span className="absolute inset-x-[18%] top-[60%] h-px bg-black/30" />
      <span className="absolute left-[18%] right-[40%] top-[70%] h-px bg-black/30" />
      <span className="absolute right-0 top-[30%] h-[16%] w-[10%]" style={{ background: t.accent }} />
    </span>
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

export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative h-5 w-9 rounded-full transition-colors ${checked ? "bg-foreground" : "bg-muted-foreground/30"}`}
    >
      <span className={`absolute left-0 top-0.5 size-4 rounded-full bg-background transition-transform ${checked ? "translate-x-[18px]" : "translate-x-0.5"}`} />
    </button>
  );
}
