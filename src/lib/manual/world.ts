/**
 * The world map: a picture of the Saga's world with places and regions drawn on top, kept in manual.yml:
 *
 *   world:
 *     map: /api/manual/day-zero/images/world.jpg
 *     regions:
 *       - id: norrebro
 *         name: Nørrebro
 *         state: quiet
 *         outline: [[0.21, 0.12], [0.40, 0.10], [0.44, 0.31]]
 *     places:
 *       - id: panum
 *         name: Panum Institute
 *         region: norrebro
 *         at: [0.38, 0.22]
 *
 * Positions are fractions of the picture (0 to 1 across and down), so a bigger or redrawn picture keeps every
 * place where it was. A scene says where it happens with `place: panum` in its scene block.
 */
import { dump as yamlDump, load as yamlLoad } from "js-yaml";

export type Point = [number, number];
export type WorldPlace = { id: string; name: string; region?: string; at: Point; hidden?: boolean };
export type WorldRegion = { id: string; name: string; state?: string; outline: Point[] };
export type World = { map?: string; regions: WorldRegion[]; places: WorldPlace[] };

const point = (v: unknown): Point | null =>
  Array.isArray(v) && v.length === 2 && v.every((n) => typeof n === "number" && isFinite(n)) ? [v[0], v[1]] : null;

export function readWorld(settings: string): World {
  let data: Record<string, unknown> = {};
  try {
    data = ((yamlLoad(settings) ?? {}) as Record<string, unknown>) ?? {};
  } catch {}
  const w = (data.world ?? {}) as Record<string, unknown>;
  const list = (v: unknown) => (Array.isArray(v) ? (v as Record<string, unknown>[]) : []);
  return {
    map: typeof w.map === "string" ? w.map : undefined,
    regions: list(w.regions)
      .map((r) => ({
        id: String(r.id ?? ""),
        name: String(r.name ?? r.id ?? ""),
        state: r.state ? String(r.state) : undefined,
        outline: list(r.outline).map(point).filter((p): p is Point => !!p),
      }))
      .filter((r) => r.id),
    places: list(w.places)
      .map((p) => ({
        id: String(p.id ?? ""),
        name: String(p.name ?? p.id ?? ""),
        region: p.region ? String(p.region) : undefined,
        at: point(p.at) ?? ([0.5, 0.5] as Point),
        hidden: p.hidden === true ? true : undefined,
      }))
      .filter((p) => p.id),
  };
}

const round = (n: number) => Math.round(n * 1000) / 1000;

/** manual.yml with its `world:` part replaced, every other line left as it was. */
export function writeWorld(settings: string, world: World): string {
  const clean = {
    ...(world.map ? { map: world.map } : {}),
    ...(world.regions.length
      ? { regions: world.regions.map((r) => ({ id: r.id, name: r.name, ...(r.state ? { state: r.state } : {}), outline: r.outline.map((p) => p.map(round)) })) }
      : {}),
    ...(world.places.length
      ? {
          places: world.places.map((p) => ({
            id: p.id,
            name: p.name,
            ...(p.region ? { region: p.region } : {}),
            at: p.at.map(round),
            ...(p.hidden ? { hidden: true } : {}),
          })),
        }
      : {}),
  };
  // Coordinates stay on one line each ([0.38, 0.22]); everything else is block YAML like the rest of the file.
  const text = Object.keys(clean).length
    ? yamlDump({ world: clean }, { lineWidth: 200, flowLevel: 4 }).replace(/\n$/, "")
    : "";
  const lines = settings.split("\n");
  const start = lines.findIndex((l) => /^world\s*:/.test(l));
  if (start < 0) return text ? `${settings.replace(/\n*$/, "")}\n${text}\n` : settings;
  let end = start + 1;
  while (end < lines.length && (/^\s/.test(lines[end]) || lines[end] === "")) end++;
  // Keep a blank line that separates the next key.
  while (end > start + 1 && lines[end - 1] === "") end--;
  lines.splice(start, end - start, ...(text ? text.split("\n") : []));
  return lines.join("\n");
}

/** A new id from a name that isn't taken yet. */
export function freshId(name: string, taken: Set<string>): string {
  const base = name.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/ø/g, "o").replace(/æ/g, "ae").replace(/å/g, "a").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "place";
  let id = base;
  for (let i = 2; taken.has(id); i++) id = `${base}-${i}`;
  return id;
}
