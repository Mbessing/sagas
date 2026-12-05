"use client";

import * as React from "react";

/** The encounter being built in the Library, kept in this browser (like the Library itself). */
export type EncCreature = { id: string; name: string; cr: string; xp: number; ac: string; hp: string; init: string; n: number };
export type Encounter = { size: number; level: number; creatures: EncCreature[] };

const KEY = "sagas-encounter-v1";
const EMPTY: Encounter = { size: 4, level: 3, creatures: [] };
const listeners = new Set<() => void>();
let snap: Encounter | null = null;

function read(): Encounter {
  if (snap) return snap;
  try {
    snap = { ...EMPTY, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") };
  } catch {
    snap = EMPTY;
  }
  return snap!;
}
export function setEncounter(f: (e: Encounter) => Encounter) {
  snap = f(read());
  localStorage.setItem(KEY, JSON.stringify(snap));
  listeners.forEach((l) => l());
}
export function useEncounter(): Encounter {
  return React.useSyncExternalStore(
    (l) => (listeners.add(l), () => listeners.delete(l)),
    read,
    () => EMPTY,
  );
}

/** Experience points by challenge rating (the same in both rule sets). */
const XP_BY_CR: Record<string, number> = {
  "0": 10, "1/8": 25, "1/4": 50, "1/2": 100, "1": 200, "2": 450, "3": 700, "4": 1100, "5": 1800, "6": 2300, "7": 2900, "8": 3900, "9": 5000, "10": 5900,
  "11": 7200, "12": 8400, "13": 10000, "14": 11500, "15": 13000, "16": 15000, "17": 18000, "18": 20000, "19": 22000, "20": 25000,
  "21": 33000, "22": 41000, "23": 50000, "24": 62000, "25": 75000, "26": 90000, "27": 105000, "28": 120000, "29": 135000, "30": 155000,
};

/** "10 (5,900 XP)" → { cr: "10", xp: 5900 }. */
export function crXp(cr: string): { cr: string; xp: number } {
  const c = cr.trim().match(/^([\d/]+)/)?.[1] ?? "";
  const x = cr.match(/\(([\d,]+)\s*XP/i)?.[1];
  return { cr: c, xp: x ? Number(x.replace(/,/g, "")) : (XP_BY_CR[c] ?? 0) };
}

/** 2014 rules: XP thresholds per character (Easy, Medium, Hard, Deadly). */
const T2014: number[][] = [
  [25, 50, 75, 100], [50, 100, 150, 200], [75, 150, 225, 400], [125, 250, 375, 500], [250, 500, 750, 1100],
  [300, 600, 900, 1400], [350, 750, 1100, 1700], [450, 900, 1400, 2100], [550, 1100, 1600, 2400], [600, 1200, 1900, 2800],
  [800, 1600, 2400, 3600], [1000, 2000, 3000, 4500], [1100, 2200, 3400, 5100], [1250, 2500, 3800, 5700], [1400, 2800, 4300, 6400],
  [1600, 3200, 4800, 7200], [2000, 3900, 5900, 8800], [2100, 4200, 6300, 9500], [2400, 4900, 7300, 10900], [2800, 5700, 8500, 12700],
];
/** 2024 rules: XP budget per character (Low, Moderate, High). */
const T2024: number[][] = [
  [50, 75, 100], [100, 150, 200], [150, 225, 400], [250, 375, 500], [500, 750, 1100],
  [600, 1000, 1400], [750, 1300, 1700], [1000, 1700, 2100], [1300, 2000, 2600], [1600, 2300, 3100],
  [1900, 2900, 4100], [2200, 3700, 4700], [2600, 4200, 5400], [2900, 4900, 6200], [3300, 5400, 7800],
  [3800, 6100, 9800], [4500, 7200, 11700], [5000, 8700, 14200], [5500, 10700, 17200], [6400, 13200, 22000],
];
const MULTS = [0.5, 1, 1.5, 2, 2.5, 3, 4, 5];
const multStep = (count: number) => (count <= 1 ? 1 : count === 2 ? 2 : count <= 6 ? 3 : count <= 10 ? 4 : count <= 14 ? 5 : 6);

export type Rating = {
  /** XP the creatures are worth. */
  total: number;
  /** XP compared with the thresholds (2014: multiplied by the number of creatures). */
  adjusted: number;
  multiplier: number;
  levels: { label: string; xp: number }[];
  /** Index into levels of the band reached, -1 below the first. */
  band: number;
};

export function rate(e: Encounter, version: "2014" | "2024"): Rating {
  const lv = Math.min(Math.max(e.level, 1), 20) - 1;
  const total = e.creatures.reduce((s, c) => s + c.xp * c.n, 0);
  const count = e.creatures.reduce((s, c) => s + c.n, 0);
  let adjusted = total;
  let multiplier = 1;
  let levels: { label: string; xp: number }[];
  if (version === "2014") {
    // Small parties face more danger from many foes, big parties less.
    const step = Math.min(Math.max(multStep(count) + (e.size < 3 ? 1 : e.size >= 6 ? -1 : 0), 0), MULTS.length - 1);
    multiplier = count ? MULTS[step] : 1;
    adjusted = Math.round(total * multiplier);
    levels = ["Easy", "Medium", "Hard", "Deadly"].map((label, i) => ({ label, xp: T2014[lv][i] * e.size }));
  } else {
    levels = ["Low", "Moderate", "High"].map((label, i) => ({ label, xp: T2024[lv][i] * e.size }));
  }
  let band = -1;
  levels.forEach((l, i) => adjusted >= l.xp && (band = i));
  return { total, adjusted, multiplier, levels, band };
}

/** The encounter as a Quick stats block (works whether or not the stat blocks are in the manual). */
export function encounterBlock(e: Encounter) {
  const lines = e.creatures.map((c) => `- ${c.name}${c.n > 1 ? ` ×${c.n}` : ""} | ac: ${c.ac} | hp: ${c.hp} | init: ${c.init}`);
  return "```quickstats\n" + lines.join("\n") + "\n```\n";
}
