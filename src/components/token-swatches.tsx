"use client";

import * as React from "react";
import { Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { STYLES } from "@/lib/styles";
import { useCssVars, useSagaStyle } from "./style-provider";

const cache = new Map<string, string[]>();
const NAMES_CACHE = (n: string) => {
  if (!cache.has(n)) cache.set(n, [n]);
  return cache.get(n)!;
};

export const COLOR_TOKENS = [
  ["background", "Page background"],
  ["foreground", "Main text"],
  ["card", "Cards, inputs, panels"],
  ["primary", "Main buttons, key accents"],
  ["primary-foreground", "Text on primary"],
  ["secondary", "Secondary buttons, quiet fills"],
  ["muted", "Section bands, placeholders"],
  ["muted-foreground", "Secondary text"],
  ["accent", "Highlights, badges"],
  ["destructive", "Errors, remove"],
  ["border", "Lines and dividers"],
  ["ring", "Keyboard focus"],
] as const;

const LID_TOKENS = ["lid-bg", "lid-ink", "lid-line", "lid-sun", "lid-band", "lid-text"] as const;

const ALL_VARS = [
  ...COLOR_TOKENS.map(([n]) => n),
  "card-foreground", "secondary-foreground", "accent-foreground", "input", "radius",
  "ff-display", "ff-body", "ff-label", "display-case", "display-tracking", "display-weight",
  "label-case", "label-tracking", "label-weight", "body-size", "shadow", "grain",
  ...LID_TOKENS, "lid-band-text",
];

function Swatch({ name, role }: { name: string; role?: string }) {
  const values = useCssVars(NAMES_CACHE(name));
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <div className="h-16 rounded-md border" style={{ background: `var(--${name})` }} />
      <div className="min-w-0">
        <p className="label truncate">{name}</p>
        {role && <p className="text-xs text-muted-foreground">{role}</p>}
        <p className="font-mono text-xs text-muted-foreground tabular-nums">{values[name] ?? ""}</p>
      </div>
    </div>
  );
}

export function ColorSwatches() {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
      {COLOR_TOKENS.map(([n, role]) => <Swatch key={n} name={n} role={role} />)}
    </div>
  );
}

export function LidSwatches() {
  return (
    <div className="grid grid-cols-3 gap-4 sm:grid-cols-6">
      {LID_TOKENS.map((n) => <Swatch key={n} name={n} />)}
    </div>
  );
}

export function TokenCode() {
  const { style } = useSagaStyle();
  const values = useCssVars(ALL_VARS);
  const [copied, setCopied] = React.useState(false);
  const css = `[data-style="${style}"] {\n${ALL_VARS.map((n) => `  --${n}: ${values[n] ?? ""};`).join("\n")}\n}`;
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">Live values for the style you have selected.</p>
        <Button
          size="sm"
          variant="secondary"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(css);
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            } catch {}
          }}
        >
          <Copy /> {copied ? "Copied" : "Copy CSS"}
        </Button>
      </div>
      <pre className="max-h-96 overflow-auto rounded-md border bg-card p-4 font-mono text-xs leading-relaxed text-card-foreground">{css}</pre>
    </div>
  );
}

export function StyleCards() {
  const { style, setStyle } = useSagaStyle();
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
      {STYLES.map((s) => (
        <button
          key={s.id}
          type="button"
          onClick={() => setStyle(s.id)}
          aria-pressed={style === s.id}
          className="surface flex flex-col gap-2 p-4 text-left transition-colors aria-pressed:border-primary aria-pressed:outline-2 aria-pressed:outline-primary"
        >
          <span className="label">{style === s.id ? "Selected" : "Try it"}</span>
          <span className="display text-2xl">{s.name}</span>
          <span className="text-sm text-muted-foreground">{s.summary}</span>
          <span className="mt-auto pt-2 font-mono text-xs text-muted-foreground">
            {s.fonts.display} / {s.fonts.body}
          </span>
        </button>
      ))}
    </div>
  );
}
