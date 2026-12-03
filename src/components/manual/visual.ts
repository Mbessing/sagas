/**
 * Visual mode for the chapter editor (like Overleaf's "Visual"): the text stays plain Markdown, but
 * block markers become labelled cards, heading and bold/italic marks are hidden, and [[links]] show
 * only their text. The line the cursor is on always shows its raw text, so nothing is hard to edit.
 */
import { Decoration, EditorView, ViewPlugin, WidgetType, type DecorationSet, type ViewUpdate } from "@codemirror/view";
import { RangeSetBuilder } from "@codemirror/state";
import { syntaxTree } from "@codemirror/language";
import { BLOCKS } from "@/lib/manual/snippets";

const LABELS: Record<string, string> = {
  ...Object.fromEntries(BLOCKS.map((b) => [b.id, b.label])),
  scene: "Scene facts",
  statblock: "Stat block",
  spell: "Spell",
  map: "Battle map",
  wide: "Full width",
  meta: "Page settings",
};
const label = (id: string) => LABELS[id] ?? id.charAt(0).toUpperCase() + id.slice(1).replace(/-/g, " ");

class Label extends WidgetType {
  constructor(readonly text: string, readonly title: string, readonly kind: string) {
    super();
  }
  eq(o: Label) {
    return o.text === this.text && o.title === this.title && o.kind === this.kind;
  }
  toDOM() {
    const el = document.createElement("span");
    el.className = `cm-v-label cm-v-label-${this.kind}`;
    el.textContent = this.text;
    if (this.title) {
      const t = document.createElement("span");
      t.className = "cm-v-label-title";
      t.textContent = this.title;
      el.appendChild(t);
    }
    return el;
  }
  ignoreEvent() {
    return false;
  }
}

class Break extends WidgetType {
  constructor(readonly text: string) {
    super();
  }
  eq(o: Break) {
    return o.text === this.text;
  }
  toDOM() {
    const el = document.createElement("span");
    el.className = "cm-v-break";
    el.textContent = this.text;
    return el;
  }
}

class Bullet extends WidgetType {
  eq() {
    return true;
  }
  toDOM() {
    const el = document.createElement("span");
    el.className = "cm-v-bullet";
    el.textContent = "•";
    return el;
  }
}

const hide = Decoration.replace({});
type Frame = { kind: string; fence: "colon" | "tick" | "meta" };

function build(view: EditorView): DecorationSet {
  const { state } = view;
  const doc = state.doc;
  const cursorLines = new Set(state.selection.ranges.flatMap((r) => [doc.lineAt(r.from).number, doc.lineAt(r.to).number]));
  // Line decorations and inline replacements, collected per position and sorted at the end.
  const deco: { from: number; to: number; d: Decoration }[] = [];
  const stack: Frame[] = [];

  for (let n = 1; n <= doc.lines; n++) {
    const line = doc.line(n);
    const text = line.text;
    const raw = cursorLines.has(n);
    const top = stack[stack.length - 1];
    const inData = top?.fence === "tick" || top?.fence === "meta";
    let m: RegExpMatchArray | null;

    const lineClass = (cls: string) => deco.push({ from: line.from, to: line.from, d: Decoration.line({ class: cls }) });
    const replaceWith = (w: WidgetType | null) => {
      if (raw || line.length === 0) return;
      deco.push({ from: line.from, to: line.to, d: w ? Decoration.replace({ widget: w }) : hide });
    };
    const kindClass = (k: string) => (k === "read-aloud" || k === "handout" ? "read" : ["scene", "npc", "statblock", "quickstats", "scale", "location", "item", "spell", "map", "meta"].includes(k) ? "data" : "box");

    // Front matter at the top of a chapter.
    if (n === 1 && /^---\s*$/.test(text)) {
      stack.push({ kind: "meta", fence: "meta" });
      lineClass("cm-v-open cm-v-data");
      replaceWith(new Label(label("meta"), "", "data"));
      continue;
    }
    if (top?.fence === "meta" && /^---\s*$/.test(text)) {
      stack.pop();
      lineClass("cm-v-close cm-v-data");
      replaceWith(null);
      continue;
    }
    if (!inData && (m = text.match(/^```\s*([\w-]+)\s*$/))) {
      stack.push({ kind: m[1], fence: "tick" });
      lineClass(`cm-v-open cm-v-${kindClass(m[1])}`);
      replaceWith(new Label(label(m[1]), "", kindClass(m[1])));
      continue;
    }
    if (top?.fence === "tick" && /^```\s*$/.test(text)) {
      stack.pop();
      lineClass(`cm-v-close cm-v-${kindClass(top.kind)}`);
      replaceWith(null);
      continue;
    }
    if (!inData && /^:::\s*wide\s*$/.test(text)) {
      stack.push({ kind: "wide", fence: "colon" });
      if (!raw) lineClass("cm-v-collapsed");
      replaceWith(null);
      continue;
    }
    if (!inData && top?.kind === "wide" && /^:::\s*$/.test(text)) {
      stack.pop();
      if (!raw) lineClass("cm-v-collapsed");
      replaceWith(null);
      continue;
    }
    if (!inData && (m = text.match(/^:::\s*([\w-]+)\s*(.*)$/))) {
      stack.push({ kind: m[1], fence: "colon" });
      lineClass(`cm-v-open cm-v-${kindClass(m[1])}`);
      replaceWith(new Label(label(m[1]), m[2].trim(), kindClass(m[1])));
      continue;
    }
    if (!inData && top?.fence === "colon" && /^:::\s*$/.test(text)) {
      stack.pop();
      lineClass(`cm-v-close cm-v-${kindClass(top.kind)}`);
      replaceWith(null);
      continue;
    }
    if (!inData && (m = text.match(/^\[(page break|column break|one column|evening)\]\s*$/i))) {
      const names: Record<string, string> = { "page break": "Page break", "column break": "Column break", "one column": "One column from here", evening: "Scene list" };
      replaceWith(new Break(names[m[1].toLowerCase()]));
      continue;
    }

    // Block ids are added on save and only matter to exports: tuck them away.
    if (inData && !raw && /^id:\s/.test(text)) {
      lineClass(`cm-v-collapsed`);
      replaceWith(null);
      continue;
    }
    if (top && top.kind !== "wide") {
      const k = kindClass(top.kind);
      lineClass(`cm-v-in cm-v-${k}`);
      if (k === "data" && (m = text.match(/^(\s*)([\w-]+):/))) {
        deco.push({ from: line.from + m[1].length, to: line.from + m[0].length, d: Decoration.mark({ class: "cm-v-key" }) });
      }
    }
    if (inData || raw) continue;

    // [[id|Text]] links: show only the text.
    for (const lm of text.matchAll(/\[\[([^\]|]+)\|([^\]]+)\]\]/g)) {
      const a = line.from + lm.index!;
      deco.push({ from: a, to: a + 3 + lm[1].length, d: hide });
      deco.push({ from: a + 3 + lm[1].length, to: a + lm[0].length - 2, d: Decoration.mark({ class: "cm-v-link" }) });
      deco.push({ from: a + lm[0].length - 2, to: a + lm[0].length, d: hide });
    }
  }

  // Heading and emphasis marks from the Markdown parser, outside the cursor line and data blocks.
  syntaxTree(state).iterate({
    enter(node) {
      if (node.name !== "HeaderMark" && node.name !== "EmphasisMark" && node.name !== "ListMark") return;
      const ln = doc.lineAt(node.from);
      if (cursorLines.has(ln.number)) return;
      if (node.name === "ListMark") {
        if (/^[-*+]$/.test(doc.sliceString(node.from, node.to))) deco.push({ from: node.from, to: node.to, d: Decoration.replace({ widget: new Bullet() }) });
        return;
      }
      let to = node.to;
      if (node.name === "HeaderMark" && doc.sliceString(to, to + 1) === " ") to++;
      deco.push({ from: node.from, to, d: hide });
    },
  });

  deco.sort((a, b) => a.from - b.from || (a.d.startSide ?? 0) - (b.d.startSide ?? 0) || a.to - b.to);
  const b = new RangeSetBuilder<Decoration>();
  let last = -1;
  for (const x of deco) {
    // Skip replacements that would overlap one already placed.
    if (x.to > x.from && x.from < last) continue;
    b.add(x.from, x.to, x.d);
    if (x.to > x.from) last = x.to;
  }
  return b.finish();
}

