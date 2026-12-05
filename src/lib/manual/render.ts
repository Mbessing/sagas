/**
 * Turns a manual's Markdown into print-ready HTML. Runs in the browser (live preview)
 * and on the server (the print route the PDF script uses), so it must not touch fs.
 *
 * Writing format (see content/manuals/README.md for the author's guide):
 *   # Chapter title          starts a new page, sets the running head
 *   ## Section, ### Sub      normal headings
 *   :::read-aloud ... :::    boxed text the DM reads out
 *   :::tip Title ... :::     DM advice
 *   :::cue Track ... :::     soundtrack cue (which track to start)
 *   :::sidebar Title ... ::: lore or rules box
 *   :::wide ... :::          spans both columns
 *   ```scene / ```npc / ```statblock   YAML blocks (see below)
 *   [page break]  [column break]  [one column] (whole chapter in one column)
 */
import MarkdownIt from "markdown-it";
type MD = InstanceType<typeof MarkdownIt>;
import container from "markdown-it-container";
import { load as yamlLoad } from "js-yaml";
import { hyphenateSync } from "hyphen/en-us";
import type { ManualSettings, ManualSource, Variant } from "./types";
import { CREATURES } from "./snippets";
import { anchorOf, buildModel, slugId, splitIdArg, type Entity } from "./model";
import { orderSource, readSections } from "./sections";
import { palette, resolveTheme, type Theme } from "./themes";
import { themeCss } from "./theme-css";
import { isIconMark } from "./ornaments";
import { GAME_ICONS_CREDIT } from "./marks";
import { iconPath } from "./game-icons";
import { pickIcon, type IconKind } from "./icon-rules";
import { layoutFlow, sceneFlow, type Flow } from "./scene-flow";

/* ---------- helpers ---------- */

const esc = (s: unknown) =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

/** Mark an entry (person, place, item, spell) that follows one of the same kind, so the theme can draw a line
 * between them. A class, not a `+` selector: Paged.js drops sibling selectors, and the first entry under a
 * heading sits inside a .keep wrapper. */
function markSameTrack(html: string): string {
  // A cue naming the track the scene facts already list only says what to do: the track is not repeated.
  const re = /<div\b[^>]*class="scene-info"[^>]*>((?:<div>[\s\S]*?<\/div>)*)<\/div>|<aside\b([^>]*?) class="cue"([^>]*)>([\s\S]*?<p class="box-label">Music<span class="cue-track"> · ([\s\S]*?)<\/span>)/g;
  let track: string | null = null;
  return html.replace(re, (all, info?: string, a?: string, b?: string, rest?: string, name?: string) => {
    if (info !== undefined) {
      const m = /si-label">Music<\/span><span class="si-value">([\s\S]*?)<\/span>/.exec(all);
      track = m ? m[1].trim() : null;
      return all;
    }
    return track && name!.trim() === track ? `<aside${a} class="cue same-track"${b}>${rest}` : all;
  });
}

function markRuns(html: string): string {
  const re = /<aside\b([^>]*?) class="(npc|location|item spell|item)"/g;
  let prev: { kind: string; at: number } | null = null;
  let out = "", last = 0, m: RegExpExecArray | null;
  while ((m = re.exec(html))) {
    const kind = m[2];
    if (prev && prev.kind === kind) {
      const between = html.slice(prev.at, m.index);
      const tail = between.slice(between.lastIndexOf("</aside>") + 8);
      if (between.includes("</aside>") && /^(\s|<\/div>)*$/.test(tail)) {
        out += html.slice(last, m.index) + `<aside${m[1]} class="${kind} after-same"`;
        last = m.index + m[0].length;
      }
    }
    prev = { kind, at: m.index };
  }
  return out + html.slice(last);
}

