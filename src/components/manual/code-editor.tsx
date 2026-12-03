"use client";

import * as React from "react";
import { EditorView, keymap, Decoration, ViewPlugin, type DecorationSet, type ViewUpdate } from "@codemirror/view";
import { Compartment, EditorState, EditorSelection, RangeSetBuilder } from "@codemirror/state";
import { markdown } from "@codemirror/lang-markdown";
import { HighlightStyle, syntaxHighlighting } from "@codemirror/language";
import { tags as t } from "@lezer/highlight";
import { basicSetup } from "codemirror";
import { autocompletion, type Completion, type CompletionContext } from "@codemirror/autocomplete";
import { BLOCKS, CREATURES, type Snippet } from "@/lib/manual/snippets";
import { visualPlugin, visualTheme } from "./visual";

const mode = new Compartment();
const modeExt = (visual: boolean) => (visual ? [visualPlugin, EditorView.editorAttributes.of({ class: "cm-visual" })] : [blockLines]);

export type CodeEditorHandle = {
  insert: (snippet: string) => void;
  wrap: (before: string, after: string) => void;
  goToLine: (line: number) => void;
  /** Replace lines start..end (1-based, inclusive) with text; the cursor stays inside the block. */
  replaceLines: (start: number, end: number, text: string) => void;
  focus: () => void;
};

/** Put a snippet in place of from..to; text between the two "¦" ends up selected. */
function applySnippet(v: EditorView, raw: string, from: number, to: number) {
  const a = raw.indexOf("¦");
  const b = raw.indexOf("¦", a + 1);
  const text = raw.replace(/¦/g, "");
  v.dispatch({
    changes: { from, to, insert: text },
    selection: a >= 0 && b > a ? EditorSelection.range(from + a, from + b - 1) : EditorSelection.cursor(from + text.length),
    scrollIntoView: true,
  });
}

/** If line n sits inside a ``` fence, the line number of the fence's closing ```; otherwise null. */
function fenceEnd(doc: EditorView["state"]["doc"], n: number): number | null {
  // The chapter's top settings (--- … ---) count as a block too.
  if (doc.lines > 1 && doc.line(1).text.trim() === "---") {
    for (let i = 2; i <= doc.lines; i++) if (doc.line(i).text.trim() === "---") {
      if (n <= i) return i;
      break;
    }
  }
  let open = false;
  for (let i = 1; i < n; i++) if (/^\s*```/.test(doc.line(i).text)) open = !open;
  if (!open) return null;
  for (let i = n; i <= doc.lines; i++) if (/^\s*```\s*$/.test(doc.line(i).text)) return i;
  return doc.lines;
}

/** Typing "/" at the start of a line opens the block menu, like Notion. */
const SLASH_ITEMS: (Snippet & { section: string })[] = [
  ...BLOCKS.map((b) => ({ ...b, section: ["wide", "column-break", "page-break", "table", "image", "evening"].includes(b.id) ? "Layout" : "Blocks" })),
  ...CREATURES.filter((c) => c.id === "blank").map((c) => ({ ...c, section: "Blocks" })),
];
function slashSource(ctx: CompletionContext) {
  const m = ctx.matchBefore(/\/[\w -]*$/);
  if (!m) return null;
  const line = ctx.state.doc.lineAt(m.from);
  if (m.from !== line.from) return null;
  if (fenceEnd(ctx.state.doc, line.number) !== null) return null; // not inside a stat block, NPC etc.
  return {
    from: m.from + 1,
    validFor: /^[\w -]*$/,
    options: [
      {
        label: "SRD library",
        detail: "monsters, spells, items",
        section: { name: "SRD", rank: -1 },
        boost: 99,
        apply: (view: EditorView, _c: Completion, from: number, to: number) => {
          view.dispatch({ changes: { from: from - 1, to, insert: "" } });
          view.dom.dispatchEvent(new CustomEvent("manual:srd", { bubbles: true }));
        },
      } as Completion,
      ...SLASH_ITEMS.map(
      (s, i): Completion => ({
        label: s.label,
        detail: s.hint.match(/^CR [\d/]+/)?.[0],
        section: s.section,
        boost: -i / 100,
        apply: (view, _c, from, to) => applySnippet(view, s.text.replace(/\n$/, ""), from - 1, to),
      }),
    ),
    ],
  };
}