export const visualPlugin = ViewPlugin.fromClass(
  class {
    decorations: DecorationSet;
    constructor(view: EditorView) {
      this.decorations = build(view);
    }
    update(u: ViewUpdate) {
      if (u.docChanged || u.selectionSet || u.viewportChanged) this.decorations = build(u.view);
    }
  },
  { decorations: (v) => v.decorations },
);

const red = "var(--primary)";
export const visualTheme = EditorView.theme({
  "&.cm-visual .cm-content": { fontFamily: "var(--font-inter), system-ui, sans-serif" },
  "&.cm-visual .cm-v-in, &.cm-visual .cm-v-open, &.cm-visual .cm-v-close": { backgroundColor: "color-mix(in oklab, var(--muted) 70%, transparent)", margin: "0 20px", padding: "0 18px" },
  "&.cm-visual .cm-v-open": { paddingTop: "10px", borderTopLeftRadius: "4px", borderTopRightRadius: "4px" },
  "&.cm-visual .cm-v-close": { lineHeight: "10px", fontSize: "1px", color: "transparent", borderBottomLeftRadius: "4px", borderBottomRightRadius: "4px", marginBottom: "4px" },
  "&.cm-visual .cm-v-read": { backgroundColor: "color-mix(in oklab, var(--primary) 6%, var(--background))", borderLeft: `3px solid ${red}` },
  "&.cm-visual .cm-v-in.cm-v-read": { fontStyle: "italic" },
  "&.cm-visual .cm-v-in.cm-v-data": { fontSize: "13.5px" },
  ".cm-v-label": { fontSize: "11.5px", fontWeight: "600", letterSpacing: ".04em", textTransform: "uppercase", color: "var(--muted-foreground)" },
  ".cm-v-label-read": { color: red },
  ".cm-v-label-title": { marginLeft: "8px", textTransform: "none", letterSpacing: "0", fontSize: "14px", color: "var(--foreground)" },
  "&.cm-visual .cm-v-collapsed": { fontSize: "1px", lineHeight: "0", padding: "0", height: "0", overflow: "hidden" },
  ".cm-v-bullet": { color: red, fontWeight: "700" },
  ".cm-v-key": { color: "var(--muted-foreground)", fontWeight: "500" },
  ".cm-v-link": { color: red },
  ".cm-v-break": { display: "inline-block", width: "100%", textAlign: "center", fontSize: "11.5px", fontWeight: "500", color: "var(--muted-foreground)", borderTop: "1px dashed var(--border)", paddingTop: "2px" },
});
