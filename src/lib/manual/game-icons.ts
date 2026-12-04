/**
 * All 4,000+ game-icons.net icons (CC BY 3.0) are available to a manual. The ones the SRD rules use ship with the
 * builder (srd-icons.ts). The rest live in public/manual-assets/game-icons/ (made by scripts/srd-icons.mjs):
 * index.json lists every name, and <first letter>.json holds the paths, so only the letters in use are loaded.
 */
import { ICON_PATHS } from "./srd-icons";

export const ICONS_BASE = "/manual-assets/game-icons";
const extra: Record<string, string> = {};

/** Path data for an icon on a 512 × 512 box, if it is loaded. */
export const iconPath = (id: string): string | undefined => ICON_PATHS[id] ?? extra[id];
export const registerIcons = (m: Record<string, string>) => void Object.assign(extra, m);
/** The file an icon's path is in. */
export const chunkOf = (id: string) => id[0];

/** Icon ids a manual's text names (icon: x) that are not loaded yet. */
export function missingIcons(text: string): string[] {
  const out = new Set<string>();
  for (const m of text.matchAll(/^\s*icon:\s*["']?([a-z0-9-]+)/gm)) if (m[1] !== "none" && !iconPath(m[1])) out.add(m[1]);
  return [...out];
}

/* ---------- in the browser ---------- */

let index: Promise<string[]> | null = null;
/** Every icon name (small: no paths). */
export function loadIconIndex(): Promise<string[]> {
  index ??= fetch(`${ICONS_BASE}/index.json`)
    .then((r) => (r.ok ? r.json() : []))
    .catch(() => ((index = null), []));
  return index;
}
const chunks = new Map<string, Promise<void>>();
/** Loads the paths of these icons (one file per first letter, each fetched once). */
export function loadIcons(ids: string[]): Promise<void> {
  const need = [...new Set(ids.filter((id) => !iconPath(id)).map(chunkOf))];
  return Promise.all(
    need.map((k) => {
      if (!chunks.has(k))
        chunks.set(
          k,
          fetch(`${ICONS_BASE}/${k}.json`)
            .then((r) => (r.ok ? r.json() : {}))
            .then(registerIcons)
            .catch(() => void chunks.delete(k)),
        );
      return chunks.get(k)!;
    }),
  ).then(() => undefined);
}
