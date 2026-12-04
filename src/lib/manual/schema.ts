/**
 * What can be written in a chapter: the block names and, for each data block, the fields it reads and the
 * values a field can take. The code editor uses this to suggest things as you type and to flag typos.
 */

export type FieldSpec = { key: string; hint: string; values?: string[] };

/** ::: boxes. */
export const CONTAINERS: { name: string; hint: string }[] = [
  { name: "read-aloud", hint: "Boxed text the DM reads out" },
  { name: "tip", hint: "Advice for the DM" },
  { name: "cue", hint: "Which music to start" },
  { name: "handout", hint: "Text the players get to read" },
  { name: "secrets", hint: "Numbered facts to hand out" },
  { name: "rewards", hint: "What the characters get" },
  { name: "sidebar", hint: "Lore, background or a variant" },
  { name: "rule", hint: "A rule in plain words" },
  { name: "wide", hint: "Span both columns" },
];

/** [ … ] lines. */
export const MARKERS: { text: string; hint: string }[] = [
  { text: "[page break]", hint: "Continue on the next page" },
  { text: "[column break]", hint: "Continue in the next column" },
  { text: "[one column]", hint: "Whole chapter in one column" },
  { text: "[scene table]", hint: "Table of all scenes" },
  { text: "[scene flow]", hint: "Flowchart of the scenes" },
];

const ID: FieldSpec = { key: "id", hint: "Stable id for [[links]]" };
const ICON: FieldSpec = { key: "icon", hint: "Game icon id, or none" };
const SIZES = ["Tiny", "Small", "Medium", "Large", "Huge", "Gargantuan"];
const CREATURE_TYPES = ["aberration", "beast", "celestial", "construct", "dragon", "elemental", "fey", "fiend", "giant", "humanoid", "monstrosity", "ooze", "plant", "undead"];