/** Block lines (:::read-aloud, ```npc, [page break]) get a coloured stripe so the structure is easy to see. */
const blockLines = ViewPlugin.fromClass(
  class {
    decorations: DecorationSet;
    constructor(view: EditorView) {
      this.decorations = this.build(view);
    }
    update(u: ViewUpdate) {
      if (u.docChanged || u.viewportChanged) this.decorations = this.build(u.view);
    }
    build(view: EditorView) {
      const b = new RangeSetBuilder<Decoration>();
      for (const { from, to } of view.visibleRanges) {
        for (let pos = from; pos <= to; ) {
          const line = view.state.doc.lineAt(pos);
          const text = line.text;
          let cls = "";
          if (/^:::/.test(text)) cls = "cm-block-fence";
          else if (/^```(scene|npc|statblock|quickstats|scale|location|item|map)/.test(text) || /^```\s*$/.test(text)) cls = "cm-data-fence";
          else if (/^\[(page|column) break\]\s*$/i.test(text)) cls = "cm-break-line";
          else if (/^# /.test(text)) cls = "cm-chapter-line";
          if (cls) b.add(line.from, line.from, Decoration.line({ class: cls }));
          pos = line.to + 1;
        }
      }
      return b.finish();
    }
  },
  { decorations: (v) => v.decorations },
);

const highlight = HighlightStyle.define([
  { tag: t.heading1, fontWeight: "700", fontSize: "1.3em", color: "var(--foreground)" },
  { tag: t.heading2, fontWeight: "700", fontSize: "1.12em", color: "var(--foreground)" },
  { tag: t.heading3, fontWeight: "700", color: "var(--primary)" },
  { tag: t.strong, fontWeight: "700" },
  { tag: t.emphasis, fontStyle: "italic" },
  { tag: t.link, color: "var(--primary)" },
  { tag: t.url, color: "var(--muted-foreground)" },
  { tag: t.monospace, color: "var(--muted-foreground)" },
  { tag: t.processingInstruction, color: "var(--muted-foreground)" },
  { tag: t.list, color: "var(--foreground)" },
]);

/** Colours come from the design-system tokens, so the editor follows the Sagas theme. */
const tint = (pct: number) => `color-mix(in oklab, var(--primary) ${pct}%, transparent)`;
const theme = EditorView.theme({
  "&": { height: "100%", fontSize: "15px", backgroundColor: "var(--background)", color: "var(--foreground)" },
  ".cm-scroller": { fontFamily: "var(--font-inter), system-ui, sans-serif", lineHeight: "1.65" },
  ".cm-content": { padding: "28px 0 50vh", maxWidth: "74ch", margin: "0 auto", caretColor: "var(--primary)" },
  ".cm-line": { padding: "0 28px" },
  ".cm-gutters": { display: "none" },
  ".cm-activeLine": { backgroundColor: "color-mix(in oklab, var(--muted) 60%, transparent)" },
  ".cm-selectionBackground, &.cm-focused .cm-selectionBackground, ::selection": { backgroundColor: `${tint(18)} !important` },
  ".cm-block-fence": { color: "var(--primary)", fontWeight: "500", fontSize: "13.5px" },
  ".cm-data-fence": { color: "var(--muted-foreground)", fontWeight: "500", fontSize: "13.5px" },
  ".cm-break-line": { color: "var(--muted-foreground)", fontWeight: "500", fontSize: "13.5px" },
  ".cm-chapter-line": { borderBottom: "1px solid var(--border)", paddingBottom: "6px", marginBottom: "8px" },
  ".cm-placeholder": { color: "var(--muted-foreground)" },
  "&.cm-focused": { outline: "none" },
  ".cm-tooltip": { border: "1px solid var(--border)", backgroundColor: "var(--popover)", color: "var(--popover-foreground)", borderRadius: "4px", boxShadow: "0 12px 32px -12px rgb(0 0 0 / .35)" },
  ".cm-tooltip.cm-tooltip-autocomplete > ul": { fontFamily: "var(--font-inter), system-ui, sans-serif", maxHeight: "22rem", minWidth: "22rem", padding: "4px" },
  ".cm-tooltip.cm-tooltip-autocomplete > ul > li": { padding: "5px 8px", borderRadius: "4px", lineHeight: "1.3", display: "flex", alignItems: "center", gap: "12px" },
  ".cm-tooltip.cm-tooltip-autocomplete > ul > li[aria-selected]": { backgroundColor: "var(--muted)", color: "var(--foreground)" },
  ".cm-tooltip-autocomplete .cm-completionLabel": { fontSize: "13px", fontWeight: "500" },
  ".cm-tooltip-autocomplete .cm-completionDetail": { fontSize: "12px", fontStyle: "normal", color: "var(--muted-foreground)", marginLeft: "auto" },
  ".cm-tooltip-autocomplete .cm-completionMatchedText": { textDecoration: "none", color: "var(--primary)" },
  ".cm-tooltip-autocomplete .cm-completionIcon": { display: "none" },
  ".cm-tooltip-autocomplete completion-section": { display: "block", padding: "8px 8px 4px", fontSize: "12px", fontWeight: "500", color: "var(--muted-foreground)", border: "0" },
});

export const CodeEditor = React.forwardRef<
  CodeEditorHandle,
  { value: string; docKey: string; visual?: boolean; onChange: (v: string) => void; onCursorLine?: (line: number) => void; onSave?: () => void; onSrd?: () => void }
>(function CodeEditor({ value, docKey, visual = false, onChange, onCursorLine, onSave, onSrd }, ref) {
  const host = React.useRef<HTMLDivElement>(null);
  const view = React.useRef<EditorView | null>(null);
  const cb = React.useRef({ onChange, onCursorLine, onSave });
  cb.current = { onChange, onCursorLine, onSave };

  // One editor per open file; switching files swaps the whole state (own undo history per file).
  const states = React.useRef(new Map<string, EditorState>());

  const visualRef = React.useRef(visual);
  visualRef.current = visual;
  const makeState = React.useCallback(
    (doc: string) =>
      EditorState.create({
        doc,
        extensions: [
          basicSetup,
          markdown(),
          syntaxHighlighting(highlight),
          EditorView.lineWrapping,
          mode.of(modeExt(visualRef.current)),
          visualTheme,
          autocompletion({ override: [slashSource], icons: false }),
          theme,
          keymap.of([
            { key: "Mod-s", preventDefault: true, run: () => (cb.current.onSave?.(), true) },
            { key: "Mod-b", run: (v) => wrapSel(v, "**", "**") },
            { key: "Mod-i", run: (v) => wrapSel(v, "*", "*") },
          ]),
          EditorView.updateListener.of((u) => {
            if (u.docChanged) cb.current.onChange(u.state.doc.toString());
            if (u.selectionSet || u.docChanged) cb.current.onCursorLine?.(u.state.doc.lineAt(u.state.selection.main.head).number);
          }),
        ],
      }),
    [],
  );

  React.useEffect(() => {
    if (!host.current) return;
    const v = new EditorView({ state: makeState(value), parent: host.current });
    view.current = v;
    states.current.set(docKey, v.state);
    return () => v.destroy();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Switch file.
  const lastKey = React.useRef(docKey);
  React.useEffect(() => {
    const v = view.current;
    if (!v || lastKey.current === docKey) return;
    states.current.set(lastKey.current, v.state);
    const saved = states.current.get(docKey);
    v.setState(saved && saved.doc.toString() === value ? saved : makeState(value));
    lastKey.current = docKey;
    v.focus();
  }, [docKey, value, makeState]);

  // Code / Visual switch.
  React.useEffect(() => {
    const v = view.current;
    if (v) v.dispatch({ effects: mode.reconfigure(modeExt(visual)) });
    for (const [k, st] of states.current) states.current.set(k, st.update({ effects: mode.reconfigure(modeExt(visual)) }).state);
  }, [visual]);

  // Outside changes to the open file (e.g. "discard changes").
  React.useEffect(() => {
    const v = view.current;
    if (!v || lastKey.current !== docKey) return;
    const cur = v.state.doc.toString();
    if (cur === value) return;
    // Replace only the part that differs, so the cursor stays where it was.
    let a = 0;
    while (a < cur.length && a < value.length && cur[a] === value[a]) a++;
    let b = 0;
    while (b < cur.length - a && b < value.length - a && cur[cur.length - 1 - b] === value[value.length - 1 - b]) b++;
    v.dispatch({ changes: { from: a, to: cur.length - b, insert: value.slice(a, value.length - b) } });
  }, [value, docKey]);

  React.useImperativeHandle(ref, () => ({
    insert(snippet) {
      const v = view.current;
      if (!v) return;
      let { from, to } = v.state.selection.main;
      // Inside a ```npc / ```quickstats block: put the new block after it instead of breaking it.
      const end = fenceEnd(v.state.doc, v.state.doc.lineAt(from).number);
      if (end !== null) {
        from = to = v.state.doc.line(end).to;
        applySnippet(v, "\n\n" + snippet + "\n", from, to);
        v.focus();
        return;
      }
      const line = v.state.doc.lineAt(from);
      // Blocks go on their own line, with a blank line around them.
      const atLineStart = from === line.from;
      const before = atLineStart ? (line.number > 1 && v.state.doc.line(line.number - 1).text.trim() ? "\n" : "") : "\n\n";
      applySnippet(v, before + snippet + "\n", from, to);
      v.focus();
    },
    wrap(before, after) {
      if (view.current) wrapSel(view.current, before, after);
      view.current?.focus();
    },
    goToLine(n) {
      const v = view.current;
      if (!v) return;
      const line = v.state.doc.line(Math.min(Math.max(1, n), v.state.doc.lines));
      v.dispatch({ selection: EditorSelection.cursor(line.from), effects: EditorView.scrollIntoView(line.from, { y: "center" }) });
      v.focus();
    },
    replaceLines(start, end, text) {
      const v = view.current;
      if (!v) return;
      const doc = v.state.doc;
      const a = doc.line(Math.min(Math.max(1, start), doc.lines));
      const b = doc.line(Math.min(Math.max(start, end), doc.lines));
      const head = v.state.selection.main.head;
      const keep = Math.min(Math.max(head, a.from), a.from + text.length);
      v.dispatch({ changes: { from: a.from, to: b.to, insert: text }, selection: EditorSelection.cursor(Math.min(keep, a.from + text.length)) });
    },
    focus: () => view.current?.focus(),
  }));

  const srd = React.useRef(onSrd);
  srd.current = onSrd;
  React.useEffect(() => {
    const el = host.current;
    const fire = () => srd.current?.();
    el?.addEventListener("manual:srd", fire);
    return () => el?.removeEventListener("manual:srd", fire);
  }, []);

  return <div ref={host} className="h-full min-h-0 overflow-hidden" />;
});

function wrapSel(v: EditorView, before: string, after: string) {
  const { from, to } = v.state.selection.main;
  const sel = v.state.sliceDoc(from, to);
  v.dispatch({
    changes: { from, to, insert: before + sel + after },
    selection: EditorSelection.range(from + before.length, from + before.length + sel.length),
  });
  return true;
}
