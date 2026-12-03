/**
 * Sections group the chapters in the sidebar and set their order in the book. They live in manual.yml:
 *
 *   sections:
 *     - title: Before play
 *       chapters: [01-introduction.md, 02-quick-start.md]
 *     - title: Scenes
 *       chapters: [03-the-job.md]
 *
 * A manual without the key gets the house default (Before play, Scenes, Back of the book), worked out
 * from the chapter titles, and the first change writes it down. Chapters that no section lists yet
 * (made outside the builder) sit after the listed chapter whose file name comes just before theirs.
 */
import { dump, load } from "js-yaml";
import type { ManualSource } from "./types";

export type Section = { title: string; chapters: string[] };

const SCENE = /^#\s+Scene\s+\d+\s*[:.–-]/im;

/** The house default, from the chapter titles: front matter, scenes, back matter. */
export function defaultSections(names: string[], source: (n: string) => string): Section[] {
  const sorted = [...names].sort();
  const isScene = (n: string) => SCENE.test(source(n));
  const first = sorted.findIndex(isScene);
  if (first < 0) return [{ title: "Before play", chapters: sorted }, { title: "Scenes", chapters: [] }, { title: "Back of the book", chapters: [] }];
  let last = first;
  sorted.forEach((n, i) => isScene(n) && (last = i));
  return [
    { title: "Before play", chapters: sorted.slice(0, first) },
    { title: "Scenes", chapters: sorted.slice(first, last + 1) },
    { title: "Back of the book", chapters: sorted.slice(last + 1) },
  ];
}

function parse(settings: string): Section[] | null {
  try {
    const data = load(settings) as { sections?: unknown } | null;
    if (!Array.isArray(data?.sections)) return null;
    return data.sections
      .filter((s): s is { title?: unknown; chapters?: unknown } => !!s && typeof s === "object")
      .map((s) => ({ title: String(s.title ?? "Section"), chapters: Array.isArray(s.chapters) ? s.chapters.map(String) : [] }));
  } catch {
    return null;
  }
}

/** The sections of a manual, every chapter in exactly one of them. */
export function readSections(settings: string, names: string[], source: (n: string) => string): Section[] {
  const listed = parse(settings);
  if (!listed || !listed.length) return defaultSections(names, source);
  const exists = new Set(names);
  const seen = new Set<string>();
  const out = listed.map((s) => ({ title: s.title, chapters: s.chapters.filter((c) => exists.has(c) && !seen.has(c) && (seen.add(c), true)) }));
  for (const n of [...names].sort()) {
    if (seen.has(n)) continue;
    // Place it after the closest listed file name before it, else at the very start.
    let best: [number, number] | null = null;
    out.forEach((s, si) => s.chapters.forEach((c, ci) => c < n && (!best || c > out[best[0]].chapters[best[1]]) && (best = [si, ci])));
    if (best) out[best[0]].chapters.splice(best[1] + 1, 0, n);
    else out[0].chapters.unshift(n);
    seen.add(n);
  }
  return out;
}

export const flatten = (sections: Section[]) => sections.flatMap((s) => s.chapters);

/** manual.yml with the sections written in (other keys untouched). */
export function writeSections(settings: string, sections: Section[]): string {
  const lines = settings.split("\n");
  const at = lines.findIndex((l) => /^sections\s*:/.test(l));
  if (at >= 0) {
    let end = at + 1;
    while (end < lines.length && (lines[end] === "" || /^[\s-]/.test(lines[end]))) end++;
    lines.splice(at, end - at);
  }
  while (lines.length && lines[lines.length - 1] === "") lines.pop();
  const block = dump({ sections: sections.map((s) => ({ title: s.title, chapters: s.chapters })) }, { lineWidth: -1, flowLevel: 3 }).trimEnd();
  return [...lines, block, ""].join("\n");
}

/** Chapters in book order, as the sections say. */
export function orderSource(src: ManualSource): ManualSource {
  const by = new Map(src.chapters.map((c) => [c.name, c]));
  const order = flatten(readSections(src.settings, [...by.keys()], (n) => by.get(n)?.source ?? ""));
  return { ...src, chapters: order.map((n) => by.get(n)!).filter(Boolean) };
}