/** ``` data blocks. `open` blocks accept any extra field (an NPC can have "wants:", "fear:" …). */
export const FENCES: Record<string, { hint: string; open?: boolean; fields: FieldSpec[] }> = {
  scene: {
    hint: "Time, type, map, music, art and where it leads",
    fields: [
      { key: "id", hint: "Scene id for leads-to and [[links]]" },
      { key: "time", hint: "How long it takes, e.g. 30 min" },
      { key: "type", hint: "Kind of scene", values: ["Social", "Combat", "Exploration", "Chase", "Choice", "Puzzle", "Travel", "Ending"] },
      { key: "map", hint: "Battle map, e.g. Map 1 · A" },
      { key: "soundtrack", hint: "Music for the scene" },
      { key: "art", hint: "Image file, or none", values: ["none"] },
      { key: "art-at", hint: "Art above the title or under the text", values: ["top", "bottom"] },
      { key: "art-size", hint: "How tall the art is", values: ["band", "tall", "big", "full"] },
      { key: "art-y", hint: "Which part of the image shows, top to bottom, 0–100%" },
      { key: "art-x", hint: "Which part of the image shows, left to right, 0–100%" },
      { key: "leads-to", hint: "Scene id that comes next, or end" },
      { key: "floating", hint: "Can happen at any time", values: ["true", "false"] },
      { key: "place", hint: "Where on the world map" },
    ],
  },
  npc: {
    hint: "Someone the characters meet",
    open: true,
    fields: [
      ID,
      { key: "name", hint: "Their name" },
      { key: "role", hint: "Who they are, in one line" },
      { key: "look", hint: "What the players notice first" },
      { key: "wants", hint: "What they want right now" },
      { key: "voice", hint: "How to play them" },
      { key: "secret", hint: "What they hide" },
      { key: "stats", hint: "Which stat block to use" },
      { key: "portrait", hint: "Image file" },
    ],
  },
  statblock: {
    hint: "A creature's full stats",
    fields: [
      ID, ICON,
      { key: "name", hint: "Creature name" },
      { key: "size", hint: "Size", values: SIZES },
      { key: "type", hint: "Creature type", values: CREATURE_TYPES },
      { key: "alignment", hint: "e.g. neutral evil" },
      { key: "ac", hint: "Armour class" },
      { key: "hp", hint: "Hit points, e.g. 11 (2d8 + 2)" },
      { key: "speed", hint: "e.g. 30 ft." },
      ...["str", "dex", "con", "int", "wis", "cha"].map((k) => ({ key: k, hint: "Ability score" })),
      { key: "saves", hint: "Saving throws" },
      { key: "skills", hint: "e.g. Perception +3" },
      { key: "vulnerabilities", hint: "Damage vulnerabilities" },
      { key: "resistances", hint: "Damage resistances" },
      { key: "immunities", hint: "Damage immunities" },
      { key: "conditions", hint: "Condition immunities" },
      { key: "senses", hint: "e.g. passive Perception 10" },
      { key: "languages", hint: "Languages" },
      { key: "cr", hint: "Challenge, e.g. 1/4 (50 XP)" },
      { key: "traits", hint: "List of name + text" },
      { key: "actions", hint: "List of name + text" },
      { key: "bonus", hint: "Bonus actions" },
      { key: "reactions", hint: "Reactions" },
      { key: "legendary", hint: "Legendary actions" },
      { key: "source", hint: "e.g. SRD 5.1", values: ["SRD 5.1", "SRD 5.2"] },
    ],
  },
  item: {
    hint: "A treasure or magic item",
    fields: [
      ID, ICON,
      { key: "name", hint: "Item name" },
      { key: "type", hint: "e.g. Wondrous item" },
      { key: "rarity", hint: "Rarity", values: ["common", "uncommon", "rare", "very rare", "legendary", "artifact"] },
      { key: "attunement", hint: "Needs attunement", values: ["true", "false"] },
      { key: "look", hint: "What the players see" },
      { key: "text", hint: "What it does" },
      { key: "secret", hint: "What only the DM knows" },
      { key: "value", hint: "Price" },
      { key: "weight", hint: "Weight" },
      { key: "image", hint: "Image file" },
      { key: "card", hint: "Also print as a card", values: ["true", "false"] },
      { key: "source", hint: "e.g. SRD 5.1" },
    ],
  },
  spell: {
    hint: "A spell card",
    fields: [
      ID, ICON,
      { key: "name", hint: "Spell name" },
      { key: "level", hint: "e.g. 1st-level evocation" },
      { key: "casting", hint: "Casting time", values: ["1 action", "1 bonus action", "1 reaction", "1 minute", "10 minutes"] },
      { key: "range", hint: "e.g. 60 feet" },
      { key: "components", hint: "e.g. V, S, M" },
      { key: "duration", hint: "e.g. Instantaneous" },
      { key: "text", hint: "What it does" },
      { key: "higher", hint: "At higher levels" },
      { key: "source", hint: "e.g. SRD 5.1" },
    ],
  },
  location: {
    hint: "A place to read out, with facts",
    fields: [
      ID,
      { key: "name", hint: "Place name" },
      { key: "map", hint: "e.g. Map 1 · A" },
      { key: "read", hint: "One line to read out" },
      { key: "facts", hint: "List of facts for the DM" },
    ],
  },
  map: {
    hint: "A battle map with lettered areas",
    fields: [
      ID,
      { key: "name", hint: "Map name" },
      { key: "number", hint: "Map number" },
      { key: "size", hint: "Paper size", values: ["A2", "A3", "A4"] },
      { key: "squares", hint: "e.g. 24 × 16" },
      { key: "grid", hint: "Grid size" },
      { key: "file", hint: "Image file" },
      { key: "player_file", hint: "Image file without labels" },
      { key: "areas", hint: "A: name, B: name …" },
      { key: "tokens", hint: "Tokens on the map" },
    ],
  },
  quickstats: { hint: "One line per creature", open: true, fields: [] },
  scale: { hint: "Changes for 3, 4 and 5–6 players", open: true, fields: [] },
};

/** Chapter settings (--- … --- at the top). */
export const FRONT_FIELDS: FieldSpec[] = [
  { key: "template", hint: "Page layout", values: ["at-a-glance", "credits"] },
  { key: "short", hint: "Short name for the footer" },
  { key: "keywords", hint: "Keywords (at a glance)" },
  { key: "scene", hint: "Scene number" },
];

/** Fields in a block that the manual doesn't know, as [line index in `lines`, key]. Nested (indented) lines are skipped. */
export function unknownFields(lines: string[]): { line: number; key: string; kind: string }[] {
  const out: { line: number; key: string; kind: string }[] = [];
  let kind: string | null = null;
  let inFence = false;
  lines.forEach((l, i) => {
    const f = l.match(/^\s*```\s*([\w-]*)/);
    if (f) {
      inFence = !inFence;
      kind = inFence ? f[1] : null;
      return;
    }
    if (!inFence || !kind) return;
    const spec = FENCES[kind];
    if (!spec || spec.open) return;
    const m = l.match(/^([A-Za-z][\w-]*)\s*:/);
    if (m && !spec.fields.some((x) => x.key === m[1])) out.push({ line: i, key: m[1], kind });
  });
  return out;
}
