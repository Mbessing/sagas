/**
 * How the scenes connect. Each scene block may say where play goes next:
 *
 *   leads-to: scene-norreport                  one way on
 *   leads-to:                                  a choice (the label is what the players do)
 *     - scene-the-bridge: Help Signe
 *     - scene-the-checkpoint: Refuse
 *   leads-to: end                              an ending
 *   floating: true                             can happen at any time, no fixed place
 *
 * A scene without leads-to simply follows on to the next scene in the book. The Scene map view, the
 * "Where next" lines at the end of a scene and the flowchart in the front all read this.
 */
import type { Entity } from "./model";

export type FlowLink = { from: string; to: string; label?: string; implicit: boolean };
export type FlowScene = {
  id: string;
  number: number;
  name: string;
  file: string;
  line: number;
  time?: string;
  type?: string;
  map?: string;
  minutes: number;
  floating: boolean;
  /** The world map place it happens at (scene field `place:`), if any. */
  place?: string;
  ending: boolean;
};
export type FlowWarning = { scene: string; message: string };
export type Flow = { scenes: FlowScene[]; links: FlowLink[]; warnings: FlowWarning[]; routes: { scenes: string[]; minutes: number }[] };

/** "25 min", "1 h", "1 h 30 min", "1.5 hours" → minutes. */
export function minutesOf(t: unknown): number {
  if (typeof t === "number") return t;
  if (typeof t !== "string") return 0;
  let m = 0;
  const h = t.match(/([\d.]+)\s*(h|hour|hours|t|timer?)\b/i);
  const mm = t.match(/(\d+)\s*(m|min|mins|minutes?)\b/i);
  if (h) m += Math.round(parseFloat(h[1]) * 60);
  if (mm) m += Number(mm[1]);
  if (!h && !mm && /^\d+$/.test(t.trim())) m = Number(t.trim());
  return m;
}

