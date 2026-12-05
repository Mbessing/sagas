/**
 * Filters and sorting for the Library, per category: each category gets the facets that matter for it
 * (creatures by type, CR and size; spells by level and school; items by type and rarity). Values are read
 * from the entries themselves, so the SRD (2014 and 2024 wording) and the author's own entries filter alike.
 */
type E = { name: string; meta: string; data: Record<string, unknown> };
export type Facet = { id: string; label: string; get: (e: E) => string | undefined; order?: string[] };
export type SortOption = { id: string; label: string; cmp: (a: E, b: E) => number };

const s = (v: unknown) => (v === undefined || v === null ? "" : String(v));
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

export function crOf(e: E): number {
  const m = (s(e.data.cr) || e.meta.replace(/^CR /, "")).match(/^([\d/]+)/);
  if (!m) return -1;
  const [a, b] = m[1].split("/").map(Number);
  return b ? a / b : a;
}
const CR_BANDS: [string, number, number][] = [
  ["CR 0–1", 0, 1],
  ["CR 2–4", 2, 4],
  ["CR 5–10", 5, 10],
  ["CR 11–16", 11, 16],
  ["CR 17+", 17, 99],
];
const crBand = (e: E) => {
  const v = crOf(e);
  return v < 0 ? undefined : CR_BANDS.find(([, lo, hi]) => v >= lo && v <= hi)?.[0];
};
const creatureType = (e: E) => {
  const t = s(e.data.type).toLowerCase();
  if (!t) return undefined;
  return t.startsWith("swarm") ? "Swarm" : cap(t.split(/[\s(,]/)[0]);
};
const size = (e: E) => {
  const t = s(e.data.size).split(/\s/)[0];
  return t ? cap(t.toLowerCase()) : undefined;
};

const SCHOOLS = ["Abjuration", "Conjuration", "Divination", "Enchantment", "Evocation", "Illusion", "Necromancy", "Transmutation"];
export function spellLevel(e: E): number {
  const t = s(e.data.level);
  if (/cantrip/i.test(t)) return 0;
  const m = t.match(/(\d)/);
  return m ? Number(m[1]) : 99;
}
const levelLabel = (e: E) => {
  const n = spellLevel(e);
  return n === 99 ? undefined : n === 0 ? "Cantrip" : `Level ${n}`;
};
const school = (e: E) => SCHOOLS.find((x) => s(e.data.level).toLowerCase().includes(x.toLowerCase()));

const ITEM_TYPES = ["Armor", "Potion", "Ring", "Rod", "Scroll", "Staff", "Wand", "Weapon", "Wondrous item"];
const itemType = (e: E) => {
  const t = s(e.data.type).toLowerCase();
  if (/^wond/.test(t)) return "Wondrous item";
  return ITEM_TYPES.find((x) => t.startsWith(x.toLowerCase())) ?? (t ? "Other" : undefined);
};
const RARITIES = ["Common", "Uncommon", "Rare", "Very rare", "Legendary", "Artifact", "Varies"];
export function rarityOf(e: E) {
  const t = s(e.data.rarity).toLowerCase().trim();
  if (!t) return undefined;
  if (/varies|\bor\b|,/.test(t)) return "Varies";
  return RARITIES.find((x) => x.toLowerCase() === t) ?? cap(t);
}

const byName = (a: E, b: E) => a.name.localeCompare(b.name);

const field = (k: string) => (e: E) => s(e.data[k]) || undefined;

export const FACETS: Record<string, Facet[]> = {
  classes: [
    { id: "kind", label: "Type", get: field("group"), order: ["Class", "Subclass"] },
    { id: "class", label: "Class", get: field("class_name") },
  ],
  feats: [{ id: "kind", label: "Type", get: field("group"), order: ["Origin feat", "General feat", "Fighting style feat", "Epic boon", "Feat"] }],
  equipment: [{ id: "cat", label: "Category", get: field("category") }],
  rules: [{ id: "group", label: "Topic", get: field("group") }],
  traps: [
    { id: "kind", label: "Kind", get: field("type") },
    { id: "severity", label: "Severity", get: (e) => (s(e.data.severity) ? cap(s(e.data.severity)) : undefined), order: ["Nuisance", "Setback", "Dangerous", "Deadly"] },
  ],
  factions: [{ id: "kind", label: "Type", get: field("type") }],
  monsters: [
    { id: "type", label: "Type", get: creatureType },
    { id: "cr", label: "CR", get: crBand, order: CR_BANDS.map((b) => b[0]) },
    { id: "size", label: "Size", get: size, order: ["Tiny", "Small", "Medium", "Large", "Huge", "Gargantuan"] },
  ],
  spells: [
    { id: "level", label: "Level", get: levelLabel, order: ["Cantrip", ...Array.from({ length: 9 }, (_, i) => `Level ${i + 1}`)] },
    { id: "school", label: "School", get: school, order: SCHOOLS },
  ],
  items: [
    { id: "type", label: "Type", get: itemType, order: [...ITEM_TYPES, "Other"] },
    { id: "rarity", label: "Rarity", get: rarityOf, order: RARITIES },
  ],
};

export const SORTS: Record<string, SortOption[]> = {
  monsters: [
    { id: "name", label: "Name", cmp: byName },
    { id: "cr", label: "Challenge", cmp: (a, b) => crOf(a) - crOf(b) || byName(a, b) },
  ],
  spells: [
    { id: "name", label: "Name", cmp: byName },
    { id: "level", label: "Level", cmp: (a, b) => spellLevel(a) - spellLevel(b) || byName(a, b) },
  ],
  items: [
    { id: "name", label: "Name", cmp: byName },
    { id: "rarity", label: "Rarity", cmp: (a, b) => RARITIES.indexOf(rarityOf(a) ?? "") - RARITIES.indexOf(rarityOf(b) ?? "") || byName(a, b) },
  ],
};

/** The values a facet has in these entries, in a sensible order, with how many entries have each. */
export function facetValues(f: Facet, rows: E[]): { value: string; count: number }[] {
  const n = new Map<string, number>();
  for (const e of rows) {
    const v = f.get(e);
    if (v) n.set(v, (n.get(v) ?? 0) + 1);
  }
  const rank = (v: string) => (f.order ? (f.order.indexOf(v) < 0 ? 999 : f.order.indexOf(v)) : 0);
  return [...n.entries()].map(([value, count]) => ({ value, count })).sort((a, b) => rank(a.value) - rank(b.value) || a.value.localeCompare(b.value));
}