export function slugify(s: string) {
  return s
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/** Lucide icon paths (ISC), drawn at 24×24 with a stroke. */
const ICONS: Record<string, string> = {
  music: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
  clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
  map: '<path d="M14.106 5.553a2 2 0 0 0 1.788 0l3.659-1.83A1 1 0 0 1 21 4.619v12.764a1 1 0 0 1-.553.894l-4.553 2.277a2 2 0 0 1-1.788 0l-4.212-2.106a2 2 0 0 0-1.788 0l-3.659 1.83A1 1 0 0 1 3 19.381V6.618a1 1 0 0 1 .553-.894l4.553-2.277a2 2 0 0 1 1.788 0z"/><path d="M15 5.764v15"/><path d="M9 3.236v15"/>',
  swords: '<polyline points="14.5 17.5 3 6 3 3 6 3 17.5 14.5"/><line x1="13" x2="19" y1="19" y2="13"/><line x1="16" x2="20" y1="16" y2="20"/><line x1="19" x2="21" y1="21" y2="19"/><polyline points="14.5 6.5 18 3 21 3 21 6 17.5 9.5"/><line x1="5" x2="9" y1="14" y2="18"/><line x1="7" x2="4" y1="17" y2="20"/><line x1="3" x2="5" y1="19" y2="21"/>',
  scroll: '<path d="M15 12h-5"/><path d="M15 8h-5"/><path d="M19 17V5a2 2 0 0 0-2-2H4"/><path d="M8 21h12a2 2 0 0 0 2-2v-1a1 1 0 0 0-1-1H11a1 1 0 0 0-1 1v1a2 2 0 1 1-4 0V5a2 2 0 1 0-4 0v2a1 1 0 0 0 1 1h3"/>',
  lightbulb: '<path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/>',
  book: '<path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H19a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H6.5a1 1 0 0 1 0-5H20"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  hourglass: '<path d="M5 22h14"/><path d="M5 2h14"/><path d="M17 22v-4.172a2 2 0 0 0-.586-1.414L12 12l-4.414 4.414A2 2 0 0 0 7 17.828V22"/><path d="M7 2v4.172a2 2 0 0 0 .586 1.414L12 12l4.414-4.414A2 2 0 0 0 17 6.172V2"/>',
  key: '<path d="m15.5 7.5 2.3 2.3a1 1 0 0 0 1.4 0l2.1-2.1a1 1 0 0 0 0-1.4L19 4"/><path d="m21 2-9.6 9.6"/><circle cx="7.5" cy="15.5" r="5.5"/>',
  wand: '<path d="M15 4V2"/><path d="M15 16v-2"/><path d="M8 9h2"/><path d="M20 9h2"/><path d="M17.8 11.8 19 13"/><path d="M15 9h.01"/><path d="M17.8 6.2 19 5"/><path d="m3 21 9-9"/><path d="M12.2 6.2 11 5"/>',
  star: '<path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z"/>',
};
export const icon = (name: string) =>
  `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] ?? ""}</svg>`;

export const RAVEN_PATH =
  "M16 6 17.3 8.6 17.7 11.2 22 11.4 27 10.4 31.4 10 29.6 12.2 31.4 12.9 29 14.2 30.4 15.4 27.4 15.8 28.2 17 23.6 17.2 19.6 17 18.3 19.6 20.8 24.8 16 28 11.2 24.8 13.7 19.6 12.4 17 8.4 17.2 3.8 17 4.6 15.8 1.6 15.4 3 14.2 0.6 12.9 2.4 12.2 0.6 10 5 10.4 10 11.4 14.3 11.2 14.7 8.6z";
const raven = (cls = "raven") => `<svg class="${cls}" viewBox="0 0 32 32" aria-hidden="true"><path d="${RAVEN_PATH}" fill="currentColor"/></svg>`;

/* ---------- YAML blocks ---------- */

type Named = { name: string; text: string };
type StatBlock = {
  id?: string;
  /** A game-icons.net icon id, or "none". Left out: picked from the name and type. */
  icon?: string;
  name: string;
  size?: string;
  type?: string;
  alignment?: string;
  ac?: string | number;
  hp?: string | number;
  speed?: string;
  str?: number; dex?: number; con?: number; int?: number; wis?: number; cha?: number;
  saves?: string;
  skills?: string;
  vulnerabilities?: string;
  resistances?: string;
  immunities?: string;
  conditions?: string;
  senses?: string;
  languages?: string;
  cr?: string | number;
  traits?: Named[];
  actions?: Named[];
  bonus?: Named[];
  reactions?: Named[];
  legendary?: Named[];
  source?: string;
};

const mod = (score?: number) => {
  if (typeof score !== "number") return "";
  const m = Math.floor((score - 10) / 2);
  return `${score} (${m >= 0 ? "+" : "−"}${Math.abs(m)})`;
};

class BlockError extends Error {}

function parseYaml<T>(src: string, kind: string): T {
  try {
    const data = yamlLoad(src);
    if (!data || typeof data !== "object") throw new BlockError(`The ${kind} block is empty.`);
    return data as T;
  } catch (e) {
    if (e instanceof BlockError) throw e;
    const msg = e instanceof Error ? e.message.split("\n")[0] : String(e);
    throw new BlockError(`The ${kind} block has a typo: ${msg}`);
  }
}

function renderStatBlock(md: MD, src: string, env: RenderEnv) {
  const s = parseYaml<StatBlock>(src, "stat block");
  if (!s.name) throw new BlockError("The stat block needs a name.");
  const inl = (t: unknown) => md.renderInline(String(t ?? ""));
  const line = (label: string, v: unknown) => (v === undefined || v === "" ? "" : `<p><b>${label}</b> ${inl(v)}</p>`);
  const list = (items?: Named[]) =>
    (items ?? []).map((a) => `<p><b><i>${inl(a.name)}.</i></b> ${inl(a.text)}</p>`).join("");
  const section = (title: string, items?: Named[]) =>
    items?.length ? `<div class="sb-keep"><h5>${title}</h5>${list(items.slice(0, 1))}</div>${list(items.slice(1))}` : "";
  const typeLine = [s.size, s.type].filter(Boolean).join(" ") + (s.alignment ? `, ${s.alignment}` : "");
  const abil = (["str", "dex", "con", "int", "wis", "cha"] as const)
    .map((k) => `<div><span>${k.toUpperCase()}</span>${mod(s[k])}</div>`)
    .join("");
  return `<div class="statblock" id="sb-${s.id ?? slugId(s.name)}">
<div class="sb-keep"><div class="sb-head"><div><h4>${inl(s.name)}</h4>${typeLine ? `<p class="sb-type">${esc(typeLine)}</p>` : ""}</div>${gameIcon(env, "creature", s.name, s.type, s.icon)}</div>
<div class="sb-rule"></div>
${line("Armor Class", s.ac)}${line("Hit Points", s.hp)}${line("Speed", s.speed)}</div>
<div class="sb-rule"></div>
<div class="sb-abilities">${abil}</div>
<div class="sb-rule"></div>
${line("Saving Throws", s.saves)}${line("Skills", s.skills)}${line("Damage Vulnerabilities", s.vulnerabilities)}${line("Damage Resistances", s.resistances)}${line("Damage Immunities", s.immunities)}${line("Condition Immunities", s.conditions)}${line("Senses", s.senses)}${line("Languages", s.languages)}${line("Challenge", s.cr)}
${s.traits?.length ? `<div class="sb-rule"></div>${list(s.traits)}` : ""}
${section("Actions", s.actions)}${section("Bonus Actions", s.bonus)}${section("Reactions", s.reactions)}${section("Legendary Actions", s.legendary)}
${s.source ? `<p class="sb-source">${inl(s.source)}</p>` : ""}
</div>`;
}

type Npc = { id?: string; name: string; role?: string; look?: string; stats?: string; portrait?: string; [k: string]: unknown };
function renderNpc(md: MD, src: string, env: RenderEnv) {
  const n = parseYaml<Npc>(src, "NPC");
  if (!n.name) throw new BlockError("The NPC block needs a name.");
  const skip = new Set(["id", "name", "role", "look", "stats", "portrait"]);
  const fields = Object.entries(n).filter(([k]) => !skip.has(k));
  const label = (k: string) => k.charAt(0).toUpperCase() + k.slice(1);
  const stats = n.stats ? `<dt>Stats</dt><dd>${statsRef(md, String(n.stats), env)}</dd>` : "";
  return `<aside class="npc" id="npc-${n.id ?? slugId(n.name)}">
<div class="npc-head">${n.portrait ? `<img class="npc-portrait" src="${esc(n.portrait)}" alt="">` : ""}<div><h4>${md.renderInline(n.name)}</h4>${n.role ? `<p class="npc-role">${md.renderInline(n.role)}</p>` : ""}</div></div>
${n.look ? `<p class="npc-look">${md.renderInline(String(n.look))}</p>` : ""}
<dl>${stats}${fields.map(([k, v]) => `<dt>${esc(label(k))}</dt><dd>${md.renderInline(String(v))}</dd>`).join("")}</dl>
</aside>`;
}

/** "Frost Giant" → the creature's name plus where its full stat block is (a page in this manual, or the DM screen). */
function statsRef(md: MD, text: string, env: RenderEnv) {
  const name = text.replace(/\s*\(.*\)\s*$/, "").trim();
  const c = env.creatures.get(name) ?? env.creatures.get(slugId(name));
  if (c?.inManual) return `${md.renderInline(c.stat.name)} <a class="pref" href="#sb-${c.stat.id ?? slugId(c.stat.name)}"></a>`;
  return md.renderInline(text);
}

/* ---------- creatures, quick stats, scaling, locations ---------- */

type Creature = { stat: StatBlock; inManual: boolean };

function collectCreatures(chapters: string[]): Map<string, Creature> {
  const map = new Map<string, Creature>();
  const add = (yaml: string, inManual: boolean) => {
    try {
      const st = yamlLoad(yaml) as StatBlock;
      if (!st?.name) return;
      map.set(slugId(st.name), { stat: st, inManual });
      if (st.id) map.set(st.id, { stat: st, inManual });
    } catch {}
  };
  for (const c of CREATURES) {
    const m = c.text.match(/```statblock\n([\s\S]*?)```/);
    if (m && c.id !== "blank") add(m[1], false);
  }
  for (const src of chapters) for (const m of src.matchAll(/^```statblock[^\n]*\n([\s\S]*?)^```/gm)) add(m[1], true);
  return map;
}

const num = (v: unknown) => String(v ?? "").split(/\s/)[0];
const signed = (n: number) => (n >= 0 ? `+${n}` : `\u2212${Math.abs(n)}`);

function renderQuickStats(md: MD, src: string, env: RenderEnv) {
  const rows = src.split("\n").map((l) => l.replace(/^\s*-\s*/, "").trim()).filter(Boolean);
  if (!rows.length) throw new BlockError("The quick stats block is empty. Write one creature per line, like: - Wolf ×3 | key: Pack Tactics");
  const body = rows.map((row) => {
    const [head, ...parts] = row.split("|").map((x) => x.trim());
    const opt: Record<string, string> = {};
    for (const p of parts) {
      const i = p.indexOf(":");
      if (i > 0) opt[p.slice(0, i).trim().toLowerCase()] = p.slice(i + 1).trim();
    }
    const m = head.match(/^(.*?)(?:\s*[×x]\s*(\d+))?$/);
    const name = (m?.[1] ?? head).trim();
    const count = m?.[2] ? ` \u00d7${m[2]}` : "";
    const c = env.creatures.get(opt.as ?? name) ?? env.creatures.get(slugId(opt.as ?? name));
    if (!c && !(opt.ac && opt.hp)) throw new BlockError(`No stat block called "${opt.as ?? name}". Add one, pick it from the Stat block menu, or write | ac: 13 | hp: 11 yourself.`);
    const st = c?.stat;
    const ac = opt.ac ?? num(st?.ac);
    const hp = opt.hp ?? num(st?.hp);
    const init = opt.init ?? (typeof st?.dex === "number" ? signed(Math.floor((st.dex - 10) / 2)) : "\u2014");
    const where = opt.where
      ? md.renderInline(opt.where)
      : c?.inManual
        ? `<a class="pref" href="#sb-${st!.id ?? slugId(st!.name)}"></a>`
        : "DM screen";
    const as = opt.as && slugify(opt.as) !== slugify(name) ? `<span class="qs-as">${md.renderInline(opt.as)}</span>` : "";
    return `<tr><td class="qs-name">${md.renderInline(name)}${count}${as}</td><td>${esc(ac)}</td><td>${esc(hp)}</td><td>${esc(init)}</td><td>${md.renderInline(opt.key ?? "")}</td><td class="qs-where">${where}</td></tr>`;
  });
  return `<div class="quickstats"><p class="box-label">${icon("swords")} Quick stats</p><table><thead><tr><th>Creature</th><th>AC</th><th>HP</th><th>Init</th><th>Abilities</th><th>Page</th></tr></thead><tbody>${body.join("")}</tbody></table></div>`;
}

function renderScale(md: MD, src: string) {
  const data = parseYaml<Record<string, unknown>>(src, "scaling");
  const rows = Object.entries(data).map(
    ([k, v]) => `<div class="sc-row"><span class="sc-n">${esc(k.replace(/-/g, "\u2013"))}</span><span>${md.renderInline(String(v))}</span></div>`,
  );
  return `<aside class="scale"><p class="box-label">${icon("users")} Party size</p>${rows.join("")}</aside>`;
}

/** YAML turns "Crossing in a hurry: DC 12" into an object; put it back together as text. */
const asText = (v: unknown): string =>
  v && typeof v === "object" ? Object.entries(v).map(([k, x]) => `**${k}:** ${asText(x)}`).join(" ") : String(v ?? "");

type Location = { id?: string; name: string; map?: string; read?: string; facts?: unknown[] };
function renderLocation(md: MD, src: string) {
  const l = parseYaml<Location>(src, "location");
  if (!l.name) throw new BlockError("The location block needs a name.");
  // "Map 3 · A": the key (A) goes in front of the name, as adventures key their areas; the map stays under it.
  const mm = String(l.map ?? "").match(/^(.*?)\s*[·\-–]\s*([A-Z]\d{0,2})$/);
  const key = mm ? mm[2] : "";
  const mapName = mm ? mm[1] : String(l.map ?? "");
  return `<aside class="location" id="loc-${l.id ?? slugId(l.name)}">
<div class="loc-head"><h4>${key ? `<span class="loc-key">${esc(key)}.</span> ` : ""}${md.renderInline(l.name)}</h4>${mapName ? `<span class="loc-map">${md.renderInline(mapName)}</span>` : ""}</div>
${l.read ? `<p class="loc-read">${md.renderInline(String(l.read))}</p>` : ""}
${l.facts?.length ? `<ul>${l.facts.map((f) => `<li>${md.renderInline(asText(f))}</li>`).join("")}</ul>` : ""}
</aside>`;
}

type SceneInfo = { time?: string; map?: string; soundtrack?: string; type?: string; [k: string]: unknown };
function renderScene(md: MD, src: string) {
  const s = parseYaml<SceneInfo>(src, "scene");
  const known: [keyof SceneInfo, string, string][] = [
    ["time", "clock", "Time"],
    ["type", "swords", "Type"],
    ["map", "map", "Map"],
    ["soundtrack", "music", "Music"],
  ];
  const cells = known
    .filter(([k]) => s[k])
    .map(([k, ic, label]) => `<div>${icon(ic)}<span class="si-label">${label}</span><span class="si-value">${md.renderInline(String(s[k]))}</span></div>`);
  return `<div class="scene-info">${cells.join("")}</div>`;
}

type Item = { id?: string; icon?: string; name: string; type?: string; rarity?: string; attunement?: boolean | string; look?: string; text?: string; secret?: string; value?: string; card?: boolean };
function renderItem(md: MD, src: string, env: RenderEnv) {
  const it = parseYaml<Item>(src, "item");
  if (!it.name) throw new BlockError("The item block needs a name.");
  // The DMG's kind line ("Wondrous item, rare (requires attunement)"). `card` only marks items that get a physical card.
  const kind = [it.type, it.rarity].filter(Boolean).join(", ") + (it.attunement ? ` (requires attunement${typeof it.attunement === "string" ? ` ${it.attunement}` : ""})` : "");
  const meta = kind;
  return `<aside class="item" id="item-${it.id ?? slugId(it.name)}">
<p class="box-label">${gameIcon(env, "item", it.name, it.type, it.icon, "ico gi") || icon("star")} ${md.renderInline(it.name)}</p>${meta ? `<p class="item-meta">${esc(meta)}</p>` : ""}
${it.look ? `<p class="item-look">${md.renderInline(String(it.look))}</p>` : ""}${it.text ? md.render(String(it.text)) : ""}
${it.secret ? `<p class="item-secret"><b>Secret.</b> ${md.renderInline(String(it.secret))}</p>` : ""}${it.value ? `<p class="item-meta">Value: ${esc(it.value)}</p>` : ""}
</aside>`;
}

type Spell = { id?: string; icon?: string; name: string; level?: string; casting?: string; range?: string; components?: string; duration?: string; text?: string; higher?: string; source?: string };
function renderSpell(md: MD, src: string, env: RenderEnv) {
  const sp = parseYaml<Spell>(src, "spell");
  if (!sp.name) throw new BlockError("The spell block needs a name.");
  const row = (label: string, v?: string) => (v ? `<p><b>${label}:</b> ${esc(String(v))}</p>` : "");
  return `<aside class="item spell" id="spell-${sp.id ?? slugId(sp.name)}">
<p class="box-label">${gameIcon(env, "spell", sp.name, sp.level, sp.icon, "ico gi") || icon("wand")} ${md.renderInline(sp.name)}</p>${sp.level ? `<p class="item-meta">${esc(sp.level)}</p>` : ""}
<div class="spell-facts">${row("Casting Time", sp.casting)}${row("Range", sp.range)}${row("Components", sp.components)}${row("Duration", sp.duration)}</div>
${sp.text ? md.render(String(sp.text)) : ""}${sp.higher ? `<p><b><i>At higher levels.</i></b> ${md.renderInline(String(sp.higher))}</p>` : ""}
</aside>`;
}

const SRD_ATTRIBUTION = {
  "5.1": 'This work includes material taken from the System Reference Document 5.1 ("SRD 5.1") by Wizards of the Coast LLC and available at https://dnd.wizards.com/resources/systems-reference-document. The SRD 5.1 is licensed under the Creative Commons Attribution 4.0 International License available at https://creativecommons.org/licenses/by/4.0/legalcode.',
  "5.2": 'This work includes material from the System Reference Document 5.2 ("SRD 5.2") by Wizards of the Coast LLC, available at https://www.dndbeyond.com/srd. The SRD 5.2 is licensed under the Creative Commons Attribution 4.0 International License, available at https://creativecommons.org/licenses/by/4.0/legalcode.',
};

type MapInfo = { id?: string; name: string; number?: number; size?: string; squares?: string; areas?: Record<string, string> | string[]; tokens?: unknown[]; file?: string };
function renderMap(md: MD, src: string) {
  const m = parseYaml<MapInfo>(src, "map");
  if (!m.name) throw new BlockError("The map block needs a name.");
  const areas = Array.isArray(m.areas) ? m.areas.map((a, i) => [String.fromCharCode(65 + i), String(a)]) : Object.entries(m.areas ?? {});
  const facts = [m.size, m.squares && `${m.squares} squares`].filter(Boolean).join(" · ");
  return `<aside class="map-card" id="map-${m.id ?? slugId(m.name)}">
${m.file ? `<img class="map-thumb" src="${esc(String(m.file))}" alt="">` : ""}<div class="loc-head"><h4>${m.number ? `Map ${esc(m.number)} · ` : ""}${md.renderInline(m.name)}</h4>${facts ? `<span class="loc-map">${esc(facts)}</span>` : ""}</div>
${areas.length ? `<dl>${areas.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${md.renderInline(String(v))}</dd>`).join("")}</dl>` : ""}
</aside>`;
}

/* ---------- Markdown setup ---------- */

function buildMd() {
  const md = new MarkdownIt({ html: true, typographer: true, linkify: false });
  md.disable("code"); // indented text stays text, never a monospace code block
  md.set({ quotes: "“”‘’" });

  const box = (name: string, cls: string, opts: { icon?: string; label?: (arg: string) => string } = {}) =>
    md.use(container, name, {
      render(tokens: { nesting: number; info: string; map: [number, number] | null }[], idx: number) {
        const tok = tokens[idx];
        if (tok.nesting !== 1) return opts.label || opts.icon ? "</div></aside>\n" : "</aside>\n";
        const { title: arg, id } = splitIdArg(tok.info.trim().slice(name.length).trim());
        const title = opts.label ? opts.label(arg) : arg;
        const anchor = name === "cue" || name === "handout" ? ` id="${name}-${id ?? slugId(arg || name)}"` : "";
        const dl = (tok.map ? ` data-line="${tok.map[0] + 1}"` : "") + anchor;
        if (opts.icon || opts.label)
          return `<aside class="${cls}"${dl}>${opts.icon ? icon(opts.icon) : ""}<div class="box-body">${title ? `<p class="box-label">${md.renderInline(title)}</p>` : ""}\n`;
        return `<aside class="${cls}"${dl}>\n`;
      },
    });

  box("read-aloud", "read-aloud");
  box("tip", "tip", { icon: "lightbulb", label: (a) => a || "DM tip" });
  box("cue", "cue", { icon: "music", label: (a) => (a ? `Music<span class="cue-track"> · ${a}</span>` : "Music") });
  // "Organization: The Blood Hunters": the kind before the colon is set apart from the name.
  box("sidebar", "sidebar", { label: (a) => a.replace(/^([^:*_\[\]]{1,40}):\s+(?=\S)/, '<span class="label-kind">$1:</span> ') });
  box("rule", "sidebar rule-box", { icon: "book", label: (a) => a || "Rule" });
  box("secrets", "secrets", { icon: "key", label: (a) => a || "Secrets and clues" });
  box("rewards", "rewards", { icon: "star", label: (a) => a || "Rewards" });
  box("handout", "handout", { icon: "scroll", label: (a) => a || "Handout" });

  // :::wide spans both columns; it is a div, not an aside.
  md.use(container, "wide", {
    render: (tokens: { nesting: number }[], idx: number) => (tokens[idx].nesting === 1 ? '<div class="wide">\n' : "</div>\n"),
  });

  md.renderer.rules.fence = (tokens, idx, _options, env) => {
    const tok = tokens[idx];
    const kind = tok.info.trim().split(/\s+/)[0];
    const renderers: Record<string, (m: MD, s: string, e: RenderEnv) => string> = {
      statblock: renderStatBlock,
      npc: renderNpc,
      scene: renderScene,
      quickstats: renderQuickStats,
      scale: renderScale,
      location: renderLocation,
      item: renderItem,
      spell: renderSpell,
      map: renderMap,
    };
    const fn = renderers[kind];
    if (!fn) {
      // A stray or unclosed ``` would otherwise print the rest of the chapter as raw code across the page.
      const line = tok.map ? tok.map[0] + 1 : 0;
      const msg = kind ? `Unknown block "${kind}"` : "A ``` line with no block name, or a block that is never closed";
      (env as RenderEnv).errors?.push({ line, message: msg });
      return `<div class="block-error" data-line="${line}">⚠ ${esc(msg)}${line ? ` (line ${line})` : ""}</div>`;
    }
    try {
      // data-line lets the preview jump back to the source line.
      return fn(md, tok.content, env as RenderEnv).replace(/^(\s*<\w+)/, `$1 data-line="${(tok.map?.[0] ?? 0) + 1}"`);
    } catch (e) {
      const line = tok.map ? tok.map[0] + 1 : 0;
      (env as RenderEnv).errors?.push({ line, message: (e as Error).message });
      return `<div class="block-error">⚠ ${esc((e as Error).message)}${line ? ` (line ${line})` : ""}</div>`;
    }
  };

  // [[id]] or [[id|label]] links to any entity: the name (or label) plus the page it is on.
  md.inline.ruler.before("link", "entity_link", (state, silent) => {
    if (state.src.charCodeAt(state.pos) !== 0x5b || state.src.charCodeAt(state.pos + 1) !== 0x5b) return false;
    const m = state.src.slice(state.pos).match(/^\[\[([a-z0-9][a-z0-9-]*)(?:\|([^\]]+))?\]\]/);
    if (!m) return false;
    if (!silent) {
      const t = state.push("entity_link", "", 0);
      t.meta = { id: m[1], label: m[2] };
    }
    state.pos += m[0].length;
    return true;
  });
  md.renderer.rules.entity_link = (tokens, idx, _o, env) => {
    const { id, label } = tokens[idx].meta as { id: string; label?: string };
    // Blocks render their fields with md.renderInline(text) and no env, so fall back to the chapter's.
    const ctx = ((env as RenderEnv)?.entities ? env : currentEnv) as RenderEnv;
    const e = ctx?.entities?.get(id);
    if (!e) return `<span class="xref-broken">${esc(label ?? id)}</span>`;
    const href = e.kind === "scene" ? ctx.sceneAnchors.get(e.file) ?? "" : anchorOf(e);
    const text = md.renderInline(label ?? e.name);
    return e.file ? `<a class="xref xref-${e.kind}" href="#${href}">${text}</a> <a class="pref" href="#${href}"></a>` : text;
  };

  // Images with a title become figures: ![Alt](src "Caption")
  md.renderer.rules.image = (tokens, idx) => {
    const t = tokens[idx];
    const src = String(t.attrGet("src") ?? "");
    const title = t.attrGet("title") ? String(t.attrGet("title")) : "";
    const alt = t.content;
    return `<figure class="fig"><img src="${esc(src)}" alt="${esc(alt)}">${title ? `<figcaption>${md.renderInline(title)}</figcaption>` : ""}</figure>`;
  };

  // Headings get stable ids (for the table of contents) and chapters get the running-head class.
  md.renderer.rules.heading_open = (tokens, idx, _o, env) => {
    const t = tokens[idx];
    const text = tokens[idx + 1]?.content ?? "";
    const e = env as RenderEnv;
    let id = slugify(text) || `h-${idx}`;
    while (e.ids?.has(id)) id += "-x";
    e.ids?.add(id);
    if (t.tag === "h1" || t.tag === "h2") e.toc?.push({ level: t.tag === "h1" ? 1 : 2, text, id, file: e.file ?? "" });
    return `<${t.tag} id="${id}"${t.map ? ` data-line="${t.map[0] + 1}"` : ""}>`;
  };

  // Every other block remembers its source line too (paragraphs, lists, tables).
  md.core.ruler.push("source_lines", (state) => {
    for (const t of state.tokens) if (t.map && t.nesting === 1 && t.type !== "heading_open") t.attrSet("data-line", String(t.map[0] + 1));
  });

  return md;
}

