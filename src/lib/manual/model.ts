/**
 * The manual as data. Print is one view of a manual; Foundry, Obsidian and Notion are others. They all
 * read this model, never the HTML. Every entity has a stable id, structured fields, references to other
 * entities by id, and its text split into what the players may see and what only the DM sees.
 * See docs/manual-data-model.md.
 */
import { load as yamlLoad } from "js-yaml";
import { CREATURES } from "./snippets";
import { SETTINGS_FILE, type ManualSource, type ManualSettings } from "./types";
import { orderSource } from "./sections";

export type EntityKind = "scene" | "npc" | "creature" | "location" | "item" | "spell" | "handout" | "map" | "cue";

export type Entity = {
  /** Stable id, lower-case letters, digits and dashes. Written in the block (id: …) so renaming never breaks a link. */
  id: string;
  kind: EntityKind;
  name: string;
  /** False when the id was made from the name because the block has none yet. */
  explicitId: boolean;
  file: string;
  /** 1-based line of the block in its file. */
  line: number;
  /** Id of the scene this entity sits in, if any. */
  scene?: string;
  /** Text the players may see or hear (read-aloud, how someone looks, a handout). Markdown. */
  player: Record<string, string>;
  /** Text only for the DM (secrets, motives, tactics, notes). Markdown. */
  dm: Record<string, string>;
  /** Structured, non-text fields (stat block numbers, map grid, scene time). */
  data: Record<string, unknown>;
  /** Ids this entity points to. */
  refs: string[];
};

export type ChapterInfo = { file: string; title: string; part: "front" | "scene" | "back"; scene?: string };
export type ModelIssue = { file: string; line: number; message: string; kind: "error" | "style" };
export type ManualModel = {
  slug: string;
  settings: ManualSettings;
  chapters: ChapterInfo[];
  entities: Entity[];
  /** Links written in the text as [[id]] or [[id|label]]. */
  links: { file: string; line: number; to: string; label?: string }[];
  issues: ModelIssue[];
};

export const ID_RE = /^[a-z0-9][a-z0-9-]*$/;
export const slugId = (s: string) =>
  s.normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/ø/gi, "o").replace(/æ/gi, "ae").replace(/ö/gi, "o")
    .toLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

/** Fields that are always player-facing or always DM-only, whatever the block. */
const PLAYER_FIELDS = new Set(["look", "read", "text", "description"]);
const STRUCTURED: Record<string, string[]> = {
  npc: ["portrait", "stats"],
  scene: ["time", "type", "map", "soundtrack", "art", "leads-to", "floating", "place"],
  map: ["number", "file", "player_file", "size", "grid", "squares", "areas", "tokens"],
  item: ["type", "rarity", "attunement", "value", "weight", "image"],
  location: ["map"],
};
/** NPC roles are printed for everyone; keep them player-facing. */
const PLAYER_BY_KIND: Record<string, string[]> = { npc: ["role"] };

const SCENE_H1 = /^#\s+Scene\s+(\d+)\s*[:.–-]\s*(.+)$/i;
export const LINK_RE = /\[\[([a-z0-9][a-z0-9-]*)(?:\|([^\]]+))?\]\]/g;

type Block = { kind: string; form: "fence" | "container"; line: number; arg: string; body: string };

/** Fenced data blocks and ::: containers in a chapter, with their lines. */
function scanBlocks(source: string): Block[] {
  const lines = source.split("\n");
  const out: Block[] = [];
  const stack: { line: number; name: string; arg: string; start: number }[] = [];
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    const f = l.match(/^```\s*([a-z][\w-]*)/);
    if (f) {
      let j = i + 1;
      while (j < lines.length && !/^```\s*$/.test(lines[j])) j++;
      out.push({ kind: f[1], form: "fence", line: i + 1, arg: "", body: lines.slice(i + 1, j).join("\n") });
      i = j;
      continue;
    }
    const o = l.match(/^:::\s*([a-z][\w-]*)\s*(.*)$/i);
    if (o) {
      stack.push({ line: i + 1, name: o[1], arg: o[2].trim(), start: i + 1 });
      continue;
    }
    if (/^:::\s*$/.test(l) && stack.length) {
      const c = stack.pop()!;
      out.push({ kind: c.name, form: "container", line: c.line, arg: c.arg, body: lines.slice(c.start, i).join("\n") });
    }
  }
  return out.sort((a, b) => a.line - b.line);
}

