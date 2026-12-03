import { dump, load } from "js-yaml";
import { ACCENTS, type ManualSettings } from "./types";

/**
 * A theme is a saved look that any manual can use with `theme: <id>` in its manual.yml. Themes live in
 * content/manual-themes/<id>.yml and are made on the Themes page (/manual/themes). They hold only the
 * choices the house style leaves open; type, sizes and layout stay the same in every Saga.
 */
export type Theme = {
  id: string;
  name: string;
  /** Any colour, as #rrggbb. The presets in ACCENTS have ready-made ornaments; other colours are recoloured on the fly. */
  accent: string;
  ornaments: "norse" | "simple";
  paper: "tinted" | "white";
  footer: "timeline" | "page-number";
  tabs: boolean;
  artPlaceholders: boolean;
};

export const DEFAULT_THEME: Omit<Theme, "id" | "name"> = {
  accent: "#c8102e",
  ornaments: "norse",
  paper: "tinted",
  footer: "page-number",
  tabs: true,
  artPlaceholders: true,
};

const HEX = /^#[0-9a-f]{6}$/i;
export const SAFE_THEME_ID = /^[a-z0-9][a-z0-9-]{0,60}$/;

/** The accent as #rrggbb, from a preset id ("teal") or a colour. */
export function accentHex(accent: string | undefined): string {
  if (!accent) return DEFAULT_THEME.accent;
  const preset = ACCENTS.find((a) => a.id === accent);
  if (preset) return preset.hex;
  return HEX.test(accent) ? accent.toLowerCase() : DEFAULT_THEME.accent;
}

export function parseTheme(id: string, text: string): Theme {
  let data: Record<string, unknown> = {};
  try {
    data = (load(text) ?? {}) as Record<string, unknown>;
  } catch {}
  return {
    id,
    name: typeof data.name === "string" && data.name.trim() ? data.name : id,
    accent: accentHex(typeof data.accent === "string" ? data.accent : undefined),
    ornaments: data.ornaments === "simple" || data.ornaments === false ? "simple" : "norse",
    paper: data.paper === "white" ? "white" : "tinted",
    footer: data.footer === "timeline" ? "timeline" : "page-number",
    tabs: data.tabs !== false,
    artPlaceholders: data.artPlaceholders !== false,
  };
}

export function themeYaml(t: Theme): string {
  const { id: _id, ...rest } = t; // eslint-disable-line @typescript-eslint/no-unused-vars
  return `# A Sagas manual theme. Edit it on the Themes page (/manual/themes).\n${dump(rest, { lineWidth: -1 })}`;
}

/** The manual's settings with the theme filled in. Look settings written in manual.yml itself still win. */
export function applyTheme(s: ManualSettings, theme: Theme | undefined): ManualSettings {
  const t = theme ?? { ...DEFAULT_THEME, id: "", name: "" };
  return {
    ...s,
    accent: s.accent ?? t.accent,
    ornaments: s.ornaments ?? t.ornaments === "norse",
    paper: s.paper ?? t.paper,
    footer: s.footer ?? t.footer,
    tabs: s.tabs ?? t.tabs,
    artPlaceholders: s.artPlaceholders ?? t.artPlaceholders,
  };
}

/** manual.yml keys a theme takes over: picking a theme removes them so the theme shows. */
export const LOOK_KEYS = ["accent", "ornaments", "paper", "footer", "tabs", "artPlaceholders"] as const;

export const slugifyTheme = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60) || "theme";
