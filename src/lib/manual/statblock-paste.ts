/**
 * Reads a stat block pasted as plain text (copied from a PDF, a web page or typed) into the stat block fields.
 * Understands the 2014 layout ("Armor Class", "STR DEX CON" table, "Challenge 1/4 (50 XP)") and the 2024 one
 * ("AC 15 Initiative +2", "Str 8 −1 −1", "CR 1/4 (XP 50; PB +2)"). Whatever it can't place is left out.
 */
type Named = { name: string; text: string };
export type PastedStatBlock = Record<string, unknown>;

const SIZES = /\b(Tiny|Small|Medium|Large|Huge|Gargantuan)\b/i;
const ABILS = ["str", "dex", "con", "int", "wis", "cha"] as const;
const SECTIONS: [RegExp, string][] = [
  [/^traits$/i, "traits"],
  [/^actions$/i, "actions"],
  [/^bonus actions$/i, "bonus"],
  [/^reactions$/i, "reactions"],
  [/^legendary actions$/i, "legendary"],
];
const FIELDS: [RegExp, string][] = [
  [/^(?:armor class|ac)\b[:\s]*/i, "ac"],
  [/^(?:hit points|hp)\b[:\s]*/i, "hp"],
  [/^speed\b[:\s]*/i, "speed"],
  [/^(?:saving throws|saves)\b[:\s]*/i, "saves"],
  [/^skills\b[:\s]*/i, "skills"],
  [/^damage vulnerabilities\b[:\s]*/i, "vulnerabilities"],
  [/^(?:damage )?resistances\b[:\s]*/i, "resistances"],
  [/^(?:damage )?immunities\b[:\s]*/i, "immunities"],
  [/^condition immunities\b[:\s]*/i, "conditions"],
  [/^senses\b[:\s]*/i, "senses"],
  [/^languages\b[:\s]*/i, "languages"],
  [/^(?:challenge|cr)\b[:\s]*/i, "cr"],
];
const LABEL_ONLY = /^(armor class|ac|hit points|hp|speed|saving throws|skills|senses|languages|challenge|cr|damage (?:vulnerabilities|resistances|immunities)|condition immunities|resistances|immunities)$/i;

/** Rules phrases set in italics, as printed. */
function italics(t: string) {
  return t
    .replace(/^((?:Melee|Ranged)(?: or Ranged)?(?: Weapon| Spell)? Attack(?: Roll)?:)/, "*$1*")
    .replace(/\b((?:Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma) Saving Throw:)/g, "*$1*")
    .replace(/(^|\.\s+|\)\s+)(Hit:|Miss:|Failure:|Success:|Failure or Success:|Trigger:|Response:)/g, "$1*$2*");
}

export function parseStatBlock(raw: string): PastedStatBlock {
  // One line per thing; a label alone on its line (as some sites copy) joins the value below it.
  const src = raw.replace(/\r/g, "").replace(/[­]/g, "").replace(/[ \t ]+/g, " ").split("\n").map((l) => l.trim()).filter(Boolean);
  const lines: string[] = [];
  for (let i = 0; i < src.length; i++) {
    if (LABEL_ONLY.test(src[i]) && src[i + 1] && !LABEL_ONLY.test(src[i + 1])) lines.push(`${src[i]} ${src[++i]}`);
    else lines.push(src[i]);
  }
  const out: PastedStatBlock = {};
  if (!lines.length) return out;
  out.name = lines[0].replace(/\s+/g, " ");
  let i = 1;
  if (lines[1] && SIZES.test(lines[1]) && !/^(armor|ac)\b/i.test(lines[1])) {
    const m = lines[1].match(/^(?:(Tiny|Small|Medium|Large|Huge|Gargantuan)(?: or (?:Tiny|Small|Medium|Large|Huge|Gargantuan))?)\s+([^,]+)(?:,\s*(.+))?$/i);
    if (m) {
      out.size = m[1][0].toUpperCase() + m[1].slice(1).toLowerCase();
      out.type = m[2].trim();
      if (m[3]) out.alignment = m[3].trim();
    }
    i = 2;
  }

  // Ability scores, from the whole text: "STR DEX ..." with "8 (−1) 14 (+2) ..." below, or "Str 8 −1 −1".
  const all = lines.join("\n");
  const per = ABILS.map((a) => all.match(new RegExp(`\\b${a}\\s*(\\d{1,2})\\b`, "i"))?.[1]);
  if (per.every(Boolean)) ABILS.forEach((a, k) => (out[a] = Number(per[k])));
  else {
    const scores = [...all.matchAll(/\b(\d{1,2})\s*\(\s*[+\-−–]\s*\d+\s*\)/g)].map((m) => Number(m[1]));
    if (scores.length >= 6) ABILS.forEach((a, k) => (out[a] = scores[k]));
  }

  let section = "traits";
  let cur: Named | null = null;
  const lists: Record<string, Named[]> = {};
  const isAbilityLine = (l: string) => /^(str|dex|con|int|wis|cha)\b/i.test(l) || /^(mod|save)\b/i.test(l) || /^\d{1,2}\s*\(\s*[+\-−–]/.test(l) || /^(?:str\s+dex|STR DEX)/i.test(l);
  for (; i < lines.length; i++) {
    const l = lines[i];
    const sec = SECTIONS.find(([re]) => re.test(l));
    if (sec) {
      section = sec[1];
      cur = null;
      continue;
    }
    if (!cur && Object.keys(lists).length === 0) {
      const f = FIELDS.find(([re]) => re.test(l));
      if (f) {
        let v = l.replace(f[0], "").trim();
        if (f[1] === "ac") v = v.replace(/\s*Initiative\b.*$/i, "").trim();
        if (f[1] === "cr") {
          const m = v.match(/^([\d/]+)(?:.*?(?:XP\s*([\d,]+)|([\d,]+)\s*XP))?/i);
          if (m) v = m[2] || m[3] ? `${m[1]} (${m[2] || m[3]} XP)` : m[1];
        }
        if (v) out[f[1]] = v;
        continue;
      }
      if (isAbilityLine(l)) continue;
    }
    // "Name. Text" starts an entry; any other line goes on the one before (PDF copies break lines mid-sentence).
    const m = l.match(/^([A-Z][^.:]{0,70}?(?:\([^)]{0,40}\))?)\.\s+(.+)$/);
    if (m && m[1].split(" ").length <= 8) {
      cur = { name: m[1].trim(), text: m[2].trim() };
      (lists[section] ??= []).push(cur);
    } else if (cur) {
      cur.text += (/[.:]$/.test(cur.text) && /^[A-Z•\-]/.test(l) ? "\n" : " ") + l;
    }
    // A line with no entry yet (a legendary actions intro) is left out: the stat block prints its own.
  }
  for (const [k, list] of Object.entries(lists)) out[k] = list.map((e) => ({ name: e.name, text: italics(e.text) }));
  return out;
}