export const formatMinutes = (m: number) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ""}`);

/** The leads-to field as a list of { to, label }. "end" or "none" means the story ends here. */
export function parseLeadsTo(v: unknown): { to: string; label?: string }[] | "end" | undefined {
  if (v === undefined || v === null || v === "") return undefined;
  if (typeof v === "string") {
    if (/^(end|none|ending)$/i.test(v.trim())) return "end";
    return v.split(",").map((s) => ({ to: s.trim() })).filter((x) => x.to);
  }
  if (Array.isArray(v)) {
    return v.flatMap((x) => {
      if (typeof x === "string") return [{ to: x.trim() }];
      if (x && typeof x === "object") {
        const o = x as Record<string, unknown>;
        if (typeof o.to === "string") return [{ to: o.to, label: typeof o.if === "string" ? o.if : typeof o.label === "string" ? o.label : undefined }];
        return Object.entries(o).map(([to, label]) => ({ to, label: label == null ? undefined : String(label) }));
      }
      return [];
    });
  }
  if (typeof v === "object") return Object.entries(v as Record<string, unknown>).map(([to, label]) => ({ to, label: label == null ? undefined : String(label) }));
  return undefined;
}

export function sceneFlow(entities: Entity[]): Flow {
  const scenes: FlowScene[] = entities
    .filter((e) => e.kind === "scene")
    .map((e) => ({
      id: e.id,
      number: Number(e.data.number) || 0,
      name: e.name,
      file: e.file,
      line: e.line,
      time: e.data.time ? String(e.data.time) : undefined,
      type: e.data.type ? String(e.data.type) : undefined,
      map: e.data.map && !/^none$/i.test(String(e.data.map)) ? String(e.data.map) : undefined,
      minutes: minutesOf(e.data.time),
      floating: e.data.floating === true,
      place: typeof e.data.place === "string" && e.data.place ? e.data.place : undefined,
      ending: parseLeadsTo(e.data["leads-to"]) === "end",
    }))
    .sort((a, b) => a.number - b.number);
  const byId = new Map(scenes.map((s) => [s.id, s]));
  const warnings: FlowWarning[] = [];
  const links: FlowLink[] = [];
  const main = scenes.filter((s) => !s.floating);

  for (const e of entities) {
    if (e.kind !== "scene") continue;
    const s = byId.get(e.id)!;
    if (s.floating) continue;
    const lt = parseLeadsTo(e.data["leads-to"]);
    if (lt === "end") continue;
    if (lt) {
      for (const l of lt) {
        if (!byId.has(l.to)) warnings.push({ scene: s.id, message: `Leads to "${l.to}", but no scene has that id.` });
        else links.push({ from: s.id, to: l.to, label: l.label, implicit: false });
      }
    } else {
      // No leads-to: play follows on to the next scene in the book.
      const next = main[main.indexOf(s) + 1];
      if (next) links.push({ from: s.id, to: next.id, implicit: true });
    }
  }

  const incoming = new Set(links.map((l) => l.to));
  const outgoing = new Set(links.map((l) => l.from));
  const start = main[0];
  for (const s of main) {
    if (s !== start && !incoming.has(s.id)) warnings.push({ scene: s.id, message: "No scene leads here." });
    if (!outgoing.has(s.id) && !s.ending && s !== main[main.length - 1]) warnings.push({ scene: s.id, message: "Leads nowhere. Add where play goes next, or mark it as an ending." });
  }

  // Every way through, from the first scene to an end (cycles are cut).
  const routes: Flow["routes"] = [];
  const out = (id: string) => links.filter((l) => l.from === id);
  const walk = (id: string, path: string[]) => {
    if (routes.length > 50) return;
    const p = [...path, id];
    const next = out(id).filter((l) => !p.includes(l.to));
    if (!next.length) routes.push({ scenes: p, minutes: p.reduce((t, x) => t + (byId.get(x)?.minutes ?? 0), 0) });
    for (const l of next) walk(l.to, p);
  };
  if (start) walk(start.id, []);

  return { scenes, links, warnings, routes };
}

export type Placed = { id: string; x: number; y: number };

/**
 * Top-to-bottom layout: a scene's row is the longest way to it from the first scene, so branches sit side by
 * side and meet again below. Within a row, scenes sit under the scenes that lead to them.
 */
export function layoutFlow(flow: Flow, w: number, h: number, gapX: number, gapY: number): { placed: Map<string, Placed>; width: number; height: number } {
  const main = flow.scenes.filter((s) => !s.floating);
  const order = new Map(main.map((s, i) => [s.id, i]));
  // Links that go back up the book (loops) don't push scenes down.
  const fwd = flow.links.filter((l) => (order.get(l.to) ?? 0) > (order.get(l.from) ?? 0));
  const depth = new Map<string, number>();
  for (const s of main) {
    const into = fwd.filter((l) => l.to === s.id);
    depth.set(s.id, into.length ? Math.max(...into.map((l) => (depth.get(l.from) ?? 0) + 1)) : 0);
  }
  const rows: string[][] = [];
  for (const s of main) (rows[depth.get(s.id)!] ??= []).push(s.id);

  const cx = new Map<string, number>();
  const step = w + gapX;
  for (const row of rows) {
    if (!row) continue;
    const want = row.map((id) => {
      const into = fwd.filter((l) => l.to === id);
      if (!into.length) return { id, x: 0 };
      const xs = into.map((l) => {
        const sibs = fwd.filter((k) => k.from === l.from);
        const i = sibs.findIndex((k) => k.to === id);
        return (cx.get(l.from) ?? 0) + (i - (sibs.length - 1) / 2) * step;
      });
      return { id, x: xs.reduce((a, b) => a + b, 0) / xs.length };
    });
    want.sort((a, b) => a.x - b.x || order.get(a.id)! - order.get(b.id)!);
    const wanted = want.reduce((t, p) => t + p.x, 0) / want.length;
    // Push apart so cards never overlap, then re-centre on where they wanted to be.
    for (let i = 1; i < want.length; i++) want[i].x = Math.max(want[i].x, want[i - 1].x + step);
    const off = wanted - want.reduce((t, p) => t + p.x, 0) / want.length;
    for (const p of want) cx.set(p.id, p.x + off);
  }

  const xs = [...cx.values()];
  const minX = Math.min(...xs, 0) - w / 2;
  const maxX = Math.max(...xs, 0) + w / 2;
  const placed = new Map<string, Placed>();
  for (const s of main) placed.set(s.id, { id: s.id, x: cx.get(s.id)! - minX, y: depth.get(s.id)! * (h + gapY) });
  return { placed, width: maxX - minX, height: rows.length * (h + gapY) - gapY };
}

/**
 * The chapter text with its scene block's leads-to replaced, leaving every other line as it was.
 * `rows` undefined removes the field (play follows the book), "end" marks an ending.
 */
export function writeLeadsTo(source: string, rows: { to: string; label?: string }[] | "end" | undefined): string {
  const m = source.match(/^```scene[^\n]*\n([\s\S]*?)^```/m);
  if (!m || m.index === undefined) return source;
  const lines = m[1].replace(/\n$/, "").split("\n");
  // Drop the old field and its indented or list lines.
  let at = lines.findIndex((l) => /^leads-to\s*:/.test(l));
  if (at >= 0) {
    let end = at + 1;
    while (end < lines.length && /^(\s+|-\s)/.test(lines[end])) end++;
    lines.splice(at, end - at);
  } else {
    const art = lines.findIndex((l) => /^art(-[a-z]+)?\s*:/.test(l));
    at = art >= 0 ? art : lines.length;
  }
  let add: string[] = [];
  if (rows === "end") add = ["leads-to: end"];
  else if (rows && rows.length) {
    const q = (s: string) => (/^[\w][\w .,!?'’-]*$/.test(s) && !/^(yes|no|true|false|null|on|off)$/i.test(s) ? s : JSON.stringify(s));
    if (rows.length === 1 && !rows[0].label) add = [`leads-to: ${rows[0].to}`];
    else add = ["leads-to:", ...rows.map((r) => (r.label ? `  - ${r.to}: ${q(r.label)}` : `  - ${r.to}`))];
  }
  lines.splice(at, 0, ...add);
  const start = m.index + m[0].indexOf("\n") + 1;
  return source.slice(0, start) + lines.join("\n") + "\n" + source.slice(start + m[1].length);
}

/** The chapter text with one plain field of its scene block set (or removed when value is empty). */
export function writeSceneField(source: string, key: string, value: string | undefined): string {
  const m = source.match(/^```scene[^\n]*\n([\s\S]*?)^```/m);
  if (!m || m.index === undefined) return source;
  const lines = m[1].replace(/\n$/, "").split("\n");
  const re = new RegExp(`^${key}\\s*:`);
  const at = lines.findIndex((l) => re.test(l));
  const line = value ? `${key}: ${value}` : null;
  if (at >= 0) {
    if (line) lines[at] = line;
    else lines.splice(at, 1);
  } else if (line) {
    const before = lines.findIndex((l) => /^(leads-to|floating|art(-[a-z]+)?)\s*:/.test(l));
    lines.splice(before >= 0 ? before : lines.length, 0, line);
  }
  const start = m.index + m[0].indexOf("\n") + 1;
  return source.slice(0, start) + lines.join("\n") + "\n" + source.slice(start + m[1].length);
}