let mdSingleton: MD | null = null;
let currentEnv: RenderEnv | null = null;
const getMd = () => (mdSingleton ??= buildMd());

type TocItem = { level: 1 | 2; text: string; id: string; file: string };
/** Which part of the scene art shows in the band: top, upper, center, lower, bottom or a percentage. */
const ART_Y: Record<string, string> = { top: "0%", upper: "25%", center: "50%", lower: "75%", bottom: "100%", left: "0%", right: "100%" };
function artY(v: unknown): string | undefined {
  const t = String(v ?? "").trim().toLowerCase();
  if (ART_Y[t]) return ART_Y[t];
  const n = /^(\d{1,3})%?$/.exec(t);
  return n ? `${Math.min(100, Number(n[1]))}%` : undefined;
}
type SceneMeta = { num: number; title: string; short: string; id: string; file: string; time?: string; map?: string; type?: string; art?: string; artAt?: "top" | "bottom"; artY?: string; artX?: string; artH?: number; artFull?: boolean };
type RenderEnv = {
  ids: Set<string>;
  toc: TocItem[];
  errors: { line: number; message: string }[];
  file?: string;
  creatures: Map<string, Creature>;
  scenes: SceneMeta[];
  entities: Map<string, Entity>;
  /** Chapter file → the id of its h1, for links to scenes. */
  sceneAnchors: Map<string, string>;
  /** How the scenes connect (leads-to), for [scene flow] and Where next. */
  flow?: Flow;
  /** Game icons on creatures, items and spells (manual.yml icons: false turns them off). */
  icons: boolean;
  /** Set once an icon is drawn, so the credit line goes on the last page. */
  usedIcons?: boolean;
};

