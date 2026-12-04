#!/usr/bin/env node
/**
 * Makes src/lib/manual/srd-icons.ts: the vector paths of every icon the SRD icon rules can give
 * (src/lib/manual/icon-rules.ts), taken from @iconify-json/game-icons (game-icons.net, CC BY 3.0).
 * Also prints how many SRD entries fall back to a generic icon, to keep the rules honest.
 *
 *   node scripts/srd-icons.mjs
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createJiti } from "jiti";

const jiti = createJiti(import.meta.url);
const { pickIcon, RULE_ICONS } = await jiti.import("../src/lib/manual/icon-rules.ts");
const set = JSON.parse(readFileSync(new URL("../node_modules/@iconify-json/game-icons/icons.json", import.meta.url), "utf8"));

const out = {};
for (const id of [...RULE_ICONS].sort()) {
  const icon = set.icons[id];
  if (!icon) throw new Error(`No game icon called ${id}`);
  // Keep only the path data: the manual fills it with the theme colour.
  out[id] = [...icon.body.matchAll(/ d="([^"]+)"/g)].map((m) => m[1]).join(" ");
}
// The full set for the icon picker, loaded only when it opens.
const all = Object.fromEntries(Object.entries(set.icons).map(([id, icon]) => [id, [...icon.body.matchAll(/ d="([^"]+)"/g)].map((m) => m[1]).join(" ")]));
// One file per first letter, plus the list of names: the picker searches names, then loads only the letters it shows.
mkdirSync(new URL("../public/manual-assets/game-icons/", import.meta.url), { recursive: true });
const chunks = {};
for (const [id, d] of Object.entries(all)) (chunks[id[0]] ??= {})[id] = d;
for (const [k, m] of Object.entries(chunks)) writeFileSync(new URL(`../public/manual-assets/game-icons/${k}.json`, import.meta.url), JSON.stringify(m));
writeFileSync(new URL("../public/manual-assets/game-icons/index.json", import.meta.url), JSON.stringify(Object.keys(all).sort()));
writeFileSync(
  new URL("../src/lib/manual/srd-icons.ts", import.meta.url),
  `/* Made by scripts/srd-icons.mjs from @iconify-json/game-icons. Do not edit by hand. */\n` +
    `/** game-icons.net (by Lorc, Delapouite and contributors, CC BY 3.0) path data on a 512 × 512 box. */\n` +
    `export const ICON_PATHS: Record<string, string> = ${JSON.stringify(out, null, 0).replace(/","/g, '",\n  "')};\n`,
);

const kinds = { monsters: "creature", items: "item", spells: "spell", conditions: "condition" };
const fallback = { creature: "fangs", item: "open-treasure-chest", spell: "spell-book", condition: "knockout" };
for (const v of ["2014", "2024"]) {
  for (const [file, kind] of Object.entries(kinds)) {
    let list;
    try { list = JSON.parse(readFileSync(new URL(`../public/srd/${v}/${file}.json`, import.meta.url), "utf8")); } catch { continue; }
    const generic = list.filter((e) => pickIcon(kind, e.name, e.meta) === fallback[kind]).map((e) => e.name);
    console.log(`${v} ${file}: ${list.length - generic.length}/${list.length} matched${generic.length ? `; generic: ${generic.slice(0, 12).join(", ")}${generic.length > 12 ? "…" : ""}` : ""}`);
  }
}
console.log(`${Object.keys(out).length} icons, ${Math.round(JSON.stringify(out).length / 1024)} KB`);
