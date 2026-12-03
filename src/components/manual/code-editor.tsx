"use client";

import * as React from "react";
import { EditorView, keymap, Decoration, ViewPlugin, type DecorationSet, type ViewUpdate } from "@codemirror/view";
import { EditorState, EditorSelection, RangeSetBuilder } from "@codemirror/state";
import { markdown } from "@codemirror/lang-markdown";
import { HighlightStyle, syntaxHighlighting } from "@codemirror/language";
import { tags as t } from "@lezer/highlight";
import { basicSetup } from "codemirror";

export type CodeEditorHandle = {
  insert: (snippet: string) => void;
  wrap: (before: string, after: string) => void;
  goToLine: (line: number) => void;
  focus: () => void;
};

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
          else if (/^```(scene|npc|statblock)/.test(text) || /^```\s*$/.test(text)) cls = "cm-data-fence";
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
  { tag: t.heading1, fontWeight: "700", fontSize: "1.35em", color: "#111" },
  { tag: t.heading2, fontWeight: "700", fontSize: "1.15em", color: "#111" },
  { tag: t.heading3, fontWeight: "700", color: "#c8102e" },
  { tag: t.strong, fontWeight: "700" },
  { tag: t.emphasis, fontStyle: "italic" },
  { tag: t.link, color: "#c8102e" },
  { tag: t.url, color: "#8a8a8a" },
  { tag: t.monospace, color: "#5c5c5c" },
  { tag: t.processingInstruction, color: "#b0aaa1" },
  { tag: t.list, color: "#c8102e" },
]);

const theme = EditorView.theme({
  "&": { height: "100%", fontSize: "15px", backgroundColor: "#fff" },
  ".cm-scroller": { fontFamily: "var(--font-inter), system-ui, sans-serif", lineHeight: "1.65" },
  ".cm-content": { padding: "28px 0 50vh", maxWidth: "74ch", margin: "0 auto", caretColor: "#c8102e" },
  ".cm-line": { padding: "0 28px" },
  ".cm-gutters": { display: "none" },
  ".cm-activeLine": { backgroundColor: "#faf8f4" },
  ".cm-selectionBackground, &.cm-focused .cm-selectionBackground, ::selection": { backgroundColor: "#f6d3d9 !important" },
  ".cm-block-fence": { color: "#c8102e", fontWeight: "600", backgroundColor: "#fbeef0", borderRadius: "2px" },
  ".cm-data-fence": { color: "#7a5b00", fontWeight: "600", backgroundColor: "#fbf4e0" },
  ".cm-break-line": { color: "#5c5c5c", backgroundColor: "#eeece8", fontWeight: "600", letterSpacing: ".04em" },
  ".cm-chapter-line": { borderBottom: "2px solid #c8102e", paddingBottom: "4px", marginBottom: "6px" },
  ".cm-placeholder": { color: "#aaa" },
  "&.cm-focused": { outline: "none" },
});

export const CodeEditor = React.forwardRef<
  CodeEditorHandle,
  { value: string; docKey: string; onChange: (v: string) => void; onCursorLine?: (line: number) => void; onSave?: () => void }
>(function CodeEditor({ value, docKey, onChange, onCursorLine, onSave }, ref) {
  const host = React.useRef<HTMLDivElement>(null);
  const view = React.useRef<EditorView | null>(null);
  const cb = React.useRef({ onChange, onCursorLine, onSave });
  cb.current = { onChange, onCursorLine, onSave };

  // One editor per open file; switching files swaps the whole state (own undo history per file).
  const states = React.useRef(new Map<string, EditorState>());

  const makeState = React.useCallback(
    (doc: string) =>
      EditorState.create({
        doc,
        extensions: [
          basicSetup,
          markdown(),
          syntaxHighlighting(highlight),
          EditorView.lineWrapping,
          blockLines,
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

  // Outside changes to the open file (e.g. "discard changes").
  React.useEffect(() => {
    const v = view.current;
    if (!v || lastKey.current !== docKey) return;
    if (v.state.doc.toString() !== value) v.dispatch({ changes: { from: 0, to: v.state.doc.length, insert: value } });
  }, [value, docKey]);

  React.useImperativeHandle(ref, () => ({
    insert(snippet) {
      const v = view.current;
      if (!v) return;
      const { from, to } = v.state.selection.main;
      const line = v.state.doc.lineAt(from);
      // Blocks go on their own line, with a blank line around them.
      const atLineStart = from === line.from;
      const before = atLineStart ? (line.number > 1 && v.state.doc.line(line.number - 1).text.trim() ? "\n" : "") : "\n\n";
      const raw = before + snippet + "\n";
      const a = raw.indexOf("¦");
      const b = raw.indexOf("¦", a + 1);
      const text = raw.replace(/¦/g, "");
      v.dispatch({
        changes: { from, to, insert: text },
        selection: a >= 0 && b > a ? EditorSelection.range(from + a, from + b - 1) : EditorSelection.cursor(from + text.length),
        scrollIntoView: true,
      });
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
    focus: () => view.current?.focus(),
  }));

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
