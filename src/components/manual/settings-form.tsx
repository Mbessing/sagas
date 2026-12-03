"use client";

import * as React from "react";
import { dump, load } from "js-yaml";
import { Check, Code2, Hash, ListOrdered, Minus, Palette, Shapes, Square } from "lucide-react";
import { ACCENTS, type ManualSettings } from "@/lib/manual/types";
import { Button, Field, Segmented, TextArea, TextInput, Tip } from "./ui";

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
 * Manual settings: the few choices that apply to the whole document, kept short so every Saga keeps the
 * house style. Opens from File → Manual settings as a dialog; nothing changes until Apply.
 */
export function ManualSettingsBody({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const s = read(value);
  const set = (k: keyof ManualSettings, v: unknown) => onChange(setYamlKey(value, k, v));
  return (
    <div className="grid gap-5">
      <section>
        <p className="mb-1 text-[12px] font-medium text-muted-foreground">Look</p>
        <Row label="Ornaments" hint="Norse fits Norse Sagas only">
          <Segmented
            value={s.ornaments === false ? "simple" : "norse"}
            onChange={(v) => set("ornaments", v === "simple" ? false : "")}
            options={[
              { id: "norse", label: "Norse", icon: <Shapes />, tip: "Interlace bands, rune dividers, knot frames" },
              { id: "simple", label: "Simple", icon: <Minus />, tip: "Plain rules, for any setting" },
            ]}
          />
        </Row>
        <Row label="Accent colour">
          <div className="flex items-center gap-1.5">
            {ACCENTS.map((a) => {
              const on = (s.accent ?? "red") === a.id;
              return (
                <Tip key={a.id} label={a.label}>
                  <button
                    type="button"
                    aria-label={a.label}
                    aria-pressed={on}
                    onClick={() => set("accent", a.id === "red" ? "" : a.id)}
                    className="grid size-6 place-items-center rounded-full ring-offset-2 ring-offset-background aria-pressed:ring-2 aria-pressed:ring-foreground"
                    style={{ background: a.hex }}
                  >
                    {on && <Check className="size-3.5 text-white" />}
                  </button>
                </Tip>
              );
            })}
          </div>
        </Row>
        <Row label="Paper">
          <Segmented
            value={s.paper === "white" ? "white" : "tinted"}
            onChange={(v) => set("paper", v === "white" ? "white" : "")}
            options={[
              { id: "tinted", label: "Bone tint", icon: <Palette /> },
              { id: "white", label: "White", icon: <Square />, tip: "For cream paper stock" },
            ]}
          />
        </Row>
        <Row label="Hand-inked lines" hint="Boxes and rules look drawn">
          <Switch checked={s.sketch === true} onChange={(v) => set("sketch", v ? true : "")} label="Hand-inked lines" />
        </Row>
      </section>
      <section className="border-t border-border pt-4">
        <p className="mb-1 text-[12px] font-medium text-muted-foreground">Pages</p>
        <Row label="Page footer">
          <Segmented
            value={s.footer === "timeline" ? "timeline" : "page-number"}
            onChange={(v) => set("footer", v === "timeline" ? "timeline" : "")}
            options={[
              { id: "timeline", label: "Scene timeline", icon: <ListOrdered /> },
              { id: "page-number", label: "Page number", icon: <Hash /> },
            ]}
          />
        </Row>
        <Row label="Scene tabs" hint="Numbered tabs on the page edge">
          <Switch checked={s.tabs !== false} onChange={(v) => set("tabs", v ? "" : false)} label="Scene tabs" />
        </Row>
        <Row label="Art frames" hint="Where scene art will go">
          <Switch checked={s.artPlaceholders !== false} onChange={(v) => set("artPlaceholders", v ? "" : false)} label="Art frames" />
        </Row>
      </section>
    </div>
  );
}

function Row({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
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

function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative h-5 w-9 rounded-full transition-colors ${checked ? "bg-foreground" : "bg-muted-foreground/30"}`}
    >
      <span className={`absolute top-0.5 size-4 rounded-full bg-background transition-transform ${checked ? "translate-x-[18px]" : "translate-x-0.5"}`} />
    </button>
  );
}
