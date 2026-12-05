"use client";

import * as React from "react";

/**
 * My library: the author's own creatures, NPCs, spells and items, in the same shape as the SRD entries
 * (public/srd/*.json), so the same pickers, inserts and forms work on both.
 *
 * It is private on purpose. Entries live in this browser only (localStorage) and are never sent to the
 * server, committed or published: people may type in things from books they own, which they can use at
 * their own table but not share. Export/Import moves a library between browsers as a JSON file.
 * An entry only becomes part of a manual when the author inserts it there.
 */
export type LibraryKind = "statblock" | "npc" | "character" | "location" | "faction" | "trap" | "spell" | "item" | "handout";
export type LibraryEntry = { id: string; name: string; meta: string; kind: LibraryKind; data: Record<string, unknown>; updated: number; /** Collections it is in, by name (e.g. a campaign). */ collections?: string[] };

export const LIBRARY_KINDS: { id: LibraryKind; label: string; one: string }[] = [
  { id: "statblock", label: "Creatures", one: "Creature" },
  { id: "npc", label: "NPCs", one: "NPC" },
  { id: "character", label: "Characters", one: "Character" },
  { id: "location", label: "Locations", one: "Location" },
  { id: "faction", label: "Factions", one: "Faction" },
  { id: "trap", label: "Traps & hazards", one: "Trap or hazard" },
  { id: "handout", label: "Handouts", one: "Handout" },
  { id: "spell", label: "Spells", one: "Spell" },
  { id: "item", label: "Items", one: "Item" },
];
/** Block kinds that can be saved to the library. */
export const isLibraryKind = (k: string): k is LibraryKind => LIBRARY_KINDS.some((c) => c.id === k);

const KEY = "sagas-library-v1";
/** Fields that belong to one manual, not to the reusable entry. */
const LOCAL_FIELDS = ["id", "portrait", "art", "art-at"];

const s = (v: unknown) => (v === undefined || v === null ? "" : String(v));

/** The grey line under a name in lists, like the SRD's. */
export function metaOf(kind: LibraryKind, d: Record<string, unknown>) {
  if (kind === "statblock") {
    const cr = s(d.cr).split(" ")[0];
    return [cr && `CR ${cr}`, s(d.type)].filter(Boolean).join(" ");
  }
  if (kind === "spell") return s(d.level);
  if (kind === "item") return [s(d.type), s(d.rarity)].filter(Boolean).join(", ");
  if (kind === "character") return s(d.summary);
  if (kind === "location") return s(d.map);
  if (kind === "faction") return s(d.type);
  if (kind === "trap") return [s(d.type), s(d.severity)].filter(Boolean).join(", ");
  if (kind === "handout") return "";
  return s(d.role);
}

let cache: LibraryEntry[] | null = null;
const listeners = new Set<() => void>();
const EMPTY: LibraryEntry[] = [];

function read(): LibraryEntry[] {
  if (cache) return cache;
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    cache = Array.isArray(v) ? v.filter((e) => e && typeof e.name === "string" && isLibraryKind(e.kind)) : [];
  } catch {
    cache = [];
  }
  return cache!;
}

function write(next: LibraryEntry[]) {
  cache = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {}
  listeners.forEach((l) => l());
}

if (typeof window !== "undefined") {
  // Another tab changed the library.
  window.addEventListener("storage", (e) => {
    if (e.key !== KEY) return;
    cache = null;
    listeners.forEach((l) => l());
  });
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

/** The whole library, kept up to date (also across tabs). */
export function useLibrary(): LibraryEntry[] {
  return React.useSyncExternalStore(subscribe, read, () => EMPTY);
}
export const libraryEntries = () => read();

const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

/** Clean block data for the library: no manual-only fields, no SRD placeholders. */
export function libraryData(data: Record<string, unknown>) {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(data)) if (!LOCAL_FIELDS.includes(k) && v !== "" && v !== undefined) out[k] = v;
  return out;
}

/**
 * Adds an entry, or replaces the one of the same kind and name (saving a block twice updates it).
 * Returns the entry's id.
 */
export function saveToLibrary(kind: LibraryKind, data: Record<string, unknown>, id?: string, addTo?: string): string {
  const d = libraryData(data);
  const name = s(d.name).trim() || "Untitled";
  const all = read();
  const same = all.find((e) => (id ? e.id === id : e.kind === kind && e.name.toLowerCase() === name.toLowerCase()));
  const collections = [...new Set([...(same?.collections ?? []), ...(addTo ? [addTo] : [])])];
  const entry: LibraryEntry = { id: same?.id ?? newId(), name, meta: metaOf(kind, d), kind, data: d, updated: Date.now(), ...(collections.length ? { collections } : {}) };
  write(same ? all.map((e) => (e.id === same.id ? entry : e)) : [entry, ...all]);
  return entry.id;
}

