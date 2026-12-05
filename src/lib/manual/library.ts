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
export type LibraryKind = "statblock" | "npc" | "spell" | "item";
export type LibraryEntry = { id: string; name: string; meta: string; kind: LibraryKind; data: Record<string, unknown>; updated: number };

export const LIBRARY_KINDS: { id: LibraryKind; label: string; one: string }[] = [
  { id: "statblock", label: "Creatures", one: "Creature" },
  { id: "npc", label: "NPCs", one: "NPC" },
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
export function saveToLibrary(kind: LibraryKind, data: Record<string, unknown>, id?: string): string {
  const d = libraryData(data);
  const name = s(d.name).trim() || "Untitled";
  const all = read();
  const same = all.find((e) => (id ? e.id === id : e.kind === kind && e.name.toLowerCase() === name.toLowerCase()));
  const entry: LibraryEntry = { id: same?.id ?? newId(), name, meta: metaOf(kind, d), kind, data: d, updated: Date.now() };
  write(same ? all.map((e) => (e.id === same.id ? entry : e)) : [entry, ...all]);
  return entry.id;
}

/** Always adds a new entry (a number is added to the name if it is taken). Returns its id. */
export function addToLibrary(kind: LibraryKind, data: Record<string, unknown>): string {
  const base = s(data.name).trim() || "Untitled";
  let name = base;
  for (let n = 2; inLibrary(kind, name); n++) name = `${base} ${n}`;
  const d = libraryData({ ...data, name });
  const entry: LibraryEntry = { id: newId(), name, meta: metaOf(kind, d), kind, data: d, updated: Date.now() };
  write([entry, ...read()]);
  return entry.id;
}

export function inLibrary(kind: string, name: string) {
  const n = name.trim().toLowerCase();
  return !!n && read().some((e) => e.kind === kind && e.name.toLowerCase() === n);
}

export function removeFromLibrary(id: string) {
  write(read().filter((e) => e.id !== id));
}

/** The library as a file to keep or move to another browser. */
export function exportLibrary() {
  const blob = new Blob([JSON.stringify({ sagasLibrary: 1, entries: read() }, null, 2)], { type: "application/json" });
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
  let n = 0;
  for (const e of list) {
    const x = e as Partial<LibraryEntry>;
    if (!x || !x.kind || !isLibraryKind(x.kind) || !x.data || typeof x.data !== "object") continue;
    saveToLibrary(x.kind, x.data);
    n++;
  }
  return n;
}
