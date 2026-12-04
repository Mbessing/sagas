"use client";

import * as React from "react";
import { EditorView, keymap, Decoration, ViewPlugin, type DecorationSet, type ViewUpdate } from "@codemirror/view";
import { Compartment, EditorState, EditorSelection, RangeSetBuilder, Prec } from "@codemirror/state";
import { markdown } from "@codemirror/lang-markdown";
import { HighlightStyle, foldService, syntaxHighlighting } from "@codemirror/language";
import { yamlFrontmatter, yamlLanguage } from "@codemirror/lang-yaml";
import { tags as t } from "@lezer/highlight";
import { basicSetup } from "codemirror";
import { redo, undo } from "@codemirror/commands";
import { openSearchPanel } from "@codemirror/search";
import { findBar } from "./find-bar";
import { autocompletion, type Completion, type CompletionContext } from "@codemirror/autocomplete";
import { BLOCKS, CREATURES, type Snippet } from "@/lib/manual/snippets";
import { linter, type Diagnostic } from "@codemirror/lint";
import { CONTAINERS, FENCES, FRONT_FIELDS, MARKERS, unknownFields } from "@/lib/manual/schema";
import { visualPlugin, visualTheme } from "./visual";
import { cardExtension, cardField } from "./block-cards";

const mode = new Compartment();
const modeExt = (visual: boolean) => (visual ? [visualPlugin, cardExtension(), EditorView.editorAttributes.of({ class: "cm-visual" })] : [blockLines, syntaxHighlighting(codeHighlight), EditorView.editorAttributes.of({ class: "cm-code" })]);

/** Data blocks (```npc, ```statblock …) are YAML: give them YAML highlighting inside the Markdown. */
const DATA_KINDS = /^(scene|npc|statblock|quickstats|scale|location|item|spell|map|ya?ml)$/;
const language = yamlFrontmatter({ content: markdown({ codeLanguages: (info) => (DATA_KINDS.test(info.trim()) ? yamlLanguage : null) }) });

/** Fold arrows for every block: ```data``` fences, :::containers and front matter. */
const blockFolding = foldService.of((state, from) => {
  const line = state.doc.lineAt(from);
  const open = line.text.match(/^(```|:::)\s*[\w-]+/) ?? (line.number === 1 && /^---\s*$/.test(line.text) ? ["---", "---"] : null);
  if (!open) return null;
  const fence = open[1];
  let depth = 0;
  for (let n = line.number + 1; n <= state.doc.lines; n++) {
    const text = state.doc.line(n).text;
    if (fence === ":::" && /^:::\s*[\w-]+/.test(text)) depth++;
    else if (fence === ":::" ? /^:::\s*$/.test(text) : fence === "---" ? /^---\s*$/.test(text) : /^```\s*$/.test(text)) {
      if (depth-- > 0) continue;
      return n > line.number + 1 ? { from: line.to, to: state.doc.line(n - 1).to } : null;
    }
  }
  return null;
});

