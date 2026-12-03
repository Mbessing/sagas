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
  return hits;
}