/**
 * The game-icons.net icon for a creature, item or spell, as one filled vector path in the accent colour.
 * own: the block's icon field ("none" hides it, an icon id picks one); otherwise the name and type decide.
 */
function gameIcon(env: RenderEnv, kind: IconKind, name: string, type = "", own?: unknown, cls = "gi") {
  if (!env.icons || own === "none" || own === false) return "";
  const id = typeof own === "string" && iconPath(own) ? own : pickIcon(kind, name, type);
  const d = iconPath(id);
  if (!d) return "";
  env.usedIcons = true;
  return `<svg class="${cls}" width="1em" height="1em" viewBox="0 0 512 512" aria-hidden="true"><path d="${d}" fill="currentColor"/></svg>`;
}

/** ":::name" blocks that never get their closing ":::" line (they would swallow the rest of the chapter). */
export function unclosedBlocks(source: string) {
  const open: { line: number; name: string }[] = [];
  let fence = false;
  source.split("\n").forEach((text, i) => {
    const t = text.trim();
    if (t.startsWith("```")) fence = !fence;
    if (fence) return;
    const m = t.match(/^:::\s*([\w-]+)/);
    if (m) open.push({ line: i + 1, name: m[1] });
    else if (/^:::\s*$/.test(t)) open.pop();
  });
  return open.map((o) => ({ line: o.line, message: `The ":::${o.name}" block on this line is never closed. Add a line with just ":::" where it should end, or delete it.` }));
}

export type RenderIssue = { file: string; line: number; message: string; kind?: "error" | "style" };

/** One chapter's Markdown → HTML. */
function renderChapter(source: string, env: RenderEnv) {
  currentEnv = env;
  const pre = source
    // One line in, one line out, so source line numbers stay right.
    // As HTML comments: a comment block ends on its own line, so a fence or list right under the break stays intact
    // (a <div> line would swallow the lines after it up to the next blank line). Turned into divs after rendering.
    .replace(/^[ \t]*\[page break\][ \t]*$/gim, "<!--sagas:page-break-->")
    .replace(/^[ \t]*\[column break\][ \t]*$/gim, "<!--sagas:column-break-->")
    .replace(/^[ \t]*\[(?:evening|scene table)\][ \t]*$/gim, () => eveningTable(env))
    .replace(/^[ \t]*\[scene flow\][ \t]*$/gim, () => sceneFlowChart(env));
  const html = getMd().render(pre, env).replace(/<!--sagas:page-break-->/g, '<div class="page-break"></div>')
    // Inline: Paged.js takes break-after out of the stylesheet and only acts on page breaks itself.
    .replace(/<!--sagas:column-break-->/g, '<div class="column-break" style="break-after:column;-webkit-column-break-after:always"></div>');
  // Hyphenate running text only (soft hyphens), never headings or stat-block labels.
  return html.replace(/<(p|li|dd)( [^>]*)?>([\s\S]*?)<\/\1>/g, (m: string, tag: string, attrs: string = "", inner: string) =>
    /<(h\d|table|svg)/.test(inner) ? m : `<${tag}${attrs}>${hyphenateSync(inner, { minWordLength: 7 })}</${tag}>`,
  );
}

/**
 * [scene flow]: the scenes as a small flowchart, top to bottom, with the choices on the arrows and each scene's page.
 * Drawn from the same leads-to links as the Story view and Where next. HTML boxes (so page numbers work) over SVG arrows.
 */
function sceneFlowChart(env: RenderEnv) {
  const flow = env.flow;
  if (!flow?.scenes.length) return `<div class="block-error">⚠ [scene flow] draws the scene chapters, but there are none yet.</div>`;
  const W = 150, H = 48, GX = 14, GY = 34;
  const { placed, width, height } = layoutFlow(flow, W, H, GX, GY);
  const vw = Math.max(width + W, W) + 8;
  const vh = height + 8;
  const ox = W / 2 + 4;
  const pct = (v: number, of: number) => `${((v / of) * 100).toFixed(3)}%`;
  const byId = new Map(flow.scenes.map((s) => [s.id, s]));
  const edges: string[] = [];
  const labels: string[] = [];
  for (const l of flow.links) {
    const a = placed.get(l.from);
    const b = placed.get(l.to);
    if (!a || !b) continue;
    const x1 = ox + a.x, y1 = 4 + a.y + H, x2 = ox + b.x, y2 = 4 + b.y;
    if (y2 <= y1) continue;
    const my = (y1 + y2) / 2;
    // Both shapes are drawn; the theme shows one (curved by default, square corners on request).
    edges.push(`<path class="sf-c" d="M${x1} ${y1} C${x1} ${my}, ${x2} ${my}, ${x2} ${y2 - 3}" fill="none" stroke="currentColor" stroke-width="1" marker-end="url(#sf-arrow)"/>`);
    edges.push(`<path class="sf-s" d="M${x1} ${y1} V${my} H${x2} V${y2 - 3}" fill="none" stroke="currentColor" stroke-width="1" stroke-linejoin="round" marker-end="url(#sf-arrow)"/>`);
    if (l.label) labels.push(`<span class="sf-choice" style="left:${pct((x1 + x2) / 2, vw)};top:${pct(my, vh)}">${esc(l.label)}</span>`);
  }
  const cards = flow.scenes
    .filter((s) => placed.has(s.id))
    .map((s) => {
      const p = placed.get(s.id)!;
      const href = `#${env.sceneAnchors.get(s.file) ?? ""}`;
      return `<a class="sf-card" href="${href}" style="left:${pct(ox + p.x - W / 2, vw)};top:${pct(4 + p.y, vh)};width:${pct(W, vw)};height:${pct(H, vh)}"><b>${s.number}</b><span class="sf-name">${esc(s.name)}</span><span class="sf-meta">${esc(s.time ?? "")} <span class="pref-wrap"><span class="pref" data-href="${href}"></span></span></span></a>`;
    })
    .join("");
  const anyTime = flow.scenes.filter((s) => s.floating);
  const any = anyTime.length ? `<p class="sf-any"><b>Any time:</b> ${anyTime.map((s) => `${s.number}. ${esc(s.name)}`).join(", ")}</p>` : "";
  const routes = flow.routes.filter((r) => r.minutes > 0).map((r) => r.minutes);
  const span = routes.length ? (Math.min(...routes) === Math.max(...routes) ? fmtMin(Math.max(...routes)) : `${fmtMin(Math.min(...routes))} to ${fmtMin(Math.max(...routes))}`) : "";
  return `<figure class="scene-flow"><div class="sf-chart" style="aspect-ratio:${vw}/${vh}"><svg viewBox="0 0 ${vw} ${vh}" preserveAspectRatio="none" aria-hidden="true"><defs><marker id="sf-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 1 L9 5 L0 9 z" fill="currentColor"/></marker></defs>${edges.join("")}</svg>${cards}${labels.join("")}</div>${any}${span ? `<figcaption>${flow.routes.length} ${flow.routes.length === 1 ? "route" : "routes"}, ${span}</figcaption>` : ""}</figure>`;
}
const fmtMin = (m: number) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ""}`);

/** [scene table] (or the older [evening]): every scene with its time, type and map, read from the scene chapters. */
function eveningTable(env: RenderEnv) {
  if (!env.scenes.length) return `<div class="block-error">⚠ [scene table] lists the scene chapters, but there are none yet. Scene chapters start with # Scene 1: Title.</div>`;
  const md = getMd();
  const rows = env.scenes
    .map(
      (sc) =>
        `<tr><td class="ev-n">${sc.num}</td><td><a href="#${sc.id}">${md.renderInline(sc.title)}</a></td><td>${md.renderInline(sc.type ?? "")}</td><td class="ev-map">${esc(/^none$/i.test(sc.map ?? "") || !sc.map ? "\u2014" : (sc.map.match(/^Map\s+\d+/)?.[0] ?? sc.map))}</td><td class="ev-t">${esc(sc.time ?? "")}</td></tr>`,
    )
    .join("");
  return `<table class="evening"><thead><tr><th>#</th><th>Scene</th><th>Type</th><th>Map</th><th>Time</th></tr></thead><tbody>${rows}</tbody></table>`;
}

/** Optional YAML front matter at the top of a chapter file: ---\ntemplate: at-a-glance\n--- */
type ChapterMeta = { template?: string; keywords?: string[]; scene?: number; short?: string; line?: string | boolean };
function splitFrontMatter(source: string): { meta: ChapterMeta; body: string; offset: number; error?: string } {
  const m = source.match(/^---[ \t]*\n([\s\S]*?)\n---[ \t]*(\n|$)/);
  if (!m) return { meta: {}, body: source, offset: 0 };
  // Keep the line count so error line numbers still match the editor.
  const blank = "\n".repeat(m[0].split("\n").length - 1);
  try {
    return { meta: (yamlLoad(m[1]) ?? {}) as ChapterMeta, body: blank + source.slice(m[0].length), offset: 0 };
  } catch (e) {
    return { meta: {}, body: blank + source.slice(m[0].length), offset: 0, error: `The settings at the top of this chapter have a typo: ${(e as Error).message.split("\n")[0]}` };
  }
}

const SCENE_RE = /^#\s+Scene\s+(\d+)\s*[:.–-]\s*(.+)$/im;

