"use client";

import * as React from "react";
import { dump, load } from "js-yaml";
import { Code2 } from "lucide-react";
import type { ManualSettings } from "@/lib/manual/types";
import { Field, Segmented, TextArea, TextInput, Toggle } from "./ui";

/**
 * The title page and manual settings as a form. Each change rewrites only its own line of manual.yml,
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
            <h2 className="display text-2xl">Title page.</h2>
            <p className="mt-1 text-[13px] text-muted-foreground">What goes on the cover and in the running heads. The pages update as you type.</p>
          </div>
          <button type="button" onClick={onShowText} className="label inline-flex h-8 shrink-0 items-center gap-1.5 rounded-sm border border-border px-2.5 text-[0.65rem] hover:bg-muted">
            <Code2 className="size-3.5" /> Edit as text
          </button>
        </div>
        {error && <p className="mt-4 border-l-2 border-primary bg-muted px-3 py-2 text-[13px]">{error}. Fix it with Edit as text.</p>}

        <p className="label mt-7 border-b border-border pb-1.5 text-[0.65rem] text-muted-foreground">Cover</p>
        <div className="mt-3 grid gap-3">
          {text("title", "Title", "Stealing Mjölnir")}
          <div className="grid grid-cols-2 gap-3">
            {text("subtitle", "Subtitle", "DM manual")}
            {text("series", "Series line", "A Sagas one-shot")}
          </div>
          <Field label="Tagline" hint="One or two sentences under the title.">
            <TextArea rows={2} value={str("tagline")} onChange={(e) => set("tagline", e.target.value)} />
          </Field>
        </div>

        <p className="label mt-7 border-b border-border pb-1.5 text-[0.65rem] text-muted-foreground">At the table</p>
        <div className="mt-3 grid grid-cols-3 gap-3">
          {text("players", "Players", "3–6")}
          {text("level", "Level", "5")}
          {text("length", "Length", "3–4 hours")}
        </div>

        <p className="label mt-7 border-b border-border pb-1.5 text-[0.65rem] text-muted-foreground">Edition</p>
        <div className="mt-3 grid grid-cols-2 gap-3">
          {text("version", "Version", "0.1", "Shown on playtest pages.")}
          {text("date", "Date", "December 2026")}
        </div>

        <p className="label mt-7 border-b border-border pb-1.5 text-[0.65rem] text-muted-foreground">Page furniture</p>
        <div className="mt-3 grid gap-3">
          <Field label="Page footer">
            <Segmented
              value={s.footer === "timeline" ? "timeline" : "page-number"}
              onChange={(v) => set("footer", v === "timeline" ? "timeline" : "")}
              options={[
                { id: "timeline", label: "Scene timeline", tip: "All scenes along the foot of each page, the current one marked" },
                { id: "page-number", label: "Page number only" },
              ]}
            />
          </Field>
          <Field label="Paper">
            <Segmented
              value={s.paper === "white" ? "white" : "tinted"}
              onChange={(v) => set("paper", v === "white" ? "white" : "")}
              options={[
                { id: "tinted", label: "Bone tint", tip: "A light warm tint printed on every page" },
                { id: "white", label: "White", tip: "No tint. Use with cream paper stock" },
              ]}
            />
          </Field>
          <Toggle label="Scene tabs on the outer page edge" checked={s.tabs !== false} onChange={(v) => set("tabs", v ? "" : false)} />
        </div>
      </div>
    </div>
  );
}
