import { unknownFields } from "./schema";

/** House rules for Sagas copy, checked as you type. Each hit links to its line in the editor. */
export type LintHit = { line: number; message: string; match: string };

const RULES: { re: RegExp; message: (m: string) => string }[] = [
  { re: /\bGMs?\b/g, message: () => "Say DM, not GM." },
  { re: /\bgame ?masters?('s)?\b/gi, message: () => "Say DM, not Game Master." },
  { re: /\bhero(es)?\b/gi, message: () => "Say characters, never heroes." },
  { re: /\bD&D\b|\bD&amp;D\b|Dungeons\s*(&|and)\s*Dragons/gi, message: () => "Don't name D&D. Say 5E-compatible." },
  {
    re: /\b(beholders?|mind flayers?|illithids?|displacer beasts?|githyanki|githzerai|yuan-ti|umber hulks?|kuo-toa|slaadi?|carrion crawlers?|Forgotten Realms|Faer[uû]n|Waterdeep|Baldur's Gate|Greyhawk|Eberron)\b/gi,
    message: (m) => `"${m}" is Wizards of the Coast's own material, not in the SRD 5.1. Use something else.`,
  },
];

export function lint(source: string): LintHit[] {
  const hits: LintHit[] = [];
  const lines = source.split("\n");
  lines.forEach((text, i) => {
    for (const r of RULES) {
      r.re.lastIndex = 0;
      for (const m of text.matchAll(r.re)) hits.push({ line: i + 1, message: r.message(m[0]), match: m[0] });
    }
  });
  // Boxes (:::name … :::) that are never closed swallow the rest of the chapter, and Safari can drop them from the pages.
  const open: number[] = [];
  let fence = false;
  lines.forEach((text, i) => {
    if (/^\s*```/.test(text)) fence = !fence;
    if (fence) return;
    if (/^:::\s*[a-z]/i.test(text)) open.push(i);
    else if (/^:::\s*$/.test(text)) open.pop();
  });
  for (const i of open) hits.push({ line: i + 1, message: "This box is never closed. Add a line with just ::: where it ends.", match: lines[i].trim() });
  for (const u of unknownFields(lines)) hits.push({ line: u.line + 1, message: `"${u.key}" isn't a ${u.kind} field, so it won't print. Check the spelling.`, match: u.key });
  return hits.sort((a, b) => a.line - b.line);
}