export type CodeEditorHandle = {
  insert: (snippet: string) => void;
  wrap: (before: string, after: string) => void;
  goToLine: (line: number) => void;
  /** Replace lines start..end (1-based, inclusive) with text; the cursor stays inside the block. */
  replaceLines: (start: number, end: number, text: string) => void;
  focus: () => void;
  /** Put whole lines (the selected ones, or the cursor's) inside an opening and closing line, like :::wide … :::. */
  wrapLines: (open: string, close: string) => void;
  undo: () => void;
  redo: () => void;
  find: () => void;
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

/**
 * Visual mode: when a new block's first field sits inside a card (a stat block's name, a tip's title),
 * move the cursor out of the card's text and put the focus in that card's first field instead.
 */
function focusCardAt(v: EditorView) {
  const field = v.state.field(cardField, false);
  if (!field) return;
  const head = v.state.selection.main.head;
  const u = field.units.find((x) => x.type !== "text" && head > x.from && head < (x.type === "container" ? x.headTo! : x.to));
  if (!u) return;
  const after = u.type === "container" ? Math.min(u.headTo! + 1, v.state.doc.length) : u.to;
  v.dispatch({ selection: EditorSelection.cursor(after) });
  requestAnimationFrame(() => {
    for (const el of v.contentDOM.querySelectorAll<HTMLElement>(".cm-card-host, .cm-box-head")) {
      let at = -1;
      try {
        at = v.posAtDOM(el);
      } catch {}
      if (at !== u.from) continue;
      const input = el.querySelector<HTMLInputElement | HTMLTextAreaElement>("input:not([type=hidden]), textarea");
      input?.focus();
      input?.select();
      break;
    }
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

/* ---------- suggestions while typing code ---------- */

/** Names, maps and creatures in this manual, for [[links]], leads-to, map and stats. */
export type EditorRefs = { ids: { id: string; label: string; kind: string }[]; scenes: string[]; maps: string[]; creatures: string[] };

/** Which block line n sits in: a ``` kind, "front" for the chapter settings, or null for plain text. */
function blockKindAt(doc: EditorView["state"]["doc"], n: number): string | null {
  if (doc.lines > 1 && doc.line(1).text.trim() === "---") {
    for (let i = 2; i <= doc.lines; i++) if (doc.line(i).text.trim() === "---") {
      if (n > 1 && n < i) return "front";
      break;
    }
  }
  let kind: string | null = null;
  for (let i = 1; i < n; i++) {
    const f = doc.line(i).text.match(/^\s*```\s*([\w-]*)/);
    if (f) kind = kind === null ? f[1] || "?" : null;
  }
  return kind;
}

/** Open ::: boxes above line n (so a bare ::: is a closing line, not a new box). */
function openBoxes(doc: EditorView["state"]["doc"], n: number) {
  let depth = 0;
  let fence = false;
  for (let i = 1; i < n; i++) {
    const t = doc.line(i).text;
    if (/^\s*```/.test(t)) fence = !fence;
    if (fence) continue;
    if (/^:::\s*[a-z]/i.test(t)) depth++;
    else if (/^:::\s*$/.test(t) && depth) depth--;
  }
  return depth;
}

/** The snippet text for a ``` block: just the fence part (the scene snippet comes wrapped in :::wide). */
function fenceSnippet(kind: string) {
  const s = kind === "statblock" ? CREATURES.find((c) => c.id === "blank") : BLOCKS.find((b) => b.id === kind);
  const m = s?.text.match(/```[\s\S]*?\n```/);
  return m ? m[0] : "```" + kind + "\n¦¦\n```";
}

function codeSource(refs: React.RefObject<EditorRefs | null>) {
  return (ctx: CompletionContext) => {
    const line = ctx.state.doc.lineAt(ctx.pos);
    const before = line.text.slice(0, ctx.pos - line.from);
    const kind = blockKindAt(ctx.state.doc, line.number);
    const r = refs.current;

    // Inside a data block or the chapter settings: field names, then values.
    if (kind && !/^\s*```/.test(before)) {
      const fields = kind === "front" ? FRONT_FIELDS : FENCES[kind]?.fields;
      if (!fields) return null;
      const key = before.match(/^([\w-]*)$/);
      if (key) {
        if (!key[1] && !ctx.explicit) return null;
        // Fields this block already has don't come up again.
        const used = new Set<string>();
        for (let i = line.number - 1; i >= 1; i--) {
          const t = ctx.state.doc.line(i).text;
          if (/^\s*```|^---\s*$/.test(t)) break;
          used.add(t.match(/^([\w-]+)\s*:/)?.[1] ?? "");
        }
        for (let i = line.number + 1; i <= ctx.state.doc.lines; i++) {
          const t = ctx.state.doc.line(i).text;
          if (/^\s*```|^---\s*$/.test(t)) break;
          used.add(t.match(/^([\w-]+)\s*:/)?.[1] ?? "");
        }
        return {
          from: line.from,
          validFor: /^[\w-]*$/,
          options: fields.filter((f) => !used.has(f.key)).map((f, i): Completion => ({ label: f.key, detail: f.hint, boost: -i / 100, apply: `${f.key}: ` })),
        };
      }
      const val = before.match(/^([\w-]+):\s*(.*)$/);
      if (!val) return null;
      const spec = fields.find((f) => f.key === val[1]);
      let values = spec?.values ?? [];
      if (r && kind === "scene" && val[1] === "leads-to") values = [...r.scenes, "end"];
      if (r && (kind === "scene" || kind === "location") && val[1] === "map") values = r.maps;
      if (r && kind === "npc" && val[1] === "stats") values = r.creatures;
      if (!values.length) return null;
      return { from: ctx.pos - val[2].length, validFor: /^[^\n]*$/, options: values.map((v, i): Completion => ({ label: v, boost: -i / 100 })) };
    }

    // ::: boxes at the start of a line (a bare ::: that closes a box gets nothing).
    const box = before.match(/^:::\s*([\w-]*)$/);
    if (box) {
      if (!box[1] && openBoxes(ctx.state.doc, line.number) > 0 && !ctx.explicit) return null;
      return {
        from: line.from,
        validFor: /^:::\s*[\w-]*$/,
        options: CONTAINERS.map((c): Completion => ({
          label: `:::${c.name}`,
          detail: c.hint,
          apply: (view, _c, from, to) => {
            const s = BLOCKS.find((b) => b.id === c.name);
            applySnippet(view, (s?.text ?? `:::${c.name}\n¦¦\n:::\n`).replace(/\n$/, ""), from, Math.max(to, view.state.doc.lineAt(from).to));
          },
        })),
      };
    }

    // ``` data blocks at the start of a line.
    const fence = before.match(/^```\s*([\w-]*)$/);
    if (fence && kind === null) {
      return {
        from: line.from,
        validFor: /^```\s*[\w-]*$/,
        options: Object.entries(FENCES).map(([k, f]): Completion => ({
            label: "```" + k,
            detail: f.hint,
            apply: (view, _c, from, to) => applySnippet(view, fenceSnippet(k), from, Math.max(to, view.state.doc.lineAt(from).to)),
          })),
      };
    }

    // [[links]] anywhere in the text.
    const link = before.match(/\[\[([\w-]*)$/);
    if (link && r) {
      const from = ctx.pos - link[1].length;
      return {
        from,
        validFor: /^[\w-]*$/,
        options: r.ids.map((e): Completion => ({
          label: e.id,
          detail: `${e.kind} · ${e.label}`,
          apply: (view, _c, f, to) => {
            const rest = view.state.doc.sliceString(to, to + 2);
            const close = rest.startsWith("]]") ? 2 : rest.startsWith("]") ? 1 : 0;
            view.dispatch({ changes: { from: f, to: to + close, insert: `${e.id}]]` }, selection: { anchor: f + e.id.length + 2 } });
          },
        })),
      };
    }

    // [page break] and friends at the start of a line.
    const mark = before.match(/^\[([\w ]*)$/);
    if (mark) {
      return {
        from: line.from,
        validFor: /^\[[\w ]*$/,
        options: MARKERS.map((m): Completion => ({
          label: m.text,
          detail: m.hint,
          apply: (view, _c, from, to) => {
            const end = view.state.doc.lineAt(from).to;
            const tail = view.state.doc.sliceString(to, end);
            view.dispatch({ changes: { from, to: /^\]*\s*$/.test(tail) ? end : to, insert: m.text }, selection: { anchor: from + m.text.length } });
          },
        })),
      };
    }
    return null;
  };
}

/** Fields a block doesn't know get a wavy underline: they would not print. */
const unknownFieldLint = linter(
  (view) =>
    unknownFields(view.state.doc.toString().split("\n")).map(({ line, key, kind }): Diagnostic => {
      const l = view.state.doc.line(line + 1);
      return { from: l.from, to: l.from + key.length, severity: "warning", message: `"${key}" isn't a ${kind} field, so it won't print.` };
    }),
  { delay: 400 },
);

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

/**
 * Code view colours, after the usual editor conventions (VS Code Light+, GitHub): keys blue, quoted text
 * green, punctuation and fences dim. Mixed with the text colour, so they also read on the dark styles.
 */
const hue = (c: string, pct = 72) => `color-mix(in oklab, ${c} ${pct}%, var(--foreground))`;
const codeHighlight = HighlightStyle.define([
  { tag: t.definition(t.propertyName), color: hue("#1d64c8") },
  { tag: t.string, color: hue("#16803c") },
  { tag: [t.separator, t.punctuation, t.meta, t.processingInstruction, t.contentSeparator], color: "var(--muted-foreground)" },
  { tag: t.heading1, fontSize: "1.15em", color: "var(--primary)" },
  { tag: t.heading2, fontSize: "1.05em", color: "var(--primary)" },
  { tag: t.link, color: hue("#1d64c8") },
  { tag: t.lineComment, color: "var(--muted-foreground)", fontStyle: "italic" },
]);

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
  "&.cm-visual .cm-gutters": { display: "none" },
  // Code view: monospace, line numbers and fold arrows, like any code editor.
  "&.cm-code .cm-scroller": { fontFamily: 'ui-monospace, "SF Mono", Menlo, Consolas, monospace', fontSize: "13.5px", lineHeight: "1.7" },
  "&.cm-code .cm-content": { maxWidth: "88ch", margin: "0" },
  "&.cm-code .cm-line": { padding: "0 24px 0 12px" },
  ".cm-panels": { backgroundColor: "var(--background)", color: "var(--foreground)", minWidth: "0", overflow: "hidden" },
  ".cm-panels.cm-panels-top": { borderBottom: "none" },
  ".cm-searchMatch": { backgroundColor: "color-mix(in oklab, var(--primary) 18%, transparent)", outline: "none" },
  ".cm-searchMatch.cm-searchMatch-selected": { backgroundColor: "color-mix(in oklab, var(--primary) 38%, transparent)" },
  ".cm-gutters": { backgroundColor: "var(--background)", borderRight: "1px solid var(--border)", color: "color-mix(in oklab, var(--muted-foreground) 70%, transparent)" },
  ".cm-lineNumbers .cm-gutterElement": { padding: "0 8px 0 14px", fontSize: "12px" },
  ".cm-foldGutter .cm-gutterElement": { padding: "0 4px", cursor: "pointer" },
  ".cm-activeLineGutter": { backgroundColor: "transparent", color: "var(--foreground)" },
  ".cm-foldPlaceholder": { backgroundColor: "var(--muted)", border: "1px solid var(--border)", color: "var(--muted-foreground)", padding: "0 6px", borderRadius: "3px" },
  "&.cm-code .cm-block-fence, &.cm-code .cm-data-fence": { backgroundColor: "color-mix(in oklab, var(--muted) 80%, transparent)", fontSize: "inherit" },
  ".cm-activeLine": { backgroundColor: "color-mix(in oklab, var(--muted) 60%, transparent)" },
  // A clear caret in both light and dark: 2px, in the accent colour.
  ".cm-cursor, .cm-dropCursor, &.cm-focused .cm-cursor": { borderLeft: "2px solid var(--primary) !important", marginLeft: "-1px" },
  ".cm-selectionBackground, &.cm-focused .cm-selectionBackground, ::selection": { backgroundColor: `${tint(30)} !important` },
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
  { value: string; docKey: string; visual?: boolean; refs?: EditorRefs; onChange: (v: string) => void; onCursorLine?: (line: number) => void; onSave?: () => void; onSrd?: () => void; onShowCode?: (line: number) => void }
>(function CodeEditor({ value, docKey, visual = false, refs, onChange, onCursorLine, onSave, onSrd, onShowCode }, ref) {
  const host = React.useRef<HTMLDivElement>(null);
  const view = React.useRef<EditorView | null>(null);
  const cb = React.useRef({ onChange, onCursorLine, onSave });
  cb.current = { onChange, onCursorLine, onSave };

  // One editor per open file; switching files swaps the whole state (own undo history per file).
  const states = React.useRef(new Map<string, EditorState>());

  const refsRef = React.useRef<EditorRefs | null>(null);
  refsRef.current = refs ?? null;
  const visualRef = React.useRef(visual);
  visualRef.current = visual;
  const makeState = React.useCallback(
    (doc: string, key: string) =>
      EditorState.create({
        doc,
        extensions: [
          basicSetup,
          findBar,
          // manual.yml is plain YAML: its # comments are comments, not headings.
          key.endsWith(".yml") ? yamlLanguage : language,
          blockFolding,
          syntaxHighlighting(highlight),
          EditorView.lineWrapping,
          mode.of(modeExt(visualRef.current)),
          visualTheme,
          autocompletion({ override: [slashSource, codeSource(refsRef)], icons: false }),
          unknownFieldLint,
          theme,
          // Highest precedence: the basic setup binds Mod-i to "select parent", which would swallow Italic.
          Prec.highest(keymap.of([
            { key: "Mod-s", preventDefault: true, run: () => (cb.current.onSave?.(), true) },
            { key: "Mod-b", run: (v) => wrapSel(v, "**", "**") },
            { key: "Mod-i", run: (v) => wrapSel(v, "*", "*") },
          ])),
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
    const v = new EditorView({ state: makeState(value, docKey), parent: host.current });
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
    v.setState(saved && saved.doc.toString() === value ? saved : makeState(value, docKey));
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
        focusCardAt(v);
        return;
      }
      const line = v.state.doc.lineAt(from);
      // Blocks go on their own line, with a blank line around them.
      const atLineStart = from === line.from;
      const before = atLineStart ? (line.number > 1 && v.state.doc.line(line.number - 1).text.trim() ? "\n" : "") : "\n\n";
      applySnippet(v, before + snippet + "\n", from, to);
      v.focus();
      focusCardAt(v);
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
    wrapLines(open, close) {
      const v = view.current;
      if (!v) return;
      const { from, to } = v.state.selection.main;
      const a = v.state.doc.lineAt(from);
      const b = v.state.doc.lineAt(to);
      const body = v.state.sliceDoc(a.from, b.to);
      v.dispatch({ changes: { from: a.from, to: b.to, insert: `${open}\n${body}\n${close}` }, selection: EditorSelection.cursor(a.from + open.length + 1) });
      v.focus();
    },
    undo: () => view.current && (undo(view.current), view.current.focus()),
    redo: () => view.current && (redo(view.current), view.current.focus()),
    find: () => view.current && openSearchPanel(view.current),
  }));

  const srd = React.useRef({ onSrd, onShowCode });
  srd.current = { onSrd, onShowCode };
  React.useEffect(() => {
    const el = host.current;
    const fire = () => srd.current.onSrd?.();
    const code = (e: Event) => srd.current.onShowCode?.((e as CustomEvent<number>).detail);
    el?.addEventListener("manual:srd", fire);
    el?.addEventListener("manual:code", code);
    return () => {
      el?.removeEventListener("manual:srd", fire);
      el?.removeEventListener("manual:code", code);
    };
  }, []);

  return <div ref={host} className="h-full min-h-0 overflow-hidden" />;
});

function wrapSel(v: EditorView, before: string, after: string) {
  if (before === after && (before === "**" || before === "*")) return toggleMark(v, before.length);
  const { from, to } = v.state.selection.main;
  const sel = v.state.sliceDoc(from, to);
  v.dispatch({
    changes: { from, to, insert: before + sel + after },
    selection: EditorSelection.range(from + before.length, from + before.length + sel.length),
  });
  return true;
}

/** Bold (2) or italic (1): adds the stars, or takes them off when the text already has them. The text stays selected. */
function toggleMark(v: EditorView, w: number) {
  const { state } = v;
  let { from: a, to: b } = state.selection.main;
  // A selection that includes the stars counts as the text inside them.
  while (a < b && state.sliceDoc(a, a + 1) === "*" && state.sliceDoc(b - 1, b) === "*") {
    a++;
    b--;
  }
  let n = 0;
  while (a - n > 0 && state.sliceDoc(a - n - 1, a - n) === "*") n++;
  let m = 0;
  while (b + m < state.doc.length && state.sliceDoc(b + m, b + m + 1) === "*") m++;
  const k = Math.min(n, m);
  const has = w === 2 ? k >= 2 : k === 1 || k === 3;
  if (has && a < b) {
    v.dispatch({
      changes: [{ from: a - w, to: a }, { from: b, to: b + w }],
      selection: EditorSelection.range(a - w, b - w),
      userEvent: "input.format",
    });
  } else {
    const s = "*".repeat(w);
    v.dispatch({
      changes: [{ from: a, insert: s }, { from: b, insert: s }],
      selection: EditorSelection.range(a + w, b + w),
      userEvent: "input.format",
    });
  }
  return true;
}