/** Always adds a new entry (a number is added to the name if it is taken). Returns its id. */
export function addToLibrary(kind: LibraryKind, data: Record<string, unknown>, collections?: string[]): string {
  const base = s(data.name).trim() || "Untitled";
  let name = base;
  for (let n = 2; inLibrary(kind, name); n++) name = `${base} ${n}`;
  const d = libraryData({ ...data, name });
  const entry: LibraryEntry = { id: newId(), name, meta: metaOf(kind, d), kind, data: d, updated: Date.now(), ...(collections?.length ? { collections } : {}) };
  write([entry, ...read()]);
  return entry.id;
}

export function inLibrary(kind: string, name: string) {
  const n = name.trim().toLowerCase();
  return !!n && read().some((e) => e.kind === kind && e.name.toLowerCase() === n);
}

/** Puts a deleted entry back (Undo). */
export function restoreEntry(e: LibraryEntry) {
  if (!read().some((x) => x.id === e.id)) write([e, ...read()]);
  for (const c of e.collections ?? []) addCollection(c);
}

export function removeFromLibrary(id: string) {
  write(read().filter((e) => e.id !== id));
}

/** The library as a file to keep or move to another browser. */
export function exportLibrary() {
  const blob = new Blob([JSON.stringify({ sagasLibrary: 1, collections: readCollections(), entries: read() }, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `my-library-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/** Adds the entries of an exported file; ones with the same kind and name are replaced. Returns how many. */
export async function importLibrary(file: File): Promise<number> {
  const v = JSON.parse(await file.text());
  const list: unknown[] = Array.isArray(v) ? v : Array.isArray(v?.entries) ? v.entries : [];
  if (Array.isArray(v?.collections)) for (const c of v.collections) if (typeof c === "string") addCollection(c);
  let n = 0;
  for (const e of list) {
    const x = e as Partial<LibraryEntry>;
    if (!x || !x.kind || !isLibraryKind(x.kind) || !x.data || typeof x.data !== "object") continue;
    const id = saveToLibrary(x.kind, x.data);
    for (const c of Array.isArray(x.collections) ? x.collections : []) if (typeof c === "string") setInCollection(id, c, true);
    n++;
  }
  return n;
}

/* ---------- collections: named groups of your own entries, e.g. one per campaign ---------- */

const CKEY = "sagas-library-collections-v1";
let ccache: string[] | null = null;
const CEMPTY: string[] = [];

function readCollections(): string[] {
  if (ccache) return ccache;
  try {
    const v = JSON.parse(localStorage.getItem(CKEY) ?? "[]");
    ccache = Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
  } catch {
    ccache = [];
  }
  // Names used on entries but missing from the list (an older import) still count.
  for (const e of read()) for (const c of e.collections ?? []) if (!ccache!.includes(c)) ccache!.push(c);
  return ccache!;
}
function writeCollections(next: string[]) {
  ccache = next;
  try {
    localStorage.setItem(CKEY, JSON.stringify(next));
  } catch {}
  listeners.forEach((l) => l());
}
if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key !== CKEY) return;
    ccache = null;
    listeners.forEach((l) => l());
  });
}

/** Every collection, in the order they were made. */
export function useCollections(): string[] {
  return React.useSyncExternalStore(subscribe, readCollections, () => CEMPTY);
}

/** Adds a collection (names are unique, ignoring case). Returns the name as stored. */
export function addCollection(name: string): string {
  const n = name.trim();
  if (!n) return "";
  const all = readCollections();
  const same = all.find((c) => c.toLowerCase() === n.toLowerCase());
  if (same) return same;
  writeCollections([...all, n]);
  return n;
}

export function renameCollection(from: string, to: string) {
  const n = to.trim();
  if (!n || n === from || readCollections().some((c) => c !== from && c.toLowerCase() === n.toLowerCase())) return;
  writeCollections(readCollections().map((c) => (c === from ? n : c)));
  write(read().map((e) => (e.collections?.includes(from) ? { ...e, collections: e.collections.map((c) => (c === from ? n : c)) } : e)));
}

/** Removes the collection; its entries stay in the library. */
export function removeCollection(name: string) {
  writeCollections(readCollections().filter((c) => c !== name));
  write(read().map((e) => (e.collections?.includes(name) ? { ...e, collections: e.collections.filter((c) => c !== name) } : e)));
}

export function setInCollection(id: string, name: string, on: boolean) {
  const c = addCollection(name);
  write(
    read().map((e) => {
      if (e.id !== id) return e;
      const set = new Set(e.collections ?? []);
      if (on) set.add(c);
      else set.delete(c);
      return { ...e, collections: [...set] };
    }),
  );
}
