/**
 * Rules terms in the text (conditions, senses, spells) linked to their definition, on screen only: the
 * Library's cards, the editor preview and Play mode. Print and PDF keep the text plain.
 *
 * A term is linked once per block (its first mention), so a stat block that says "frightened" three times
 * gets one link. Spells are only linked where the text sets them in italics, as the books do, so the word
 * "light" in a sentence never turns into the Light spell.
 */
export type Term = {
  name: string;
  /** The Library category it lives in, and its id there, to open it. */
  cat: "conditions" | "rules" | "spells";
  id: string;
  /** "Condition", "Sense", "Level 3 evocation". */
  meta: string;
  /** A short plain-text definition. */
  text: string;
  /** Only match in italics or before "spell" (spells). */
  italic?: boolean;
};

type Row = { id: string; name: string; meta: string; data: Record<string, unknown> };

const plain = (t: string, max = 360) => {
  const s = t
    .replace(/\|[^\n]*\|/g, " ")
    .replace(/[*_#>`]/g, "")
    .replace(/\s*\n+\s*(?=-\s)/g, "\n")
    .replace(/^-\s+/gm, "• ")
    .replace(/\s*\n+\s*(?!• )/g, " ")
    .trim();
  return s.length > max ? s.slice(0, max).replace(/\s+\S*$/, "") + "…" : s;
};

const cache = new Map<string, Promise<Term[]>>();
/** The terms for a rules version: SRD conditions, senses and spells. */
export function loadTerms(version: "2014" | "2024"): Promise<Term[]> {
  if (!cache.has(version)) {
    const get = (f: string) => fetch(`/srd/${version}/${f}.json`).then((r) => (r.ok ? (r.json() as Promise<Row[]>) : [])).catch(() => [] as Row[]);
    cache.set(
      version,
      Promise.all([get("conditions"), get("rules"), get("spells")]).then(([conds, rules, spells]) => [
        ...conds.map((c) => ({ name: c.name, cat: "conditions" as const, id: c.id, meta: "Condition", text: plain(String(c.data.text ?? "")) })),
        ...rules.filter((r) => r.data.group === "Sense").map((r) => ({ name: r.name, cat: "rules" as const, id: r.id, meta: "Sense", text: plain(String(r.data.text ?? "")) })),
        ...spells.map((s) => ({ name: s.name, cat: "spells" as const, id: s.id, meta: s.meta, text: plain(String(s.data.text ?? ""), 280), italic: true })),
      ]),
    );
  }
  return cache.get(version)!;
}

// Never inside read-aloud text: that is story for the players ("frightened eyes"), not rules.
const SKIP = ".read-aloud,.play-read,h1,h2,h3,h4,h5,a,code,pre,.term,.sb-head,.box-label,.item-meta,.sb-source,figcaption,.toc,script,style";
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Wraps the first mention of each term in every block under `root` in <span class="term">. `blocks` picks
 * what counts as one block (default: each child of root). Returns the spans made.
 */
export function linkTerms(root: Element, terms: Term[], blocks?: Element[]): HTMLElement[] {
  if (!terms.length) return [];
  const doc = root.ownerDocument;
  // First one wins: a condition or sense over a spell of the same name (the Darkvision spell).
  const byName = new Map<string, Term>();
  for (const t of terms) if (!byName.has(t.name.toLowerCase())) byName.set(t.name.toLowerCase(), t);
  // Longest names first, so "Hold Monster" wins over "Hold".
  const names = [...byName.keys()].sort((a, b) => b.length - a.length);
  const re = new RegExp(`\\b(${names.map(esc).join("|")})\\b`, "gi");
  const made: HTMLElement[] = [];
  for (const block of blocks ?? Array.from(root.children)) {
    // Terms already linked in this block (a second pass after the terms load) count as seen.
    const seen = new Set<string>(Array.from(block.querySelectorAll<HTMLElement>(".term"), (e) => e.dataset.term ?? ""));
    const walker = doc.createTreeWalker(block, NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => (n.parentElement?.closest(SKIP) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
    });
    const nodes: Text[] = [];
    while (walker.nextNode()) nodes.push(walker.currentNode as Text);
    for (const node of nodes) {
      // The page script hyphenates with soft hyphens ("blind\u00ADsight"): match without them, wrap the original.
      const raw = node.nodeValue ?? "";
      const at: number[] = [];
      let text = "";
      for (let i = 0; i < raw.length; i++) {
        if (raw[i] === "\u00AD") continue;
        at.push(i);
        text += raw[i];
      }
      at.push(raw.length);
      re.lastIndex = 0;
      let m: RegExpExecArray | null;
      const hits: [number, number, Term][] = [];
      while ((m = re.exec(text))) {
        const t = byName.get(m[1].toLowerCase());
        if (!t || seen.has(t.name)) continue;
        // Spells: in italics, but not a bold-italic trait name ("Legendary Resistance.").
        // or followed by the word "spell" ("cast the fireball spell"), as the SRD 5.1 writes them.
        if (t.italic) {
          const it = !!node.parentElement?.closest("em,i") && !node.parentElement?.closest("b,strong");
          if (!it && !/^\s+spell\b/i.test(text.slice(m.index + m[1].length))) continue;
        }
        seen.add(t.name);
        const from = at[m.index], to = at[m.index + m[1].length - 1] + 1;
        hits.push([from, to - from, t]);
      }
      // Wrap from the end so earlier offsets stay right.
      for (const [at, len, t] of hits.reverse()) {
        const word = node.splitText(at);
        word.splitText(len);
        const span = doc.createElement("span");
        span.className = "term";
        span.tabIndex = 0;
        span.dataset.term = t.name;
        word.replaceWith(span);
        span.appendChild(word);
        made.push(span);
      }
    }
  }
  return made;
}

/** Underline for linked terms; gone in print, so the printed page stays calm. */
export const TERM_CSS = `.term { text-decoration: underline dotted color-mix(in srgb, currentColor 55%, transparent); text-decoration-thickness: 1px; text-underline-offset: 2px; cursor: help; border-radius: 1px; }
.term:hover, .term:focus-visible, .term[data-open] { background: color-mix(in srgb, var(--red, #8b1a1a) 12%, transparent); outline: none; }
.no-terms .term { text-decoration: none !important; background: none !important; }
@media print { .term { text-decoration: none !important; background: none !important; cursor: auto; } }`;