/** "Title {#my-id}" → the title and the id. */
export function splitIdArg(arg: string) {
  const m = arg.match(/^(.*?)\s*\{#([a-z0-9][a-z0-9-]*)\}\s*$/);
  return m ? { title: m[1].trim(), id: m[2] } : { title: arg.trim(), id: undefined };
}

const asText = (v: unknown): string =>
  v === undefined || v === null
    ? ""
    : Array.isArray(v)
      ? v.map((x) => `- ${asText(x)}`).join("\n")
      : typeof v === "object"
        ? Object.entries(v).map(([k, x]) => `**${k}:** ${asText(x)}`).join(" ")
        : String(v);

function frontMatter(source: string) {
  const m = source.match(/^---\n([\s\S]*?)\n---\n?/);
  if (!m) return { meta: {} as Record<string, unknown>, offset: 0 };
  try {
    return { meta: (yamlLoad(m[1]) ?? {}) as Record<string, unknown>, offset: m[0].split("\n").length - 1 };
  } catch {
    return { meta: {}, offset: m[0].split("\n").length - 1 };
  }
}

export function buildModel(source: ManualSource): ManualModel {
  const src = orderSource(source);
  let settings: ManualSettings = { title: "Untitled manual" };
  try {
    settings = { title: "Untitled manual", ...((yamlLoad(src.settings) ?? {}) as Partial<ManualSettings>) };
  } catch {}
  const entities: Entity[] = [];
  const links: ManualModel["links"] = [];
  const issues: ModelIssue[] = [];
  const chapters: ChapterInfo[] = [];

  const add = (e: Omit<Entity, "refs"> & { refs?: string[] }) => entities.push({ refs: [], ...e });

  // Pass 1: scenes, so other entities know which scene they sit in.
  const sceneIds = new Map<string, string>();
  for (const c of src.chapters) {
    const { meta } = frontMatter(c.source);
    const h1Line = c.source.split("\n").findIndex((l) => /^#\s+/.test(l));
    const h1 = h1Line >= 0 ? c.source.split("\n")[h1Line].replace(/^#\s+/, "").trim() : c.name;
    const sm = h1.match(/^Scene\s+(\d+)\s*[:.–-]\s*(.+)$/i) ?? `# ${h1}`.match(SCENE_H1);
    if (!sm) continue;
    const sceneBlock = scanBlocks(c.source).find((b) => b.kind === "scene");
    let data: Record<string, unknown> = {};
    try {
      data = sceneBlock ? ((yamlLoad(sceneBlock.body) ?? {}) as Record<string, unknown>) : {};
    } catch {}
    const explicit = typeof data.id === "string" ? data.id : typeof meta.id === "string" ? meta.id : undefined;
    const id = explicit ?? `scene-${slugId(sm[2])}`;
    sceneIds.set(c.name, id);
    const readAloud = scanBlocks(c.source).filter((b) => b.kind === "read-aloud").map((b) => b.body.trim());
    add({
      id,
      kind: "scene",
      name: sm[2].trim(),
      explicitId: !!explicit,
      file: c.name,
      line: h1Line + 1,
      player: readAloud.length ? { readAloud: readAloud.join("\n\n") } : {},
      dm: {},
      data: { number: Number(sm[1]), time: data.time, type: data.type, map: data.map, soundtrack: data.soundtrack, art: data.art, "leads-to": data["leads-to"], floating: data.floating === true, place: data.place },
    });
  }

  // Pass 2: everything else.
  let seenScene = false;
  for (const c of src.chapters) {
    if (c.name === SETTINGS_FILE) continue;
    const sceneId = sceneIds.get(c.name);
    if (sceneId) seenScene = true;
    const title = c.source.match(/^#\s+(.+)$/m)?.[1].trim() ?? c.name;
    chapters.push({ file: c.name, title, part: sceneId ? "scene" : seenScene ? "back" : "front", scene: sceneId });

    c.source.split("\n").forEach((l, i) => {
      for (const m of l.matchAll(LINK_RE)) links.push({ file: c.name, line: i + 1, to: m[1], label: m[2] });
    });

    for (const b of scanBlocks(c.source)) {
      if (b.form === "fence" && ["npc", "statblock", "location", "item", "spell", "map"].includes(b.kind)) {
        let d: Record<string, unknown>;
        try {
          d = (yamlLoad(b.body) ?? {}) as Record<string, unknown>;
        } catch {
          continue; // the renderer reports typos
        }
        const name = String(d.name ?? "").trim();
        if (!name) continue;
        const kind: EntityKind = b.kind === "statblock" ? "creature" : (b.kind as EntityKind);
        const explicit = typeof d.id === "string" ? d.id : undefined;
        const player: Record<string, string> = {};
        const dm: Record<string, string> = {};
        const data: Record<string, unknown> = {};
        if (kind === "creature") {
          for (const [k, v] of Object.entries(d)) if (k !== "id" && k !== "name") data[k] = v;
        } else {
          for (const [k, v] of Object.entries(d)) {
            if (k === "id" || k === "name") continue;
            if (STRUCTURED[b.kind]?.includes(k)) data[k] = v;
            else if (PLAYER_FIELDS.has(k) || PLAYER_BY_KIND[b.kind]?.includes(k)) player[k] = asText(v);
            else dm[k] = asText(v);
          }
        }
        add({ id: explicit ?? slugId(name), kind, name, explicitId: !!explicit, file: c.name, line: b.line, scene: sceneId, player, dm, data });
      } else if (b.form === "container" && (b.kind === "handout" || b.kind === "cue")) {
        const { title, id } = splitIdArg(b.arg);
        const name = title || (b.kind === "cue" ? "Soundtrack" : "Handout");
        add({
          id: id ?? `${b.kind}-${slugId(name)}`,
          kind: b.kind,
          name,
          explicitId: !!id,
          file: c.name,
          line: b.line,
          scene: sceneId,
          player: b.kind === "handout" ? { text: b.body.trim() } : {},
          dm: b.kind === "cue" ? { text: b.body.trim() } : {},
          data: b.kind === "cue" ? { pocketBardScene: title } : {},
        });
      }
    }
  }

  // SRD creatures that are only referenced (they live on the DM screen and in Foundry's SRD compendium).
  const inManual = new Set(entities.filter((e) => e.kind === "creature").map((e) => e.id));
  const srd: Entity[] = [];
  for (const s of CREATURES) {
    if (s.id === "blank") continue;
    const m = s.text.match(/```statblock\n([\s\S]*?)```/);
    if (!m) continue;
    try {
      const d = yamlLoad(m[1]) as Record<string, unknown>;
      const id = slugId(String(d.name));
      if (!inManual.has(id)) srd.push({ id, kind: "creature", name: String(d.name), explicitId: true, file: "", line: 0, player: {}, dm: {}, data: { ...d, srdOnly: true }, refs: [] });
    } catch {}
  }

  // Resolve references.
  const byId = new Map<string, Entity>();
  const byName = new Map<string, Entity>();
  for (const e of [...entities, ...srd]) {
    if (byId.has(e.id) && e.file) {
      const first = byId.get(e.id)!;
      if (first.file) issues.push({ file: e.file, line: e.line, message: `The id "${e.id}" is also used in ${first.file} line ${first.line}. Ids must be unique.`, kind: "error" });
    } else byId.set(e.id, e);
    byName.set(slugId(e.name), byName.get(slugId(e.name)) ?? e);
  }
  const resolve = (text: unknown, kinds?: EntityKind[]): Entity | undefined => {
    if (typeof text !== "string" || !text.trim()) return;
    const t = text.replace(/\s*\(.*\)\s*$/, "").trim();
    const hit = byId.get(t) ?? byName.get(slugId(t));
    return hit && (!kinds || kinds.includes(hit.kind)) ? hit : undefined;
  };
  const maps = entities.filter((e) => e.kind === "map");
  const mapOf = (label: unknown) => {
    if (typeof label !== "string") return;
    const n = label.match(/^Map\s+(\d+)/i)?.[1];
    return (n && maps.find((m) => String(m.data.number) === n)) || resolve(label, ["map"]);
  };

  for (const e of entities) {
    const refs = new Set<string>();
    if (e.kind === "npc" && e.data.stats) {
      const c = resolve(e.data.stats, ["creature"]);
      if (c) refs.add(c.id);
      else issues.push({ file: e.file, line: e.line, message: `${e.name}: no stat block called "${e.data.stats}".`, kind: "style" });
    }
    if ((e.kind === "scene" || e.kind === "location") && e.data.map) {
      const m = mapOf(e.data.map);
      if (m) refs.add(m.id);
    }
    if (e.kind === "map" && Array.isArray(e.data.tokens)) {
      for (const t of e.data.tokens as { ref?: string }[]) {
        const r = resolve(t?.ref, ["npc", "creature"]);
        if (r) refs.add(r.id);
        else if (t?.ref) issues.push({ file: e.file, line: e.line, message: `Map token "${t.ref}" is not an NPC or creature id.`, kind: "error" });
      }
    }
    for (const text of [...Object.values(e.player), ...Object.values(e.dm)]) for (const m of text.matchAll(LINK_RE)) refs.add(m[1]);
    if (e.scene && e.kind !== "scene") refs.add(e.scene);
    e.refs = [...refs];
  }
  for (const l of links) if (!byId.has(l.to)) issues.push({ file: l.file, line: l.line, message: `Link to "${l.to}", but nothing has that id.`, kind: "error" });
  for (const e of entities) {
    if (!ID_RE.test(e.id)) issues.push({ file: e.file, line: e.line, message: `"${e.id}" is not a valid id: use lower-case letters, digits and dashes.`, kind: "error" });
    else if (!e.explicitId && !["scene", "cue", "handout"].includes(e.kind))
      issues.push({ file: e.file, line: e.line, message: `${e.name} gets the id "${e.id}" when you save.`, kind: "style" });
  }

  return { slug: src.slug, settings, chapters, entities: [...entities, ...srd], links, issues };
}

/** Where an entity sits on the printed page, for links in the PDF. */
export function anchorOf(e: Pick<Entity, "kind" | "id">) {
  const prefix: Record<EntityKind, string> = { scene: "", npc: "npc-", creature: "sb-", location: "loc-", item: "item-", spell: "spell-", handout: "handout-", map: "map-", cue: "cue-" };
  return `${prefix[e.kind]}${e.id}`;
}

const ID_KINDS = ["npc", "statblock", "location", "item", "spell", "map", "scene"];

/**
 * Writes an id: line into every data block that has none, so links and exports stay stable when a name
 * changes later. Runs on save. Returns the new sources, only for the files that changed.
 */
export function addMissingIds(chapters: { name: string; source: string }[]): Record<string, string> {
  const taken = new Set<string>();
  const parsed = chapters.map((c) => ({ c, blocks: scanBlocks(c.source).filter((b) => b.form === "fence" && ID_KINDS.includes(b.kind)) }));
  const read = (b: Block) => {
    try {
      return (yamlLoad(b.body) ?? {}) as Record<string, unknown>;
    } catch {
      return null;
    }
  };
  for (const { blocks } of parsed) for (const b of blocks) {
    const d = read(b);
    if (typeof d?.id === "string") taken.add(d.id);
  }
  const out: Record<string, string> = {};
  for (const { c, blocks } of parsed) {
    const lines = c.source.split("\n");
    let shift = 0;
    for (const b of blocks) {
      const d = read(b);
      if (!d || typeof d.id === "string") continue;
      const name = b.kind === "scene" ? c.source.match(/^#\s+Scene\s+\d+\s*[:.–-]\s*(.+)$/im)?.[1] : typeof d.name === "string" ? d.name : undefined;
      if (!name) continue;
      let id = (b.kind === "scene" ? "scene-" : "") + slugId(name);
      if (!id) continue;
      for (let n = 2; taken.has(id); n++) id = `${id.replace(/-\d+$/, "")}-${n}`;
      taken.add(id);
      lines.splice(b.line + shift, 0, `id: ${id}`);
      shift++;
    }
    if (shift) out[c.name] = lines.join("\n");
  }
  return out;
}
