/**
 * Visual mode for the chapter editor (like Overleaf's "Visual"): the text stays plain Markdown, but
 * blocks become cards (block-cards.tsx), heading and bold/italic marks are hidden, and [[links]] show
 * only their text, also on the line being edited (Magnus: Visual never shows markup). Code mode shows it all.
 */
import { Decoration, EditorView, ViewPlugin, WidgetType, type DecorationSet, type ViewUpdate } from "@codemirror/view";
import { RangeSetBuilder } from "@codemirror/state";
import { syntaxTree } from "@codemirror/language";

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
  // Line decorations and inline replacements, collected per position and sorted at the end.
  const deco: { from: number; to: number; d: Decoration }[] = [];
  const stack: Frame[] = [];

  for (let n = 1; n <= doc.lines; n++) {
    const line = doc.line(n);
    const text = line.text;
    const raw = false;
    const top = stack[stack.length - 1];
    const inData = top?.fence === "tick" || top?.fence === "meta";
    let m: RegExpMatchArray | null;

    const lineClass = (cls: string) => deco.push({ from: line.from, to: line.from, d: Decoration.line({ class: cls }) });
    const replaceWith = (w: WidgetType | null) => {
      if (raw || line.length === 0) return;
      deco.push({ from: line.from, to: line.to, d: w ? Decoration.replace({ widget: w }) : hide });
    };
    const kindClass = (k: string) => (k === "read-aloud" || k === "handout" ? "read" : ["scene", "npc", "statblock", "quickstats", "scale", "location", "item", "spell", "map", "meta"].includes(k) ? "data" : "box");

    // Front matter, data blocks, tables and box fences are cards (block-cards.tsx); here we only track
    // where we are, so the lines inside a box get the box's background.
    if (n === 1 && /^---\s*$/.test(text)) {
      stack.push({ kind: "meta", fence: "meta" });
      continue;
    }
    if (top?.fence === "meta" && /^---\s*$/.test(text)) {
      stack.pop();
      continue;
    }
    if (!inData && (m = text.match(/^```\s*([\w-]*)\s*$/))) {
      stack.push({ kind: m[1] || "code", fence: "tick" });
      continue;
    }
    if (top?.fence === "tick" && /^```\s*$/.test(text)) {
      stack.pop();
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
      continue;
    }
    if (!inData && top?.fence === "colon" && /^:::\s*$/.test(text)) {
      stack.pop();
      continue;
    }
    if (!inData && (m = text.match(/^\[(page break|column break|one column|evening|scene table)\]\s*$/i))) {
      const names: Record<string, string> = { "page break": "Page break", "column break": "Column break", "one column": "One column from here", evening: "Scene table", "scene table": "Scene table" };
      replaceWith(new Break(names[m[1].toLowerCase()]));
      continue;
    }

    if (inData) continue;
    if (top && top.kind !== "wide") lineClass(`cm-v-in cm-v-${kindClass(top.kind)}`);
    if (inData || raw) continue;

    // [[id|Text]] links: show only the text.
    for (const lm of text.matchAll(/\[\[([^\]|]+)\|([^\]]+)\]\]/g)) {
      const a = line.from + lm.index!;
      deco.push({ from: a, to: a + 3 + lm[1].length, d: hide });
      deco.push({ from: a + 3 + lm[1].length, to: a + lm[0].length - 2, d: Decoration.mark({ class: "cm-v-link" }) });
      deco.push({ from: a + lm[0].length - 2, to: a + lm[0].length, d: hide });
    }
  }

  // Heading and emphasis marks from the Markdown parser are always hidden in Visual.
  syntaxTree(state).iterate({
    enter(node) {
      if (node.name !== "HeaderMark" && node.name !== "EmphasisMark" && node.name !== "ListMark") return;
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
  "&.cm-visual .cm-activeLine": { backgroundColor: "transparent" },
  // The code editor marks other copies of the selected word; in Visual that only looks like a bug.
  "&.cm-visual .cm-selectionMatch": { backgroundColor: "transparent" },
  "&.cm-visual .cm-content": { fontFamily: "var(--font-inter), system-ui, sans-serif", flexShrink: "1", minWidth: "0" },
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