function sceneOf(name: string, meta: ChapterMeta, body: string): SceneMeta | null {
  const h = body.match(SCENE_RE);
  const h1 = body.match(/^#\s+(.+)$/m)?.[1]?.trim();
  const n = meta.scene ?? (h ? Number(h[1]) : NaN);
  if (!h1 || isNaN(n)) return null;
  const title = h ? h[2].trim() : h1;
  const info = body.match(/^```scene[^\n]*\n([\s\S]*?)^```/m);
  let extra: Partial<SceneMeta> = {};
  try {
    if (info) extra = (yamlLoad(info[1]) ?? {}) as Partial<SceneMeta>;
  } catch {}
  return {
    num: n,
    title,
    short: meta.short ?? title.replace(/^(the|a|an)\s+/i, ""),
    id: slugify(h1),
    file: name,
    time: extra.time ? String(extra.time) : undefined,
    map: extra.map ? String(extra.map) : undefined,
    type: extra.type ? String(extra.type) : undefined,
    // "art: none" means this scene has no art: no image and no empty frame either.
    art: extra.art ? String(extra.art) : undefined,
    artAt: /^bottom$/i.test(String((extra as Record<string, unknown>)["art-at"] ?? "")) ? "bottom" : "top",
    artY: artY((extra as Record<string, unknown>)["art-y"]),
    artX: artY((extra as Record<string, unknown>)["art-x"]),
    // How tall the art band is: band (80 mm, the default), tall or big.
    artFull: /^full$/i.test(String((extra as Record<string, unknown>)["art-size"] ?? "")),
    artH: ({ tall: 120, big: 170 } as Record<string, number>)[String((extra as Record<string, unknown>)["art-size"] ?? "").toLowerCase()] ?? 80,
  };
}

/** The running footer: every scene in order, the current one highlighted. */
/**
 * The chapter head (art band, title, glance bar and a :::wide right after the title) sits outside the two-column
 * body. Safari draws text above a column-spanning title, so nothing in the head spans columns any more.
 */
function splitHead(body: string): { head: string; rest: string } {
  const end = body.indexOf("</h1>");
  if (end < 0) return { head: "", rest: body };
  let i = end + 5;
  // Pull up the glance bar and a :::wide block (balanced divs) that follow the title directly.
  for (;;) {
    const m = /^\s*<div class="(glance-bar|wide)"/.exec(body.slice(i));
    if (!m) break;
    let depth = 0;
    let j = i + m[0].length - m[0].trimStart().length;
    const re = /<div\b|<\/div>/g;
    re.lastIndex = j;
    let t: RegExpExecArray | null;
    while ((t = re.exec(body))) {
      depth += t[0] === "</div>" ? -1 : 1;
      if (depth === 0) { j = t.index + 6; break; }
    }
    if (depth !== 0) break;
    i = j;
  }
  return { head: body.slice(0, i), rest: body.slice(i) };
}

/**
 * "Where next" at the end of a scene, from its leads-to links: each way on with its page. Left out when play
 * simply goes on to the next scene in the book, and at an ending.
 */
function whereNext(file: string, flow: Flow, anchors: Map<string, string>) {
  const sc = flow.scenes.find((s) => s.file === file);
  if (!sc || sc.ending) return "";
  const outs = flow.links.filter((l) => l.from === sc.id && !l.implicit);
  if (!outs.length) return "";
  const main = flow.scenes.filter((s) => !s.floating);
  const following = main[main.indexOf(sc) + 1];
  if (outs.length === 1 && !outs[0].label && outs[0].to === following?.id) return "";
  const ways = outs
    .map((l) => {
      const to = flow.scenes.find((s) => s.id === l.to);
      if (!to) return "";
      const href = `#${anchors.get(to.file) ?? ""}`;
      return `<span class="wn-way">${l.label ? `${esc(l.label)}: ` : ""}<a class="xref" href="${href}">Scene ${to.number}, ${esc(to.name)}</a> <a class="pref" href="${href}"></a></span>`;
    })
    .filter(Boolean);
  return ways.length ? `<p class="where-next"><b>Where next.</b> ${ways.join(" ")}</p>` : "";
}

function timeline(scenes: SceneMeta[], current?: number) {
  if (!scenes.length) return "";
  const items = scenes
    // Quiet footer: the scene numbers, with the current scene's name beside its number.
    .map((sc) => (sc.num === current ? `<span class="tl-item now"><b>${sc.num}</b> ${esc(sc.short)}</span>` : `<span class="tl-item"><b>${sc.num}</b></span>`))
    .join("");
  return `<div class="timeline-run">${items}</div>`;
}

export function parseSettings(text: string): { settings: ManualSettings; error?: string } {
  try {
    const data = (yamlLoad(text) ?? {}) as Partial<ManualSettings>;
    return { settings: { title: "Untitled manual", ...data } as ManualSettings };
  } catch (e) {
    return { settings: { title: "Untitled manual" }, error: `manual.yml has a typo: ${(e as Error).message.split("\n")[0]}` };
  }
}

export type RenderedManual = { html: string; settings: ManualSettings; theme: Theme; issues: RenderIssue[]; toc: TocItem[] };

export function renderManual(source: ManualSource): RenderedManual {
  const src = orderSource(source);
  const parsed = parseSettings(src.settings);
  const settings = parsed.settings;
  const theme = resolveTheme(src.theme, settings);
  const brand = theme.brand.name;
  const logo = (cls: string) =>
    theme.brand.logo === "none" ? "" : theme.brand.logo === "raven" ? raven(cls) : `<img class="${cls}" src="${esc(theme.brand.logo)}" alt="">`;
  const issues: RenderIssue[] = parsed.error ? [{ file: "manual.yml", line: 0, message: parsed.error }] : [];
  if (parsed.settings.theme && !src.theme) issues.push({ file: "manual.yml", line: 0, message: `There is no theme called "${parsed.settings.theme}". Pick one in File › Manual settings.` });

  const parts = src.chapters.map((c) => {
    const fm = splitFrontMatter(c.source);
    if (fm.error) issues.push({ file: c.name, line: 1, message: fm.error });
    issues.push(...unclosedBlocks(c.source).map((e) => ({ file: c.name, ...e })));
    return { name: c.name, ...fm };
  });
  const scenes = parts
    .map((p) => sceneOf(p.name, p.meta, p.body))
    .filter((x): x is SceneMeta => x !== null)
    .sort((a, b) => a.num - b.num);
  const model = buildModel(src);
  const entities = new Map(model.entities.map((e) => [e.id, e] as const));
  const sceneAnchors = new Map(
    parts.map((p) => [p.name, slugify(p.body.match(/^#\s+(.+)$/m)?.[1] ?? "")] as const),
  );
  const flow = sceneFlow(model.entities);
  const env: RenderEnv = { ids: new Set(), toc: [], errors: [], creatures: collectCreatures(parts.map((p) => p.body)), scenes, entities, sceneAnchors, flow, icons: settings.icons !== false };
  const useTimeline = theme.page.footer === "timeline";
  // Scene tabs on the page edge were dropped (Magnus, 2026-12-04): the footer and running head already say where you are.
  const useTabs = false;

  const chapters: string[] = [];
  // A chapter with `template: credits` goes on the back of the title page, like a book's imprint page.
  const credits: string[] = [];
  // Drop caps open a part, like a book's chapter openers: the manual's first chapter and every scene.
  // Reference chapters (rules primer, creatures, maps, credits) start plainly.
  let firstChapterSeen = false;
  for (const p of parts) {
    env.file = p.name;
    env.errors = [];
    const sc = scenes.find((x) => x.file === p.name);
    const isGlance = p.meta.template === "at-a-glance";
    const isCredits = p.meta.template === "credits";
    const oneCol = /^[ \t]*\[one column\][ \t]*$/im.test(p.body);
    let body = renderChapter(p.body.replace(/^[ \t]*\[one column\][ \t]*$/gim, ""), env);
    // Keep a heading with the first thing under it (a paragraph, list or box): Chromium ignores break-after: avoid
    // inside columns, so wrap the pair in a block that may not break. The heading part may not run past another
    // heading, or a heading followed by a box would sweep everything up to the next paragraph into one block.
    body = body.replace(/(<h[23]\b[^>]*>(?:(?!<\/?h[1-6]\b)[\s\S])*?<\/h[23]>)\s*(<(p|ul|ol|aside|table)\b[^>]*>[\s\S]*?<\/\3>)/g, '<div class="keep">$1$2</div>');
    // Every table in a wrapper (see .tbl in manual.css): laid out as one unbreakable piece, the same in every browser.
    body = body.replace(/<table\b[\s\S]*?<\/table>/g, (t) => `<div class="tbl">${t}</div>`);
    body = markSameTrack(markRuns(body));
    if (isGlance) {
      // One quiet line under the title: the chapter's own words (line:), none (line: none), or keywords and the table facts.
      const own = p.meta.line;
      const line = own === false || own === "none" ? "" : typeof own === "string" && own.trim() ? getMd().renderInline(own.trim()) : esc(glanceLine(p.meta.keywords, settings));
      const bar = line ? `<div class="glance-bar">${line}</div>` : "";
      body = body.replace(/(<\/h1>)/, `$1${bar}`);
    }
    issues.push(...env.errors.map((e) => ({ file: p.name, ...e })));
    const run =
      (useTimeline ? timeline(scenes, sc?.num) : "") +
      (useTabs ? `<div class="tab-run${sc ? "" : " tab-empty"}">${sc ? `<span>Scene</span><b>${sc.num}</b>` : isGlance ? "<span>At a glance</span>" : ""}</div>` : "");
    const opensPart = !isGlance && !isCredits && (!!sc || !firstChapterSeen);
    if (!isGlance && !isCredits) firstChapterSeen = true;
    if (opensPart && !oneCol && theme.page.dropcap) body = dropCap(body);
    // A place on the scene's own map needs no "Map 3" line: the key letter in front of its name is enough.
    const sceneMap = sc?.map?.match(/^Map\s+\d+/)?.[0];
    if (sceneMap) body = body.replace(new RegExp(`<span class="loc-map">${sceneMap}</span>`, "g"), "");
    // Scene art: a full-bleed band, either above the title (torn bottom edge) or at the foot of the scene's
    // last page (torn top edge). The scene's art, or a placeholder until it exists.
    let closer = "", beforeScene = "", afterScene = "";
    if (sc && sc.art !== "none" && (sc.art || theme.page.artPlaceholders)) {
      const cls = sc.artAt === "bottom" ? "closer-art" : "opener-art";
      // A different torn edge per scene, so the art doesn't end in the same shape on every scene.
      // The theme picks the kind of edge (torn, deckle, brush or straight).
      const tear = ((Math.max(1, Number(sc.num) || 1) - 1) % 8) + 1;
      const kind = theme.page.artEdge;
      const sizeCss = `--art-h:${sc.artH ?? 80}mm`;
      const tearCss = sizeCss + ";" + (kind === "straight"
        ? "--torn:linear-gradient(#000,#000);--torn-top:linear-gradient(#000,#000)"
        : `--torn:url('/manual-assets/edges/${kind}-${tear}.svg');--torn-top:url('/manual-assets/edges/${kind}-top-${tear}.svg')`);
      if (sc.artFull) {
        // Full page: the art gets a page of its own, edge to edge (into the bleed), before the scene or after its text.
        // The theme's art edge runs down the side toward the spine, where the picture meets the facing page.
        const edge = kind === "straight" ? "" : ` data-edge="${kind}-SIDE-${tear}"`;
        const pageArt = `<section class="art-page${sc.art ? "" : " placeholder"}" data-file="${esc(p.name)}"${edge}${sc.art ? ` data-art="${esc(sc.art)}" data-art-pos="${sc.artX ?? "50%"} ${sc.artY ?? "50%"}"` : ""}>${sc.art ? "" : "<span>Scene art goes here</span>"}</section>`;
        if (sc.artAt === "bottom") afterScene = pageArt;
        else beforeScene = pageArt;
      } else {
      const art = sc.art
        ? `<div class="${cls}" style="${tearCss};background-image:url('${esc(sc.art)}')${sc.artY || sc.artX ? `;background-position:${sc.artX ?? "50%"} ${sc.artY ?? "50%"} !important` : ""}"></div>`
        : `<div class="${cls} placeholder" style="${tearCss}"><span>Scene art goes here</span></div>`;
      if (sc.artAt === "bottom") closer = art;
      else body = body.replace(/<h1\b/, `${art}<h1`);
      }
    }
    // Mark the chapter title (Paged.js turns :first-of-type into a check that also hits the first div, so use a class).
    body = body.replace(/<h1\b([^>]*)>/, (m, attrs: string) =>
      /class="/.test(attrs) ? `<h1${attrs.replace(/class="/, 'class="ch-title ')}>` : `<h1 class="ch-title"${attrs}>`,
    );
    const { head, rest } = splitHead(body);
    body = `${head ? `<div class="ch-head">${head}</div>` : ""}<div class="ch-body">${rest}${sc ? whereNext(p.name, flow, sceneAnchors) : ""}</div>${closer}`;
    if (isCredits) {
      credits.push(`<div class="imprint-part" data-file="${esc(p.name)}">${body}</div>`);
      continue;
    }
    const cls = ["chapter", oneCol && "one-column", isGlance && "glance", sc && "scene"].filter(Boolean).join(" ");
    chapters.push(`${beforeScene}<section class="${cls}" data-file="${esc(p.name)}">${run}${body}</section>${afterScene}`);
  }

  const facts = [
    settings.players && [icon("users"), `${settings.players} players`],
    settings.level && [icon("star"), `Level ${settings.level}`],
    settings.length && [icon("hourglass"), settings.length],
  ].filter(Boolean) as [string, string][];

  const title = `<section class="title-page">
  <div class="tp-top"${settings.coverText === false ? ' style="visibility:hidden"' : ""}>${logo("tp-raven")}${brand ? `<span class="tp-brand">${esc(brand)}</span>` : ""}</div>
  <div class="tp-main"${settings.coverText === false ? ' style="visibility:hidden"' : ""}>
    ${settings.series ? `<p class="tp-series">${esc(settings.series)}</p>` : ""}
    <h1 class="tp-title">${esc(settings.title)}</h1>
    ${settings.subtitle ? `<p class="tp-subtitle">${esc(settings.subtitle)}</p>` : ""}
    ${settings.tagline ? `<p class="tp-tagline">${esc(settings.tagline)}</p>` : ""}
  </div>
  <div class="tp-facts">${facts.map(([i, t]) => `<span>${i}${esc(t)}</span>`).join("")}</div>
  ${theme.brand.badge ? `<p class="tp-badge">${esc(theme.brand.badge)}</p>` : ""}
</section>`;

  // Inside the cover: a title page, and on its back the credits and the licence text (small, at the foot).
  const titlePage = `<section class="half-title">
  ${settings.series ? `<p class="ht-series">${esc(settings.series)}</p>` : ""}
  <h1 class="ht-title">${esc(settings.title)}</h1>
  ${settings.subtitle ? `<p class="ht-subtitle">${esc(settings.subtitle)}</p>` : ""}
  ${adventureLine(settings) ? `<p class="ht-facts">${esc(adventureLine(settings))}</p>` : ""}
  ${theme.brand.badge ? `<p class="ht-badge">${esc(theme.brand.badge)}</p>` : ""}
</section>`;

  const glanceFiles = new Set(parts.filter((p) => p.meta.template === "at-a-glance").map((p) => p.name));
  const creditFiles = new Set(parts.filter((p) => p.meta.template === "credits").map((p) => p.name));
  // Contents like a printed rulebook: two columns, the manual's sections as parts (name and page over a rule),
  // chapters under them with dot leaders, and each chapter's sections below in plain text.
  const items = env.toc.filter((t) => !creditFiles.has(t.file) && (!glanceFiles.has(t.file) || t.level === 1));
  const item = (t: TocItem) => `<li class="toc-l${t.level}"><a href="#${t.id}">${esc(getMd().utils.unescapeAll(t.text))}</a></li>`;
  // Each chapter with its sections in one group, so a column never splits them.
  const list = (ts: TocItem[]) => {
    const chunks: TocItem[][] = [];
    ts.forEach((t) => (t.level === 1 || !chunks.length ? chunks.push([t]) : chunks[chunks.length - 1].push(t)));
    return chunks.map((c) => `<ol class="toc-ch">${c.map(item).join("")}</ol>`).join("");
  };
  const sections = readSections(src.settings, src.chapters.map((c) => c.name), (n) => src.chapters.find((c) => c.name === n)?.source ?? "");
  const placed = new Set<TocItem>();
  const groups = sections
    .map((sec) => {
      const own = items.filter((t) => sec.chapters.includes(t.file));
      own.forEach((t) => placed.add(t));
      const first = own.find((t) => t.level === 1);
      if (!first) return "";
      return `<div class="toc-part"><a class="toc-part-title" href="#${first.id}">${esc(sec.title)}</a>${list(own)}</div>`;
    })
    .join("");
  const rest = items.filter((t) => !placed.has(t));
  const toc = `<section class="toc">${useTabs ? '<div class="tab-run tab-empty"></div>' : ""}<h2 class="toc-title">Contents</h2><div class="toc-cols">${groups}${rest.length ? `<div class="toc-part">${list(rest)}</div>` : ""}</div></section>`;

  issues.push(...model.issues);
  // SRD content needs its CC-BY attribution: add it at the end if the manual uses an SRD and doesn't credit it yet.
  const all = src.chapters.map((c) => c.source).join("\n");
  const legal = (["5.1", "5.2"] as const)
    .filter((v) => new RegExp(`SRD ${v.replace(".", "\\.")}\\b`).test(all) && !all.includes(`System Reference Document ${v}`))
    .map((v) => `<p class="srd-legal">${SRD_ATTRIBUTION[v]}</p>`)
    .join("");
  const edition = [settings.version && `Version ${settings.version}`, settings.date].filter(Boolean).join(", ");
  const editionLine = edition ? `<p class="imprint-edition">${esc(String(edition))}</p>` : "";
  const imprint = credits.length || legal || editionLine ? `<section class="imprint">${credits.join("")}${legal}${editionLine}</section>` : "";
  // The back cover: the blurb, the table facts, the brand at the foot and room for a barcode. Only when it has something to say.
  const blurb = String(settings.back ?? "").trim();
  const backCover =
    blurb || settings.backImage
      ? `<section class="back-cover">
  <p class="bc-title">${esc(settings.title)}</p>
  <div class="bc-main">${blurb ? getMd().render(blurb) : ""}</div>
  ${adventureLine(settings) ? `<p class="bc-facts">${esc(adventureLine(settings))}${settings.length ? `<br>${esc(settings.length)}` : ""}</p>` : ""}
  <div class="bc-foot"><span class="bc-brand">${logo("tp-raven")}${brand ? `<span class="tp-brand">${esc(brand)}</span>` : ""}</span>${settings.barcode ? '<span class="bc-barcode"></span>' : ""}</div>
</section>`
      : "";
  // The one place inside the book the brand appears again: a small colophon at the very end.
  const colophon = [logo("colophon-raven"), brand && `<span>${esc(brand)}</span>`, theme.brand.colophon && `<small>${esc(theme.brand.colophon)}</small>`,
    (env.usedIcons || (theme.ornaments.line !== "none" && isIconMark(theme.ornaments.mark))) && `<small class="colophon-credit">${esc(GAME_ICONS_CREDIT)}</small>`].filter(Boolean).join("");
  if (chapters.length && colophon) chapters[chapters.length - 1] = chapters[chapters.length - 1].replace(/<\/section>$/, `<div class="colophon">${colophon}</div></section>`);

  // Order like a book: cover, title page, credits on its back, contents, then the chapters in section order
  // (an at-a-glance chapter starts on a left page, so its spread opens flat).
  return { html: title + titlePage + imprint + toc + chapters.join("\n") + backCover, settings, theme, issues, toc: env.toc };
}

/**
 * Keeps a section heading with the paragraph after it, so a heading never ends a column on its own
 * (Chromium ignores break-after: avoid inside columns).
 */
/** A drop cap on the chapter's first paragraph of running text (not one inside a box or a table). */
function dropCap(html: string) {
  const start = html.indexOf("</h1>");
  if (start < 0) return html;
  const re = /<(\/?)(aside|div|table|ul|ol|figure|p)\b([^>]*)>/g;
  re.lastIndex = start;
  let depth = 0;
  for (let m; (m = re.exec(html)); ) {
    const [tag, close, name, attrs] = m;
    if (name === "p" && !close && depth === 0) {
      const after = m.index + tag.length;
      const rest = html.slice(after);
      const letter = rest.match(/^((?:<[^>]+>)*)([“"‘']?[\p{L}\p{N}])/u);
      if (!letter) return html;
      const open = `<p${attrs.replace(/class="/, 'class="has-dropcap ') || ""}${/class="/.test(attrs) ? "" : ' class="has-dropcap"'}>`;
      return html.slice(0, m.index) + open + letter[1] + `<span class="dropcap">${letter[2]}</span>` + rest.slice(letter[0].length);
    }
    if (name !== "p") depth += close ? -1 : 1;
  }
  return html;
}

/* ---------- the full HTML document the preview and the PDF use ---------- */

const ordinal = (n: number) => `${n}${[11, 12, 13].includes(n % 100) ? "th" : ["th", "st", "nd", "rd"][n % 10] ?? "th"}`;
/** The automatic line under an at-a-glance title: "Survival horror, escape, Copenhagen. An adventure for 3–6 characters of 5th level, 3½–4 hours". */
export function glanceLine(keywords: unknown, s: { players?: unknown; level?: unknown; length?: unknown }) {
  const kw = (Array.isArray(keywords) ? keywords : keywords ? [keywords] : []).map((k) => String(k).trim()).filter(Boolean);
  const facts = [adventureLine(s), String(s.length ?? "").trim()].filter(Boolean).join(", ");
  return [kw.join(", "), facts].filter(Boolean).join(". ");
}
/** The classic title page line: "An adventure for 3–6 characters of 5th level". */
export function adventureLine(s: { players?: unknown; level?: unknown }) {
  const players = String(s.players ?? "").trim();
  const level = String(s.level ?? "").trim();
  if (!players && !level) return "";
  const range = level.match(/^(\d+)\s*(?:[–-]|to)\s*(\d+)$/);
  const lvl = /^\d+$/.test(level) ? `${ordinal(+level)} level` : range ? `${ordinal(+range[1])} to ${ordinal(+range[2])} level` : level ? `level ${level}` : "";
  const who = players ? `${players} ${players === "1" ? "character" : "characters"}` : "characters";
  return `An adventure for ${who}${lvl ? ` of ${lvl}` : ""}`;
}

export function manualDocument(
  rendered: RenderedManual,
  opts: { variant: Variant; base: string; autoprint?: boolean; interactive?: boolean },
) {
  const { settings } = rendered;
  const v = opts.variant;
  // No <base>: it would turn the table of contents' #links into external links in the PDF.
  const b = opts.base.replace(/\/$/, "");
  const body = rendered.html.replace(/(src|href)="\/(?!\/)/g, `$1="${b}/`);
  // The theme's CSS and the variant's page rules sit after manual.css so they win.
  const cover = typeof settings.cover === "string" && /^(\/(?!\/)|https:\/\/)[^"'()\s]+$/.test(settings.cover.trim()) ? settings.cover.trim() : "";
  const dk = palette(rendered.theme.colors).dark;
  // The shade under the cover text: deep behind the title block (at the foot or the head), light behind the brand.
  const pg = rendered.theme.page;
  const shade = pg.coverShade === "none" ? null : pg.coverShade === "soft" ? ["cc", "8c", "50%", "66"] : ["f5", "d9", "62%", "99"];
  const [titleSide, brandSide] = pg.coverTitle === "top" ? ["bottom", "top"] : ["top", "bottom"];
  const shades = !shade
    ? ""
    : settings.coverText === false
      ? `linear-gradient(to top, ${dk}e6 0%, ${dk}00 22%), `
      : `linear-gradient(to ${titleSide}, ${dk}${shade[0]} 0%, ${dk}${shade[1]} 30%, ${dk}00 ${shade[2]}), ` +
        (pg.coverBrand || pg.coverTitle === "top" ? `linear-gradient(to ${brandSide}, ${dk}${shade[3]}, ${dk}00 24%), ` : "");
  const backArt = typeof settings.backImage === "string" && /^(\/(?!\/)|https:\/\/)[^"'()\s]+$/.test(settings.backImage.trim()) ? settings.backImage.trim() : "";
  const backCss = backArt
    ? `@page backcover { background-image: linear-gradient(${dk}d9, ${dk}a6 55%, ${dk}e6), url("${backArt.startsWith("/") ? b + backArt : backArt}"); background-size: cover; background-position: center; }\n`
    : "";
  const coverCss = backCss + (cover
    ? `@page cover { background-image: ${shades}url("${cover.startsWith("/") ? b + cover : cover}"); background-size: cover; background-position: center; background-repeat: no-repeat; }\n`
    : "");
  const pageCss =
    themeCss(rendered.theme, b) +
    "\n" +
    coverCss +
    (v === "print"
      ? `@page { size: 210mm 297mm; bleed: 3mm; marks: crop; }`
      : ``);
  return `<!doctype html>
<html lang="en" data-variant="${v}"${opts.interactive ? ' data-interactive="1"' : ""}>
<head>
<meta charset="utf-8">
<title>${esc(settings.title)}${settings.subtitle ? ` – ${esc(settings.subtitle)}` : ""}</title>
<meta name="robots" content="noindex">
<link rel="stylesheet" href="${b}/manual-assets/manual.css">
<style>${pageCss}</style>
<script>
window.PagedConfig = { auto: true, after: function (flow) {
  var css = document.createElement("link"); css.rel = "stylesheet"; css.href = "${b}/manual-assets/preview.css"; css.media = "screen";
  document.head.appendChild(css);
  document.documentElement.dataset.pages = flow.total;
  // Paper texture: page n (from 1, the cover is a right page) sits in spread floor(n / 2), left page when n is even.
  // Each spread gets one of four two-page sheets; after the first four the whole sheet is mirrored, which swaps its
  // halves, so facing pages still join up. Fixed order, so the PDF is the same every time.
  document.querySelectorAll(".pagedjs_page").forEach(function (pg, i) {
    var sh = pg.querySelector(".pagedjs_sheet");
    if (!sh || pg.classList.contains("pagedjs_cover_page")) return;
    var n = i + 1, spread = Math.floor(n / 2), sheet = ((spread + 3) % 4) + 1, flip = Math.floor((spread + 3) / 4) % 2 === 0;
    var left = n % 2 === 0;
    sh.dataset.paper = sheet + (left !== flip ? "l" : "r");
    if (flip) sh.dataset.flip = "";
  });
  // Screen pixels per millimetre right now (the preview may be zoomed while this runs), so sizes are set in mm
  // and stay right at every zoom.
  function pxPerMm(host) {
    var probe = document.createElement("div");
    probe.style.cssText = "position:absolute;visibility:hidden;width:0;height:100mm;top:0;left:0";
    host.appendChild(probe);
    var k = probe.getBoundingClientRect().height / 100;
    probe.remove();
    return k || 96 / 25.4;
  }
  // A chapter's last page: fill the left column to the foot of the page before the right one, like a printed rulebook,
  // instead of balancing both columns two thirds down. Only when nothing else follows the text on that page.
  document.querySelectorAll(".chapter > .ch-body:not([data-split-to])").forEach(function (body) {
    var ch = body.parentElement, area = body.closest(".pagedjs_page_content");
    if (!area || body.nextElementSibling || ch.classList.contains("one-column")) return;
    if (getComputedStyle(body).columnCount !== "2") return;
    // Always fill first, however short the page: the same on every browser, and text reads straight down from the top
    // of the left column. Set in mm: Safari balances a column box without a fixed height even when told to fill.
    var top = body.getBoundingClientRect().top;
    var k = pxPerMm(area), room = (area.getBoundingClientRect().bottom - top) / k - 1;
    body.style.flex = "none";
    body.style.height = room + "mm";
    body.style.columnFill = "auto";
    // A block that may not split can push text into a third column off the page: then keep the balanced layout.
    if (body.scrollWidth > body.clientWidth + 2) { body.style.height = "auto"; body.style.columnFill = "balance"; }
  });
  // Art above a scene title: drawn on the page sheet from the top edge; the block in the text only keeps the room.
  document.querySelectorAll(".opener-art").forEach(function (el) {
    var page = el.closest(".pagedjs_page"), sheet = page && page.querySelector(".pagedjs_sheet");
    if (!sheet || el.classList.contains("opener-band")) return;
    // The room the art took in the text becomes padding on the head (same height, so pages break the same way):
    // Safari painted the title a second time next to a hidden block left in its place.
    var head = el.parentElement, room = el.getBoundingClientRect().height + parseFloat(getComputedStyle(el).marginBottom || "0");
    sheet.appendChild(el);
    el.classList.add("opener-band");
    if (head) head.style.paddingTop = (room / pxPerMm(sheet)) + "mm";
    page.classList.add("has-opener-art");
  });
  // Full-page scene art: drawn on the whole sheet, bleed included.
  document.querySelectorAll(".art-page").forEach(function (el) {
    var page = el.closest(".pagedjs_page"), sheet = page && page.querySelector(".pagedjs_sheet");
    if (!sheet) return;
    var fill = document.createElement("div");
    fill.className = "art-page-fill" + (el.classList.contains("placeholder") ? " placeholder" : "");
    var src = el.getAttribute("data-art");
    if (src) { fill.style.backgroundImage = "url('" + src.replace(/'/g, "%27") + "')"; fill.style.backgroundPosition = el.getAttribute("data-art-pos") || "50% 50%"; }
    var edge = el.getAttribute("data-edge");
    if (edge) {
      // Toward the spine: the right side on a left page, the left side on a right page.
      var side = page.classList.contains("pagedjs_left_page") ? "right" : "left";
      var m = "url('/manual-assets/edges/" + edge.replace("SIDE", side) + ".svg'), linear-gradient(#000, #000)";
      fill.style.webkitMaskImage = fill.style.maskImage = m;
      fill.style.webkitMaskSize = fill.style.maskSize = "13mm 100%, calc(100% - 13mm + 2px) 100%";
      fill.style.webkitMaskPosition = fill.style.maskPosition = side === "right" ? "right, left" : "left, right";
      fill.style.webkitMaskRepeat = fill.style.maskRepeat = "no-repeat";
    }
    else fill.innerHTML = el.innerHTML;
    el.innerHTML = "";
    sheet.appendChild(fill);
    page.classList.add("has-art-page");
  });
  // Art at the foot of a scene: a band as tall as the scene asks (80 mm unless Scene settings say otherwise), on the page's
  // bottom edge. Less room than that under the last text: the band shrinks to fit.
  // Less than about 35 mm left: the art is left out on that page.
  document.querySelectorAll(".closer-art").forEach(function (el) {
    var page = el.closest(".pagedjs_page"), sheet = page && page.querySelector(".pagedjs_sheet"), area = el.closest(".pagedjs_page_content");
    var body = el.previousElementSibling;
    if (!sheet || !area || !body || !body.classList.contains("ch-body")) { el.style.display = "none"; return; }
    // Balance the two columns of the scene's last page, so the space left is one block under both.
    body.style.height = "auto"; body.style.flex = "none";
    body.style.columnFill = "balance";
    var mm = pxPerMm(sheet), top = body.getBoundingClientRect().bottom + 6 * mm, s = sheet.getBoundingClientRect();
    if (area.getBoundingClientRect().bottom - top < 35 * mm) { el.style.display = "none"; return; }
    // In mm, not screen pixels, so zooming the preview never moves it onto the text.
    el.style.cssText += ";position:absolute;left:0;right:0;bottom:0;margin:0;z-index:1;height:" + Math.min(parseFloat(getComputedStyle(el).getPropertyValue("--art-h")) || 80, (s.bottom - top) / mm) + "mm";
    sheet.appendChild(el);
    page.classList.add("has-closer-art");
  });
  window.__manualReady = true;
  window.__manualPages = flow.total;
  try { parent.postMessage({ type: "manual:paged", pages: flow.total, gen: window.__manualGen }, "*"); } catch (e) {}
  ${opts.autoprint ? "setTimeout(function(){ window.print(); }, 300);" : ""}
}};
</script>

<script src="${b}/manual-assets/vendor/paged.polyfill.min.js"></script>
<script>
/* Every page's text box gets a fixed height, from where it starts to the foot of the page, as soon as Paged.js puts it on
   the page. With a height, CSS columns fill (left column, right column, then the next page) in every browser. Without
   one Safari balanced the columns or kept everything in the left one, and pages broke too early. */
(function () {
  if (!window.Paged || !Paged.Handler) return;
  function size(b) {
    if (!b || b.dataset.sized || !b.parentElement) return;
    var area = b.closest(".pagedjs_page_content");
    if (!area) return;
    var ar = area.getBoundingClientRect(), s = ar.height / (area.offsetHeight || ar.height) || 1;
    // Start below the box in front (the chapter head) even if the browser reports the new box higher up: Safari put
    // it at the top of the page when a block in the head spanned Paged.js's own page columns, and the text then ran
    // off the foot of the page in the left column.
    var top = b.getBoundingClientRect().top, prev = b.previousElementSibling;
    if (prev) top = Math.max(top, prev.getBoundingClientRect().bottom);
    var h = (ar.bottom - top) / s - 2;
    if (h > 20) { b.style.height = h + "px"; b.dataset.sized = "1"; }
  }
  // A copy of a source block, laid out in the block's own place on the page (same width and styles) to be measured,
  // without Paged.js's references.
  function probeFor(node, src) {
    var probe = src.cloneNode(true);
    probe.removeAttribute("data-ref");
    probe.querySelectorAll("[data-ref]").forEach(function (el) { el.removeAttribute("data-ref"); });
    probe.style.visibility = "hidden";
    node.parentNode.insertBefore(probe, node);
    return probe;
  }
  // The words of a paragraph after its drop cap: the text node each ends in, and where.
  function words(p) {
    var cap = p.querySelector(".dropcap"), walker = document.createTreeWalker(p, NodeFilter.SHOW_TEXT), list = [], t;
    while ((t = walker.nextNode())) {
      if (cap && cap.contains(t)) continue;
      var re = /\\S+/g, m;
      while ((m = re.exec(t.nodeValue))) list.push({ node: t, start: m.index, end: m.index + m[0].length });
    }
    return list;
  }
  // Wrap the first n words in .lead-line spans (one per text node); unwrap puts the text back as it was.
  function wrap(list, n, ref) {
    var spans = [], last = list[n - 1], seen = [];
    list.slice(0, n).forEach(function (w) { if (seen.indexOf(w.node) < 0) seen.push(w.node); });
    seen.forEach(function (node, k) {
      var end = node === last.node ? last.end : node.nodeValue.length;
      var rest = end < node.nodeValue.length ? node.splitText(end) : null, s = document.createElement("span");
      s.className = "lead-line";
      if (ref) s.setAttribute("data-ref", ref + "-lead" + k);
      node.parentNode.insertBefore(s, node); s.appendChild(node); spans.push({ span: s, text: node, rest: rest });
    });
    return spans;
  }
  function unwrap(spans) {
    spans.forEach(function (x) { x.span.parentNode.insertBefore(x.text, x.span); x.span.remove(); if (x.rest) { x.text.nodeValue += x.rest.nodeValue; x.rest.remove(); } });
  }
  // The first line after a drop cap in capitals, a size down. Worked out here, while Paged.js lays the paragraph out,
  // the same way in every browser (Safari ignores text-transform in ::first-line, Chrome's ::first-line broke the line
  // elsewhere): as many words as fit on the first line in capitals go into .lead-line spans in the source, so the
  // page is laid out with them.
  function leadIn(node, src) {
    node.classList.add("lead-done");
    if (src.dataset.lead) return;
    src.dataset.lead = "1";
    src.classList.add("lead-done");
    var probe = probeFor(node, src), list = words(probe), n = 0;
    if (list.length) {
      var r = document.createRange(), first = list[0];
      r.setStart(first.node, first.start); r.setEnd(first.node, first.start + 1);
      var top = r.getClientRects()[0] ? r.getClientRects()[0].top : 0, half = (parseFloat(getComputedStyle(probe).lineHeight) || 16) / 2;
      var fits = function (k) {
        var spans = wrap(list, k), rr = spans[spans.length - 1].span.getClientRects(), ok = rr.length > 0 && rr[rr.length - 1].top <= top + half;
        unwrap(spans); return ok;
      };
      n = 1;
      while (n < list.length && fits(n + 1)) n++;
      if (!fits(n)) n = 0;
      // The next word in capitals no longer fits, but in lower case it may: then end the line after the capitals, set
      // full width with word spacing (a justified line, like the lines under it).
      var ws = 0;
      if (n && n < list.length) {
        var spans = wrap(list, n), last = spans[spans.length - 1], nx = list[n], at = nx.node, off = nx.start;
        if (at === last.text) { at = last.rest; off = nx.start - last.text.nodeValue.length; }
        r.setStart(at, off); r.setEnd(at, off + 1);
        var nr = r.getClientRects()[0];
        if (nr && nr.top <= top + half) {
          var br = document.createElement("br");
          last.span.parentNode.insertBefore(br, last.span.nextSibling);
          var gaps = 0;
          spans.forEach(function (x, k) { gaps += ((k ? x.text.nodeValue : x.text.nodeValue.replace(/^\\s+/, "")).replace(/\\s+$/, "").match(/\\s+/g) || []).length; });
          var right = function () { var rr = last.span.getClientRects(); return rr[rr.length - 1].right; };
          var pr = probe.getClientRects()[0], edge = pr.right - parseFloat(getComputedStyle(probe).paddingRight || "0");
          // Screen pixels per CSS pixel (the preview may be zoomed).
          var per = pr.width / (parseFloat(getComputedStyle(probe).width) || pr.width), r0 = right();
          if (gaps && per > 0) {
            ws = Math.max(0, Math.floor(100 * (edge - r0) / gaps / per) / 100 - 0.05);
            spans.forEach(function (x) { x.span.style.wordSpacing = ws + "px"; });
            var lr = last.span.getClientRects();
            if (lr[lr.length - 1].top > top + half) ws = 0;
          }
          n = -n;
        }
        unwrap(spans);
        if (br) br.remove();
      }
    }
    probe.remove();
    if (!n) return;
    var ref = src.getAttribute("data-ref") || "lead", made = wrap(words(src), Math.abs(n), ref);
    if (n < 0) {
      var end = made[made.length - 1].span, b = document.createElement("br");
      b.setAttribute("data-ref", ref + "-leadbr");
      end.parentNode.insertBefore(b, end.nextSibling);
      if (ws) made.forEach(function (x) { x.span.style.wordSpacing = ws + "px"; });
    }
    // Already laid out with its content (not only the paragraph itself): lay that out again from the source.
    if (node.firstChild) { node.textContent = ""; Array.prototype.forEach.call(src.childNodes, function (c) { node.appendChild(c.cloneNode(true)); }); }
  }
  // Table columns: each browser shares out an auto table's width in its own way, so rows wrapped differently and pages
  // broke in other places. Work the widths out here once (each column gets its widest line when everything fits,
  // otherwise its longest word plus a share of the rest) and fix them as percentages.
  // Width of a box, from its first piece: a box cut across two columns reports both columns in its bounding box.
  function width(el) { var r = el.getClientRects(); return (r.length ? r[0] : el.getBoundingClientRect()).width; }
  function fixTable(node, src) {
    if (src.dataset.cols) return;
    src.dataset.cols = "1";
    if (getComputedStyle(node).tableLayout === "fixed" || src.querySelector("[colspan]:not([colspan='1']), [rowspan]:not([rowspan='1'])")) return;
    var probe = probeFor(node, src), W = width(probe), min = [], max = [];
    Array.prototype.forEach.call(probe.rows, function (row) {
      Array.prototype.forEach.call(row.cells, function (cell, j) {
        var d = document.createElement("div");
        while (cell.firstChild) d.appendChild(cell.firstChild);
        cell.appendChild(d);
        var pad = width(cell) - width(d);
        d.style.width = "max-content"; var hi = width(d) + pad;
        d.style.width = "min-content"; var lo = width(d) + pad;
        max[j] = Math.max(max[j] || 0, hi); min[j] = Math.max(min[j] || 0, lo);
      });
    });
    probe.remove();
    var n = max.length, sum = function (a) { return a.reduce(function (x, y) { return x + y; }, 0); };
    if (!n || !(W > 0)) return;
    var sMax = sum(max), sMin = sum(min), w;
    if (sMax <= W) w = max.map(function (x) { return x + (W - sMax) * x / sMax; });
    else if (sMin <= W) w = min.map(function (x, j) { return x + (W - sMin) * (max[j] - x) / ((sMax - sMin) || 1); });
    else return;
    var pct = w.map(function (x) { return (Math.round(100000 * x / W) / 1000) + "%"; });
    [src, node].forEach(function (t) {
      t.style.tableLayout = "fixed";
      Array.prototype.forEach.call(t.rows || [], function (row) { Array.prototype.forEach.call(row.cells, function (cell, j) { cell.style.width = pct[j]; }); });
    });
  }
  // A table is set as one unbreakable piece (an inline table in its .tbl wrapper, see manual.css). One taller than a
  // column could not move on whole, so it stays an ordinary table and breaks between rows.
  function tallTable(node, src) {
    if (src.dataset.tall) { node.dataset.tall = src.dataset.tall; return; }
    var body = node.closest(".chapter > .ch-body"), h = body && parseFloat(body.style.height);
    if (!h || !node.parentElement || !node.parentElement.classList.contains("tbl")) return;
    var probe = probeFor(node, src), th = probe.offsetHeight;
    probe.remove();
    src.dataset.tall = node.dataset.tall = th > h - 4 ? "1" : "0";
  }
  class FixedColumns extends Paged.Handler {
    renderNode(node, src) {
      if (!node || node.nodeType !== 1) return;
      size(node.classList.contains("ch-body") ? node : node.closest(".chapter > .ch-body"));
      if (!src || src.nodeType !== 1 || !node.parentNode) return;
      if (node.tagName === "P" && node.classList.contains("has-dropcap") && node.querySelector && src.querySelector(".dropcap")) leadIn(node, src);
      else if (node.tagName === "TABLE") { fixTable(node, src); tallTable(node, src); }
    }
  }
  Paged.registerHandlers(FixedColumns);
})();
</script>
${opts.interactive ? `<script src="${b}/manual-assets/preview-bridge.js"></script>` : ""}
</head>
<body>
${body}
</body>
</html>`;
}
