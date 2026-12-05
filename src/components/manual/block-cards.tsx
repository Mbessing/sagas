"use client";

/**
 * No-code Visual mode: every block becomes an editable card in place of its text.
 *
 *  - ```npc / ```statblock / ```item … (YAML)  → a card whose body is the form
 *  - pipe tables                               → a real table with cells to type in
 *  - front matter (--- … --- at the top)       → a "Chapter settings" card
 *  - :::tip Title … :::                        → a header row with the title as a field; the text stays text
 *
 * The text is still the truth: a card turns each edit back into the block's text and writes it into the
 * document, so Code mode, saving, undo and the preview all keep working on plain Markdown.
 */
import * as React from "react";
import { createRoot, type Root } from "react-dom/client";
import { EditorState, StateField, Transaction, type Extension, type Range } from "@codemirror/state";
import { Decoration, EditorView, WidgetType, type DecorationSet } from "@codemirror/view";
import { dump, load } from "js-yaml";
import {
  ArrowDown, ArrowRight, ArrowUp, BookMarked, BookmarkPlus, Check, Folder, Eye, EyeOff, Clock, ChevronDown, ChevronRight, Clapperboard, Code2, Contact, Flag, TriangleAlert, Gem, KeyRound, Lightbulb, Link2, Map as MapIcon, MapPin,
  MessageSquareQuote, MoreHorizontal, Music, PanelLeft, Plus, RectangleHorizontal, ScrollText, Search, Settings2, Skull, Sparkles, Star, Swords, Table, Trash2, UserRound, Users, WandSparkles, X,
} from "lucide-react";
import { Button, Dialog, IconButton, MenuItem, MenuLabel, Popover, Segmented, TextInput, Field } from "./ui";
import { CharacterForm, FactionForm, TrapForm, ItemForm, LocationForm, MapForm, NpcForm, QuickStatsForm, ScaleForm, SceneForm, SpellForm, StatBlockForm, IconPicker, parseQs, statSummary, str, writeQs, SOUNDTRACKS, type Data, FormGroup } from "./block-forms";
import { SrdPicker, type SrdCategory, type SrdEntry } from "./srd-library";
import { inLibrary, isLibraryKind, saveToLibrary, useCollections } from "@/lib/manual/library";
import { cn } from "@/lib/utils";
import { glanceLine } from "@/lib/manual/render";

/* ---------- what the cards need from the editor around them ---------- */

type Env = { creatures: string[]; maps: string[]; slug: string; scenes: { id: string; label: string }[]; table?: { players?: string; level?: string; length?: string } };
let env: Env = { creatures: [], maps: [], slug: "", scenes: [] };
const listeners = new Set<() => void>();
/** The manual editor passes the creature and map names the pickers offer. */
export function setCardEnv(next: Env) {
  if (next.slug === env.slug && next.creatures.join("\n") === env.creatures.join("\n") && next.maps.join("\n") === env.maps.join("\n") && JSON.stringify(next.scenes) === JSON.stringify(env.scenes) && JSON.stringify(next.table) === JSON.stringify(env.table)) return;
  env = next;
  listeners.forEach((l) => l());
}
function useEnv() {
  return React.useSyncExternalStore(
    (l) => (listeners.add(l), () => listeners.delete(l)),
    () => env,
    () => env,
  );
}

/* ---------- finding the blocks ---------- */

export const FENCE_KINDS = ["npc", "scene", "location", "scale", "quickstats", "statblock", "item", "spell", "map", "character", "faction", "trap"];

const BLOCK_META: Record<string, { title: string; icon: React.ComponentType<{ className?: string }> }> = {
  npc: { title: "NPC", icon: UserRound },
  scene: { title: "Scene facts", icon: Clapperboard },
  location: { title: "Location", icon: MapPin },
  character: { title: "Character", icon: Contact },
  faction: { title: "Faction", icon: Flag },
  trap: { title: "Trap or hazard", icon: TriangleAlert },
  scale: { title: "Scaling", icon: Users },
  quickstats: { title: "Quick stats", icon: Swords },
  statblock: { title: "Stat block", icon: Skull },
  item: { title: "Item", icon: Gem },
  spell: { title: "Spell", icon: WandSparkles },
  map: { title: "Battle map", icon: MapIcon },
  table: { title: "Table", icon: Table },
  front: { title: "Chapter settings", icon: Settings2 },
  "read-aloud": { title: "Read-aloud", icon: MessageSquareQuote },
  tip: { title: "DM tip", icon: Lightbulb },
  cue: { title: "Soundtrack cue", icon: Music },
  sidebar: { title: "Sidebar", icon: PanelLeft },
  rule: { title: "Rule box", icon: BookMarked },
  secrets: { title: "Secrets and clues", icon: KeyRound },
  rewards: { title: "Rewards", icon: Star },
  handout: { title: "Handout", icon: ScrollText },
};
const CONTAINER_TYPES = ["read-aloud", "tip", "cue", "sidebar", "rule", "secrets", "rewards", "handout"];
const metaOf = (k: string) => BLOCK_META[k] ?? { title: k.charAt(0).toUpperCase() + k.slice(1).replace(/-/g, " "), icon: Sparkles };

/** A piece of the chapter the cards know about. Positions are document offsets; `to` is the end of the last line. */
export type Unit = {
  type: "fence" | "front" | "table" | "container" | "text";
  kind: string;
  from: number;
  to: number;
  /** Containers: the end of the opening line and the start of the closing line. */
  headTo?: number;
  closeFrom?: number;
  /** Fences wrapped in :::wide … ::: (the wrapper is part of the card). */
  wide?: boolean;
};

export function findUnits(state: EditorState): Unit[] {
  const doc = state.doc;
  const units: Unit[] = [];
  const L = (n: number) => doc.line(n).text;
  const closeFence = (n: number) => {
    for (let i = n + 1; i <= doc.lines; i++) if (/^```\s*$/.test(L(i))) return i;
    return 0;
  };
  let n = 1;
  if (doc.lines > 1 && /^---\s*$/.test(L(1))) {
    for (let i = 2; i <= doc.lines; i++)
      if (/^---\s*$/.test(L(i))) {
        units.push({ type: "front", kind: "front", from: 0, to: doc.line(i).to });
        n = i + 1;
        break;
      }
  }
  const open: { kind: string; line: number }[] = [];
  let text: number | null = null;
  const endText = (last: number) => {
    if (text !== null && last >= text) units.push({ type: "text", kind: "text", from: doc.line(text).from, to: doc.line(last).to });
    text = null;
  };
  for (; n <= doc.lines; n++) {
    const t = L(n);
    let m: RegExpMatchArray | null;
    // :::wide around exactly one data block: one card, with "Full width" on.
    if (/^:::\s*wide\s*$/.test(t) && n + 1 <= doc.lines && (m = L(n + 1).match(/^```\s*([\w-]+)\s*$/)) && FENCE_KINDS.includes(m[1])) {
      const c = closeFence(n + 1);
      if (c && c + 1 <= doc.lines && /^:::\s*$/.test(L(c + 1))) {
        endText(n - 1);
        units.push({ type: "fence", kind: m[1], from: doc.line(n).from, to: doc.line(c + 1).to, wide: true });
        n = c + 1;
        continue;
      }
    }
    if ((m = t.match(/^```\s*([\w-]*)\s*$/))) {
      const c = closeFence(n);
      if (!c) break;
      if (FENCE_KINDS.includes(m[1])) {
        endText(n - 1);
        units.push({ type: "fence", kind: m[1], from: doc.line(n).from, to: doc.line(c).to });
      } else {
        if (text === null) text = n;
      }
      n = c;
      continue;
    }
    if ((m = t.match(/^:::\s*([a-z][\w-]*)\b\s*(.*)$/i))) {
      endText(n - 1);
      open.push({ kind: m[1], line: n });
      continue;
    }
    if (/^:::\s*$/.test(t)) {
      endText(n - 1);
      const o = open.pop();
      if (o && o.kind !== "wide") units.push({ type: "container", kind: o.kind, from: doc.line(o.line).from, headTo: doc.line(o.line).to, closeFrom: doc.line(n).from, to: doc.line(n).to });
      continue;
    }
    if (/^\s*\|/.test(t) && n + 1 <= doc.lines && /^\s*\|?\s*:?-{2,}/.test(L(n + 1))) {
      endText(n - 1);
      let e = n + 1;
      while (e + 1 <= doc.lines && /^\s*\|/.test(L(e + 1))) e++;
      units.push({ type: "table", kind: "table", from: doc.line(n).from, to: doc.line(e).to });
      n = e;
      continue;
    }
    if (!t.trim()) endText(n - 1);
    else if (text === null) text = n;
  }
  endText(doc.lines);
  return units.sort((a, b) => a.from - b.from);
}

/* ---------- the state field: units + decorations ---------- */

type CardState = { units: Unit[]; deco: DecorationSet };

function build(state: EditorState): CardState {
  const units = findUnits(state);
  const sel = state.selection.main;
  const out: Range<Decoration>[] = [];
  for (const u of units) {
    const selected = !sel.empty && sel.from <= u.from && sel.to >= u.to;
    if (u.type === "fence" && u.kind === "scene") {
      // Also swallow the blank line under it, so the title and the text keep one normal gap.
      const doc = state.doc;
      let end = u.to;
      const ln = doc.lineAt(u.to).number;
      if (ln < doc.lines && !doc.line(ln + 1).text.trim()) end = doc.line(ln + 1).to;
      out.push(Decoration.replace({ widget: new SceneStripWidget(state.doc.sliceString(u.from, u.to)), block: true }).range(u.from, end));
    } else if (u.type === "front") {
      // Chapter settings live in a pop-up: a scene folds them into Scene settings, other chapters show one quiet line.
      const doc = state.doc;
      const scene = /^#\s+Scene\s+\d+/im.test(doc.toString());
      let end = u.to;
      const ln = doc.lineAt(u.to).number;
      if ((scene || !CHAPTER_SETTINGS) && ln < doc.lines && !doc.line(ln + 1).text.trim()) end = doc.line(ln + 1).to;
      const text = doc.sliceString(u.from, u.to);
      out.push(Decoration.replace({ widget: scene ? new HiddenWidget() : CHAPTER_SETTINGS ? new FrontStripWidget(text) : new HiddenWidget(), block: true }).range(u.from, end));
      // An at-a-glance page has one quiet line under its title: edit it right there.
      const fd = readFront(text + "\n");
      if (!scene && fd?.template === "at-a-glance") {
        for (let i = doc.lineAt(end).number; i <= Math.min(doc.lines, doc.lineAt(end).number + 4); i++) {
          if (/^#\s+/.test(doc.line(i).text)) {
            out.push(Decoration.widget({ widget: new GlanceLineWidget(text), block: true, side: 1 }).range(doc.line(i).to));
            break;
          }
        }
      }
    } else if (u.type === "fence" || u.type === "table") {
      const text = state.doc.sliceString(u.from, u.to);
      out.push(Decoration.replace({ widget: new CardWidget(u.type, u.kind, text, selected), block: true }).range(u.from, u.to));
    } else if (u.type === "container") {
      const head = state.doc.sliceString(u.from, u.headTo!);
      out.push(Decoration.replace({ widget: new HeadWidget(u.kind, head, selected), block: true }).range(u.from, u.headTo!));
      out.push(Decoration.replace({ widget: new CloseWidget(u.kind), block: true }).range(u.closeFrom!, u.to));
    }
  }
  // A scene chapter without settings yet: offer them under the title.
  if (!units.some((u) => u.type === "fence" && u.kind === "scene")) {
    const doc = state.doc;
    for (let n = 1; n <= Math.min(doc.lines, 8); n++) {
      const l = doc.line(n);
      if (/^#\s+Scene\s+\d+/i.test(l.text)) {
        out.push(Decoration.widget({ widget: new SceneStripWidget(""), block: true, side: 1 }).range(l.to));
        break;
      }
    }
  }
  return { units, deco: Decoration.set(out, true) };
}

export const cardField = StateField.define<CardState>({
  create: build,
  update(v, tr) {
    if (!tr.docChanged && !tr.selection) return v;
    return build(tr.state);
  },
  provide: (f) => EditorView.decorations.from(f, (v) => v.deco),
});

/** Card edits carry this, so the guard below lets them through. */
const CARD_EVENT = "input.card";

/**
 * Typing next to a card must not break its text: typing just before or after one starts a new line,
 * and Backspace or Delete into one selects the whole card first (a second press removes it).
 */
const guard = EditorState.transactionFilter.of((tr) => {
  if (!tr.docChanged || tr.isUserEvent(CARD_EVENT) || !(tr.isUserEvent("input") || tr.isUserEvent("delete"))) return tr;
  const st = tr.startState;
  const units = st.field(cardField, false)?.units.filter((u) => u.type !== "text");
  if (!units?.length) return tr;
  let out: ReturnType<typeof tryFix> = null;
  let count = 0;
  tr.changes.iterChanges((fromA, toA, _fb, _tb, ins) => {
    count++;
    out = tryFix(st, units, fromA, toA, ins.toString(), tr.isUserEvent("delete"));
  });
  if (count !== 1 || out === null) return tr;
  return out;
});

function tryFix(st: EditorState, units: Unit[], from: number, to: number, ins: string, del: boolean) {
  for (const u of units) {
    // Inside: the edit is fine only if it covers the whole card.
    const pieces = u.type === "container" ? [[u.from, u.headTo!], [u.closeFrom!, u.to]] : [[u.from, u.to]];
    for (const [a, b] of pieces) {
      // Typing over a selected card (and nothing else) adds a line after it instead of replacing it.
      if (!del && from === u.from && to === u.to && ins && pieces.length === 1) return { changes: { from: b, insert: "\n" + ins }, selection: { anchor: b + 1 + ins.length }, userEvent: "input.type" };
      if (from <= a && to >= b) continue;
      if (to > a && from < b) return del ? { selection: { anchor: u.from, head: u.to } } : [];
      if (!del && from === to && ins && !ins.includes("\n")) {
        if (from === a) return { changes: { from: a, insert: ins + "\n" }, selection: { anchor: a + ins.length }, userEvent: "input.type" };
        if (from === b) return { changes: { from: b, insert: "\n" + ins }, selection: { anchor: b + 1 + ins.length }, userEvent: "input.type" };
      }
      // Removing the line break that joins a card to text next to it.
      if (del && to - from === 1) {
        if (to === a && from > 0 && st.doc.lineAt(from).length > 0) return { selection: { anchor: u.from, head: u.to } };
        if (from === b && to < st.doc.length && st.doc.lineAt(to).length > 0) return { selection: { anchor: u.from, head: u.to } };
      }
    }
  }
  return null;
}

export function cardExtension(): Extension {
  return [cardField, guard, cardTheme];
}

/* ---------- writing back ---------- */

type Host = { root: Root; text: string; view: EditorView; dom: HTMLElement };
const hosts = new WeakMap<HTMLElement, Host>();

/** Where this widget's text starts now. */
const posOf = (h: Host) => {
  try {
    return h.view.posAtDOM(h.dom);
  } catch {
    return -1;
  }
};

function write(h: Host, next: string, offset = 0, length = h.text.length) {
  const from = posOf(h);
  if (from < 0) return;
  const at = from + offset;
  if (h.view.state.doc.sliceString(at, at + length) !== h.text.slice(offset, offset + length)) return;
  if (next === h.text.slice(offset, offset + length)) return;
  h.text = h.text.slice(0, offset) + next + h.text.slice(offset + length);
  h.view.dispatch({ changes: { from: at, to: at + length, insert: next }, annotations: Transaction.userEvent.of(CARD_EVENT) });
}

function unitAt(h: Host) {
  const p = posOf(h);
  return h.view.state.field(cardField).units.find((u) => u.from === p);
}

/** Move a card (or box) past the next or previous piece of the chapter. */
function moveUnit(h: Host, dir: -1 | 1) {
  const st = h.view.state;
  const units = st.field(cardField).units;
  const p = posOf(h);
  // Containers hold other units; only move top-level ones.
  const top = units.filter((u) => !units.some((o) => o !== u && o.type === "container" && o.from < u.from && o.to >= u.to));
  const i = top.findIndex((u) => u.from === p);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= top.length) return;
  const [a, b] = dir < 0 ? [top[j], top[i]] : [top[i], top[j]];
  const ta = st.doc.sliceString(a.from, a.to);
  const tb = st.doc.sliceString(b.from, b.to);
  const gap = st.doc.sliceString(a.to, b.from);
  h.view.dispatch({ changes: { from: a.from, to: b.to, insert: tb + gap + ta }, annotations: Transaction.userEvent.of(CARD_EVENT), scrollIntoView: true });
}

function removeUnit(h: Host) {
  const u = unitAt(h);
  if (!u) return;
  const doc = h.view.state.doc;
  // Take one blank line with it, so no double gap is left.
  let to = u.to;
  if (to < doc.length && doc.lineAt(to + 1).length === 0) to = doc.lineAt(to + 1).to;
  h.view.dispatch({ changes: { from: u.from, to: Math.min(to + 1, doc.length) }, annotations: Transaction.userEvent.of(CARD_EVENT) });
  h.view.focus();
}

function showInCode(h: Host) {
  const p = posOf(h);
  if (p >= 0) h.view.dom.dispatchEvent(new CustomEvent("manual:code", { bubbles: true, detail: h.view.state.doc.lineAt(p).number }));
}

/* ---------- widgets ---------- */

abstract class ReactWidget extends WidgetType {
  abstract readonly key: string;
  abstract readonly text: string;
  abstract render(h: Host): React.ReactNode;
  abstract className: string;
  toDOM(view: EditorView) {
    const dom = document.createElement("div");
    dom.className = this.className;
    const h: Host = { root: createRoot(dom), text: this.text, view, dom };
    hosts.set(dom, h);
    h.root.render(this.render(h));
    return dom;
  }
  updateDOM(dom: HTMLElement, view: EditorView) {
    const h = hosts.get(dom);
    if (!h || dom.dataset.key !== this.key) return false;
    h.view = view;
    h.text = this.text;
    dom.className = this.className;
    h.root.render(this.render(h));
    return true;
  }
  destroy(dom: HTMLElement) {
    const h = hosts.get(dom);
    if (h) setTimeout(() => h.root.unmount());
  }
  ignoreEvent() {
    return true;
  }
}

class CardWidget extends ReactWidget {
  constructor(readonly type: string, readonly kind: string, readonly text: string, readonly selected: boolean) {
    super();
  }
  get key() {
    return `${this.type}:${this.kind}`;
  }
  get className() {
    return cn("cm-card-host", this.selected && "cm-card-selected");
  }
  eq(o: CardWidget) {
    return o.type === this.type && o.kind === this.kind && o.text === this.text && o.selected === this.selected;
  }
  toDOM(view: EditorView) {
    const dom = super.toDOM(view);
    dom.dataset.key = this.key;
    return dom;
  }
  render(h: Host) {
    return <Card type={this.type} kind={this.kind} text={this.text} host={h} />;
  }
  get estimatedHeight() {
    return this.type === "front" ? 90 : 220;
  }
}

/** In Visual mode a scene's settings show as one quiet line of facts under the title; a click opens them. */
class SceneStripWidget extends ReactWidget {
  constructor(readonly text: string) {
    super();
  }
  get key() {
    return "scene-strip";
  }
  get className() {
    return "cm-scene-strip";
  }
  eq(o: SceneStripWidget) {
    return o.text === this.text;
  }
  toDOM(view: EditorView) {
    const dom = super.toDOM(view);
    dom.dataset.key = this.key;
    return dom;
  }
  render() {
    return <SceneStrip text={this.text} />;
  }
  get estimatedHeight() {
    return 44;
  }
}

/** Asks the editor to open the Scene settings pop-up. */
export const SCENE_SETTINGS_EVENT = "manual:scene-settings";

function SceneStrip({ text }: { text: string }) {
  const { scenes } = useEnv();
  let d: Data = {};
  try {
    const y = load(text.replace(/^(:::\s*wide\s*\n)?```\s*scene\s*\n/, "").replace(/```\s*(\n:::\s*)?$/, ""));
    if (y && typeof y === "object") d = y as Data;
  } catch {}
  const name = (id: string) => scenes.find((x) => x.id === id)?.label ?? id;
  const lt = d["leads-to"];
  const leads = lt === "end" ? "Ending" : typeof lt === "string" ? name(lt) : Array.isArray(lt) ? lt.map((x) => (typeof x === "string" ? name(x) : name(Object.keys(x as object)[0] ?? ""))).join(", ") : "";
  const facts = ([
    [<Clock key="t" />, str(d.time)],
    [<Swords key="y" />, Array.isArray(d.type) ? d.type.join(", ") : str(d.type)],
    [<MapIcon key="m" />, str(d.map)],
    [<Music key="s" />, str(d.soundtrack)],
    [<ArrowRight key="l" />, leads],
  ] as [React.ReactNode, string][]).filter((f) => !!f[1]);
  const art = str(d.art);
  const open = () => window.dispatchEvent(new CustomEvent(SCENE_SETTINGS_EVENT));
  return (
    <button
      type="button"
      onMouseDown={(e) => e.preventDefault()}
      onClick={open}
      className="group flex w-full items-center gap-x-3 gap-y-1 rounded-lg border border-border px-2.5 py-1.5 text-left font-sans text-[13px] text-muted-foreground transition-colors hover:bg-muted"
    >
      {facts.length || art ? (
        <>
          {art && <img src={art} alt="" className="h-7 w-11 shrink-0 rounded object-cover" style={{ objectPosition: `50% ${str(d["art-y"]) || "50%"}` }} />}
          <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3.5 gap-y-1">
            {facts.map(([icon, v], i) => (
              <span key={i} className="inline-flex min-w-0 items-center gap-1.5 [&_svg]:size-3.5 [&_svg]:shrink-0 [&_svg]:opacity-70">
                {icon}
                <span className="truncate text-foreground">{v}</span>
              </span>
            ))}
          </span>
          <Settings2 className="size-4 shrink-0 opacity-0 transition-opacity group-hover:opacity-70" />
        </>
      ) : (
        <span className="inline-flex items-center gap-1.5 [&_svg]:size-3.5">
          <Plus /> Add scene settings
        </span>
      )}
    </button>
  );
}

class HeadWidget extends ReactWidget {
  constructor(readonly kind: string, readonly text: string, readonly selected: boolean) {
    super();
  }
  get key() {
    return `head:${this.kind}`;
  }
  get className() {
    return cn("cm-box-head", this.kind === "read-aloud" || this.kind === "handout" ? "cm-box-read" : "cm-box-plain", this.selected && "cm-card-selected");
  }
  eq(o: HeadWidget) {
    return o.kind === this.kind && o.text === this.text && o.selected === this.selected;
  }
  toDOM(view: EditorView) {
    const dom = super.toDOM(view);
    dom.dataset.key = this.key;
    return dom;
  }
  render(h: Host) {
    return <BoxHead kind={this.kind} text={this.text} host={h} />;
  }
  get estimatedHeight() {
    return 36;
  }
}

class CloseWidget extends WidgetType {
  constructor(readonly kind: string) {
    super();
  }
  eq(o: CloseWidget) {
    return o.kind === this.kind;
  }
  toDOM() {
    const el = document.createElement("div");
    el.className = cn("cm-box-foot", this.kind === "read-aloud" || this.kind === "handout" ? "cm-box-read" : "cm-box-plain");
    return el;
  }
  get estimatedHeight() {
    return 10;
  }
}

/* ---------- the card shell ---------- */

/** Holds the latest text locally, so typing never waits for the editor round trip. */
function useText(text: string) {
  const [local, setLocal] = React.useState(text);
  const [last, setLast] = React.useState(text);
  if (last !== text) {
    setLast(text);
    setLocal(text);
  }
  return [local, setLocal] as const;
}

const yamlOut = (o: Record<string, unknown>) => dump(o, { lineWidth: -1, noRefs: true }).trimEnd();

function Card({ type, kind, text, host }: { type: string; kind: string; text: string; host: Host }) {
  const [local, setLocal] = useText(text);
  const commit = (next: string) => {
    setLocal(next);
    write(host, next);
  };
  const wide = /^:::\s*wide\s*\n/.test(local);
  const inner = wide ? local.replace(/^:::\s*wide\s*\n/, "").replace(/\n:::\s*$/, "") : local;
  const setInner = (next: string) => commit(wide ? `:::wide\n${next}\n:::` : next);
  const toggleWide = () => commit(wide ? inner : `:::wide\n${inner}\n:::`);

  if (type === "table") return <TableCard text={local} onChange={commit} host={host} wide={false} />;

  const body = inner.replace(/^```[^\n]*\n/, "").replace(/\n?```\s*$/, "");
  const setBody = (b: string) => setInner("```" + kind + "\n" + b + (b ? "\n" : "") + "```");
  return <FenceCard kind={kind} body={body} setBody={setBody} wide={wide} onWide={toggleWide} host={host} />;
}

function Shell({
  kind,
  title,
  host,
  wide,
  onWide,
  tools,
  summary,
  collapsed,
  onCollapse,
  id,
  menu,
  children,
}: {
  kind: string;
  title?: string;
  host: Host;
  wide?: boolean;
  onWide?: () => void;
  tools?: React.ReactNode;
  summary?: React.ReactNode;
  collapsed?: boolean;
  onCollapse?: () => void;
  id?: string;
  menu?: (close: () => void) => React.ReactNode;
  children: React.ReactNode;
}) {
  const meta = metaOf(kind);
  const Icon = meta.icon;
  return (
    <div className="cm-card rounded-lg border border-border bg-background text-[13px] text-foreground shadow-[0_1px_2px_rgb(0_0_0/0.05)] focus-within:border-foreground/25 focus-within:ring-2 focus-within:ring-foreground/[.06]">
      <div className={cn("flex h-10 items-center gap-1.5 pl-3 pr-1.5", !collapsed && "border-b border-border")}>
        {onCollapse && (
          <button type="button" aria-label={collapsed ? "Open" : "Close"} aria-expanded={!collapsed} onClick={onCollapse} className="-ml-1.5 inline-flex size-6 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground">
            {collapsed ? <ChevronRight className="size-4" /> : <ChevronDown className="size-4" />}
          </button>
        )}
        <Icon className="size-4 shrink-0 text-muted-foreground" />
        <span className="shrink-0 font-medium">{title ?? meta.title}</span>
        {summary && <span className="min-w-0 truncate text-muted-foreground">{summary}</span>}
        <div className="ml-auto flex shrink-0 items-center">
          {tools}
          <CardMenu host={host} wide={wide} onWide={onWide} id={id} extra={menu} />
        </div>
      </div>
      {!collapsed && <div className="space-y-3 p-3">{children}</div>}
    </div>
  );
}

function CardMenu({ host, wide, onWide, id, extra }: { host: Host; wide?: boolean; onWide?: () => void; id?: string; extra?: (close: () => void) => React.ReactNode }) {
  return (
    <Popover
      align="end"
      width={220}
      trigger={({ toggle, open }) => (
        <IconButton label="Block options" onClick={toggle} aria-expanded={open}>
          <MoreHorizontal />
        </IconButton>
      )}
    >
      {(close) => (
        <>
          {extra?.(close)}
          {onWide && <MenuItem icon={<RectangleHorizontal />} label="Full width" check={wide} onClick={() => (onWide(), close())} />}
          <MenuItem icon={<ArrowUp />} label="Move up" onClick={() => (moveUnit(host, -1), close())} />
          <MenuItem icon={<ArrowDown />} label="Move down" onClick={() => (moveUnit(host, 1), close())} />
          {id && <MenuItem icon={<Link2 />} label="Copy link" onClick={() => (navigator.clipboard?.writeText(`[[${id}]]`), close())} />}
          <MenuItem icon={<Code2 />} label="Show in Code" onClick={() => (close(), showInCode(host))} />
          <div className="-mx-1 my-1 h-px bg-border" />
          <MenuItem icon={<Trash2 />} label="Delete" danger onClick={() => (close(), removeUnit(host))} />
        </>
      )}
    </Popover>
  );
}

/* ---------- data blocks ---------- */

const SRD_CAT: Record<string, SrdCategory> = { statblock: "monsters", item: "items", spell: "spells" };
const ICON_KIND: Record<string, "creature" | "item" | "spell"> = { statblock: "creature", item: "item", spell: "spell" };
/** Fields the SRD doesn't have, kept when a block is filled from it. */
const KEEP = ["id", "look", "secret", "icon"];
const PLACEHOLDERS = ["What the players see.", "What only the DM knows."];
/** The name a freshly inserted block has: such a card opens on the SRD search instead of the form. */
const FRESH_NAMES: Record<string, string> = { statblock: "Creature", item: "Item name", spell: "Spell name" };
const SEARCH_LABEL: Record<string, string> = { statblock: "Search monsters", item: "Search magic items", spell: "Search spells", npc: "Search your NPCs" };
/**
 * Folded or open, per stat block, kept while the page is open so scrolling (which rebuilds cards) doesn't reset it.
 * Stat blocks that were saved before (they have an id) start folded; new ones start open.
 */
const openState = new Map<string, boolean>();

function FenceCard({ kind, body, setBody, wide, onWide, host }: { kind: string; body: string; setBody: (b: string) => void; wide: boolean; onWide: () => void; host: Host }) {
  const { creatures, maps, slug, scenes } = useEnv();
  const [srd, setSrd] = React.useState(false);
  const [started, setStarted] = React.useState(false);
  const [saved, setSaved] = React.useState(false);
  const collections = useCollections();
  React.useEffect(() => {
    if (!saved) return;
    const t = setTimeout(() => setSaved(false), 1600);
    return () => clearTimeout(t);
  }, [saved]);
  const [, rerender] = React.useState(0);
  const formRef = React.useRef<HTMLDivElement>(null);

  if (kind === "quickstats") {
    const rows = parseQs(body);
    return (
      <Shell kind={kind} host={host} wide={wide} onWide={onWide}>
        <QuickStatsForm rows={rows} creatures={creatures} onChange={(r) => setBody(writeQs(r))} />
      </Shell>
    );
  }

  let d: Data | null = null;
  let error = "";
  try {
    const v = load(body);
    d = v && typeof v === "object" && !Array.isArray(v) ? (v as Data) : v == null ? {} : null;
    if (!d) error = "This block isn't a list of fields.";
  } catch (e) {
    error = (e as Error).message.split("\n")[0];
  }
  if (!d) {
    return (
      <Shell kind={kind} host={host} wide={wide} onWide={onWide}>
        <p className="text-[13px]">This block has a typo, so it can&apos;t be shown as a form.</p>
        <p className="font-mono text-[12px] text-muted-foreground">{error}</p>
        <Button onClick={() => showInCode(host)}>
          <Code2 /> Fix it in Code
        </Button>
      </Shell>
    );
  }
  const data = d;
  const set = (k: string | Data, v?: unknown) => {
    const next: Data = { ...data };
    // One field, or several at once ({ art: "none", "art-at": "" }).
    for (const [key, val] of Object.entries(typeof k === "string" ? { [k]: v } : k)) {
      if (val === "" || val === undefined || (Array.isArray(val) && !val.length)) delete next[key];
      else next[key] = val;
    }
    // The fold state is keyed by name: carry it over when the name changes, so the card stays open while typing.
    if (k === "name") {
      const was = openState.get(openKey);
      if (was !== undefined) openState.set(`${kind}:${str(next.name)}`, was);
    }
    setBody(yamlOut(next));
  };
  const openKey = `${kind}:${str(data.name)}`;
  if (!openState.has(openKey)) openState.set(openKey, !data.id);
  const collapsed = kind === "statblock" && !openState.get(openKey);
  const setCollapsed = (c: boolean) => {
    openState.set(openKey, !c);
    rerender((n) => n + 1);
  };
  const fresh = !!FRESH_NAMES[kind] && !started && !data.id && str(data.name) === FRESH_NAMES[kind];
  const fill = (e: SrdEntry) => {
    const keep = (k: string) => data[k] !== undefined && !PLACEHOLDERS.includes(String(data[k]));
    const next: Data = { ...(keep("id") ? { id: data.id } : {}), ...e.data };
    for (const k of KEEP.slice(1)) if (keep(k)) next[k] = data[k];
    openState.set(`${kind}:${str(e.data.name)}`, true);
    setBody(yamlOut(next));
    setSrd(false);
  };
  const startBlank = () => {
    setStarted(true);
    requestAnimationFrame(() => {
      const input = formRef.current?.querySelector<HTMLInputElement>("input");
      input?.focus();
      input?.select();
    });
  };
  const cat: SrdCategory | "npcs" | undefined = kind === "npc" ? "npcs" : SRD_CAT[kind];
  const iconKind = ICON_KIND[kind];
  const name = str(data.name);
  const tools = (
    <>
      {saved && (
        <span className="inline-flex items-center gap-1 text-[12px] text-muted-foreground">
          <Check className="size-3.5" /> Saved to the Library
        </span>
      )}
      {iconKind && !fresh && <IconPicker d={data} kind={iconKind} set={set} />}
    </>
  );
  const summary = kind === "statblock" ? (collapsed ? <><span className="text-foreground">{name || "Unnamed"}</span>{statSummary(data) && <> · {statSummary(data)}</>}</> : null) : null;

  return (
    <Shell
      kind={kind}
      host={host}
      wide={wide}
      onWide={onWide}
      tools={tools}
      id={typeof data.id === "string" ? data.id : undefined}
      summary={summary}
      collapsed={kind === "statblock" && !fresh ? collapsed : undefined}
      onCollapse={kind === "statblock" && !fresh ? () => setCollapsed(!collapsed) : undefined}
      menu={
        cat && !fresh
          ? (close) => (
              <>
                <MenuItem icon={<Search />} label="Fill from the Library" onClick={() => (close(), setSrd(true), setCollapsed(false))} />
                {isLibraryKind(kind) && name && (
                  <MenuItem icon={<BookmarkPlus />} label={inLibrary(kind, name) ? "Update in the Library" : "Save to the Library"} onClick={() => (close(), saveToLibrary(kind, data), setSaved(true))} />
                )}
                {isLibraryKind(kind) &&
                  name &&
                  collections.map((n) => (
                    <MenuItem key={n} icon={<Folder />} label={`Save to ${n}`} onClick={() => (close(), saveToLibrary(kind, data, undefined, n), setSaved(true))} />
                  ))}
              </>
            )
          : undefined
      }
    >
      {fresh && cat && cat !== "npcs" ? (
        <div className="flex items-center gap-2">
          <div className="min-w-0 flex-1">
            <SrdPicker cat={cat} onPick={fill} autoFocus placeholder={SEARCH_LABEL[kind]} />
          </div>
          <span className="text-[12.5px] text-muted-foreground">or</span>
          <Button onClick={startBlank}>Start blank</Button>
        </div>
      ) : (
      <div ref={formRef} className="space-y-3">
      {srd && cat && (
        <div className="flex items-center gap-1.5">
          <div className="min-w-0 flex-1">
            <SrdPicker cat={cat} onPick={fill} autoFocus placeholder={SEARCH_LABEL[kind]} />
          </div>
          <IconButton label="Close" onClick={() => setSrd(false)}>
            <X />
          </IconButton>
        </div>
      )}
      {kind === "npc" ? (
        <NpcForm d={data} set={set} creatures={creatures} slug={slug} />
      ) : kind === "scene" ? (
        <SceneForm d={data} set={set} maps={maps} slug={slug} scenes={scenes} />
      ) : kind === "location" ? (
        <LocationForm d={data} set={set} maps={maps} />
      ) : kind === "scale" ? (
        <ScaleForm d={data} set={set} />
      ) : kind === "statblock" ? (
        <StatBlockForm d={data} set={set} />
      ) : kind === "item" ? (
        <ItemForm d={data} set={set} />
      ) : kind === "spell" ? (
        <SpellForm d={data} set={set} />
      ) : kind === "map" ? (
        <MapForm d={data} set={set} slug={slug} />
      ) : kind === "character" ? (
        <CharacterForm d={data} set={set} />
      ) : kind === "faction" ? (
        <FactionForm d={data} set={set} />
      ) : kind === "trap" ? (
        <TrapForm d={data} set={set} />
      ) : null}
      </div>
      )}
    </Shell>
  );
}

/* ---------- chapter settings (front matter) ---------- */

/** The chapter's front matter (--- … --- at the top) as data; null when it has a typo. */
export function readFront(text: string): Data | null {
  const m = /^---\s*\n([\s\S]*?)^---\s*$/m.exec(text);
  if (!m || m.index !== 0) return {};
  try {
    const v = load(m[1]);
    if (v == null) return {};
    return typeof v === "object" && !Array.isArray(v) ? (v as Data) : null;
  } catch {
    return null;
  }
}

/** Writes one front-matter key (empty removes it); drops the block when nothing is left. */
export function setFrontKey(text: string, k: string, v: unknown): string {
  const d = { ...(readFront(text) ?? {}) };
  if (v === "" || v === undefined || (Array.isArray(v) && !v.length)) delete d[k];
  else d[k] = v;
  const m = /^---\s*\n([\s\S]*?)^---\s*\n?/m.exec(text);
  const rest = m && m.index === 0 ? text.slice(m[0].length) : text;
  return Object.keys(d).length ? `---\n${yamlOut(d)}\n---\n${rest}` : rest;
}

const LAYOUTS = [
  { id: "normal", label: "Normal" },
  { id: "glance", label: "At a glance", tip: "A summary page with keywords under the title" },
  { id: "credits", label: "Credits", tip: "Prints small on the back of the title page, wherever it sits in the list" },
];
const layoutOf = (d: Data) => (d.template === "at-a-glance" ? "glance" : d.template === "credits" ? "credits" : "normal");

/** Chapter settings: page layout, short name, keywords, and any other keys found. */
function FrontFields({ d, set, scene }: { d: Data; set: (k: string, v: unknown) => void; scene: boolean }) {
  const keywords = Array.isArray(d.keywords) ? d.keywords.map(str) : d.keywords ? [str(d.keywords)] : [];
  const layout = layoutOf(d);
  return (
    <>
      {(!scene || layout !== "normal") && (
        <div>
          <span className="mb-1.5 block text-[12.5px] font-medium">Page layout</span>
          <Segmented value={layout} onChange={(v) => set("template", v === "glance" ? "at-a-glance" : v === "credits" ? "credits" : "")} options={LAYOUTS} />
        </div>
      )}
      <Field label="Short name">
        <TextInput value={str(d.short)} placeholder={scene ? "For the scene timeline" : "Optional"} onChange={(e) => set("short", e.target.value)} />
      </Field>
      {layout === "glance" && <Tags label="Keywords" items={keywords} onChange={(v) => set("keywords", v)} />}
      {Object.keys(d)
        .filter((k) => !["template", "keywords", "short"].includes(k))
        .map((k) => (
          <Field key={k} label={k.charAt(0).toUpperCase() + k.slice(1)}>
            <TextInput value={str(d[k])} onChange={(e) => set(k, e.target.value)} />
          </Field>
        ))}
    </>
  );
}

/** A normal chapter's settings as a pop-up. */
export function ChapterSettingsDialog({ open, onClose, text, onChange }: { open: boolean; onClose: () => void; text: string; onChange: (next: string) => void }) {
  const d = readFront(text);
  return (
    <Dialog open={open} title="Chapter settings" subtitle={text.match(/^#\s+(.+)$/m)?.[1].trim()} onClose={onClose} width={520} footer={<Button onClick={onClose}>Done</Button>}>
      {d ? (
        <div className="grid gap-4">
          <FrontFields d={d} set={(k, v) => onChange(setFrontKey(text, k, v))} scene={false} />
        </div>
      ) : (
        <p className="text-[13px] text-muted-foreground">The chapter settings have a typo. Fix them in Code.</p>
      )}
    </Dialog>
  );
}

/**
 * Chapter settings (page layout, short name, keywords) are switched off for now: the top of a normal chapter
 * stays hidden in Visual mode and can still be edited in Code. Set to true to bring the strip, the pop-up and
 * the outline menu item back.
 */
export const CHAPTER_SETTINGS = false;

/** Asks the editor to open Chapter settings. */
export const CHAPTER_SETTINGS_EVENT = "manual:chapter-settings";

/** A normal chapter's settings, as one quiet line at the top; a click opens them. */
class FrontStripWidget extends ReactWidget {
  constructor(readonly text: string) {
    super();
  }
  get key() {
    return "front-strip";
  }
  get className() {
    return "cm-scene-strip";
  }
  eq(o: FrontStripWidget) {
    return o.text === this.text;
  }
  toDOM(view: EditorView) {
    const dom = super.toDOM(view);
    dom.dataset.key = this.key;
    return dom;
  }
  render() {
    return <FrontStrip text={this.text} />;
  }
  get estimatedHeight() {
    return 40;
  }
}

function FrontStrip({ text }: { text: string }) {
  const d = readFront(text + "\n");
  const layout = d ? LAYOUTS.find((l) => l.id === layoutOf(d))!.label : "";
  const bits = d ? [d.template ? layout : "", str(d.short), Array.isArray(d.keywords) ? d.keywords.join(", ") : str(d.keywords)].filter(Boolean) : ["Has a typo"];
  return (
    <button
      type="button"
      onMouseDown={(e) => e.preventDefault()}
      onClick={() => window.dispatchEvent(new CustomEvent(CHAPTER_SETTINGS_EVENT))}
      className="group flex w-full items-center gap-2 rounded-lg border border-border px-2.5 py-1.5 text-left font-sans text-[13px] text-muted-foreground transition-colors hover:bg-muted"
    >
      <Settings2 className="size-3.5 shrink-0 opacity-70" />
      <span className="min-w-0 flex-1 truncate">
        {bits.length ? bits.map((b, i) => (
          <React.Fragment key={i}>
            {i > 0 && <span className="mx-1.5 opacity-50">·</span>}
            <span className="text-foreground">{b}</span>
          </React.Fragment>
        )) : "Chapter settings"}
      </span>
    </button>
  );
}

/** The line under an at-a-glance title, kept as `line:` at the top of the chapter (none hides it). */
class GlanceLineWidget extends ReactWidget {
  constructor(readonly text: string) {
    super();
  }
  get key() {
    return "glance-line";
  }
  get className() {
    return "cm-glance-line";
  }
  eq(o: GlanceLineWidget) {
    return o.text === this.text;
  }
  toDOM(view: EditorView) {
    const dom = super.toDOM(view);
    dom.dataset.key = this.key;
    return dom;
  }
  render(h: Host) {
    return <GlanceLine h={h} />;
  }
  get estimatedHeight() {
    return 36;
  }
}

function GlanceLine({ h }: { h: Host }) {
  const e = useEnv();
  const d = readFront(h.text + "\n") ?? {};
  const own = d.line;
  const hidden = own === false || own === "none";
  const auto = glanceLine(d.keywords, e.table ?? {});
  const set = (v: unknown) => {
    const doc = h.view.state.doc.toString();
    const m = /^---\n[\s\S]*?\n---\n?/.exec(doc);
    if (!m) return;
    const next = setFrontKey(m[0], "line", v);
    h.text = next;
    h.view.dispatch({ changes: { from: 0, to: m[0].length, insert: next }, annotations: Transaction.userEvent.of(CARD_EVENT) });
  };
  if (hidden)
    return (
      <button type="button" onMouseDown={(ev) => ev.preventDefault()} onClick={() => set("")} className="flex items-center gap-1.5 py-1 font-sans text-[12.5px] text-muted-foreground hover:text-foreground">
        <Eye className="size-3.5" /> Show the line under the title
      </button>
    );
  return (
    <div className="group flex items-start gap-1 font-sans">
      <textarea
        aria-label="Line under the title"
        rows={1}
        defaultValue={typeof own === "string" ? own : ""}
        key={typeof own === "string" ? own : ""}
        placeholder={auto || "A line under the title"}
        onBlur={(ev) => set(ev.target.value.trim())}
        onKeyDown={(ev) => ev.key === "Enter" && (ev.preventDefault(), (ev.currentTarget as HTMLTextAreaElement).blur())}
        className="min-w-0 flex-1 resize-none rounded-md bg-transparent px-1.5 py-1 text-[13.5px] italic leading-snug text-foreground outline-none [field-sizing:content] placeholder:text-muted-foreground hover:bg-muted focus:bg-muted"
      />
      <IconButton label="Hide the line" onClick={() => set("none")}>
        <EyeOff />
      </IconButton>
    </div>
  );
}

class HiddenWidget extends WidgetType {
  eq() {
    return true;
  }
  toDOM() {
    const d = document.createElement("div");
    d.style.display = "none";
    return d;
  }
  get estimatedHeight() {
    return 0;
  }
}

/** Keywords as chips: type and press Enter to add, click × to remove. */
function Tags({ label, items, onChange }: { label: string; items: string[]; onChange: (v: string[]) => void }) {
  const [draft, setDraft] = React.useState("");
  const add = () => {
    const t = draft.trim().replace(/,$/, "");
    if (t && !items.includes(t)) onChange([...items, t]);
    setDraft("");
  };
  return (
    <div>
      <span className="mb-1.5 block text-[12.5px] font-medium">{label}</span>
      <div className="flex min-h-8 flex-wrap items-center gap-1.5 rounded-lg border border-input bg-background px-1.5 py-1 focus-within:border-foreground/40 focus-within:ring-2 focus-within:ring-foreground/10">
        {items.map((t) => (
          <span key={t} className="inline-flex h-6 items-center gap-1 rounded-md bg-muted pl-2 pr-0.5 text-[12.5px]">
            {t}
            <button type="button" aria-label={`Remove ${t}`} onClick={() => onChange(items.filter((x) => x !== t))} className="inline-flex size-5 items-center justify-center rounded text-muted-foreground hover:bg-foreground/10 hover:text-foreground">
              <X className="size-3" />
            </button>
          </span>
        ))}
        <input
          value={draft}
          onChange={(e) => (e.target.value.endsWith(",") ? (setDraft(e.target.value), setTimeout(add)) : setDraft(e.target.value))}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add();
            } else if (e.key === "Backspace" && !draft && items.length) onChange(items.slice(0, -1));
          }}
          onBlur={add}
          placeholder={items.length ? "" : "Add a keyword"}
          className="h-6 min-w-24 flex-1 bg-transparent px-1 text-[13px] outline-none placeholder:text-muted-foreground/70"
        />
      </div>
    </div>
  );
}

/* ---------- tables ---------- */

const splitRow = (line: string) => {
  let t = line.trim();
  if (t.startsWith("|")) t = t.slice(1);
  if (t.endsWith("|") && !t.endsWith("\\|")) t = t.slice(0, -1);
  return t.split(/(?<!\\)\|/).map((c) => c.trim());
};

function parseTable(text: string) {
  const lines = text.split("\n");
  const head = splitRow(lines[0]);
  const align = splitRow(lines[1] ?? "");
  const rows = lines.slice(2).map(splitRow);
  const cols = Math.max(head.length, ...rows.map((r) => r.length));
  const pad = (r: string[], fill = "") => [...r, ...Array(Math.max(0, cols - r.length)).fill(fill)].slice(0, cols);
  return { head: pad(head), align: pad(align, "---").map((a) => (/^:?-+:?$/.test(a) ? a : "---")), rows: rows.map((r) => pad(r)) };
}
type TableData = ReturnType<typeof parseTable>;
const writeTable = (t: TableData) => [t.head, t.align, ...t.rows].map((r) => `| ${r.map((c) => c.replace(/\n/g, " ").replace(/(?<!\\)\|/g, "\\|")).join(" | ")} |`).join("\n");

function TableCard({ text, onChange, host }: { text: string; onChange: (t: string) => void; host: Host; wide: boolean }) {
  const t = parseTable(text);
  const set = (next: TableData) => onChange(writeTable(next));
  const cols = t.head.length;
  const setCell = (r: number, c: number, v: string) =>
    set(r < 0 ? { ...t, head: t.head.map((x, i) => (i === c ? v : x)) } : { ...t, rows: t.rows.map((row, i) => (i === r ? row.map((x, j) => (j === c ? v : x)) : row)) });
  const addCol = () => set({ head: [...t.head, ""], align: [...t.align, "---"], rows: t.rows.map((r) => [...r, ""]) });
  const delCol = (c: number) => cols > 1 && set({ head: t.head.filter((_, i) => i !== c), align: t.align.filter((_, i) => i !== c), rows: t.rows.map((r) => r.filter((_, i) => i !== c)) });
  const addRow = () => set({ ...t, rows: [...t.rows, Array(cols).fill("")] });
  const delRow = (r: number) => set({ ...t, rows: t.rows.filter((_, i) => i !== r) });
  const alignOf = (c: number) => (t.align[c].startsWith(":") && t.align[c].endsWith(":") ? "center" : t.align[c].endsWith(":") ? "right" : "left");
  const cell = "w-full resize-none bg-transparent px-2 py-1.5 leading-snug outline-none [field-sizing:content] placeholder:text-muted-foreground/60";
  return (
    <Shell kind="table" host={host}>
      <div className="-m-1 overflow-x-auto p-1">
        <table className="w-full border-collapse text-[13px]">
          <thead>
            <tr className="group/head">
              {t.head.map((h, c) => (
                <th key={c} className="relative border border-border bg-muted p-0 text-left font-semibold">
                  <textarea rows={1} value={h} placeholder="Heading" onChange={(e) => setCell(-1, c, e.target.value)} className={cell} style={{ textAlign: alignOf(c) }} aria-label={`Column ${c + 1} heading`} />
                  {cols > 1 && (
                    <button type="button" aria-label="Delete column" title="Delete column" onClick={() => delCol(c)} className="absolute -top-2.5 right-1 hidden size-5 items-center justify-center rounded-full border border-border bg-background text-muted-foreground shadow-sm hover:text-foreground group-hover/head:inline-flex">
                      <X className="size-3" />
                    </button>
                  )}
                </th>
              ))}
              <th className="w-8 border-0 p-0 pl-1 align-middle">
                <IconButton label="Add column" onClick={addCol}>
                  <Plus />
                </IconButton>
              </th>
            </tr>
          </thead>
          <tbody>
            {t.rows.map((row, r) => (
              <tr key={r} className="group/row">
                {row.map((v, c) => (
                  <td key={c} className="border border-border p-0 align-top focus-within:bg-muted/50">
                    <textarea rows={1} value={v} onChange={(e) => setCell(r, c, e.target.value)} className={cell} style={{ textAlign: alignOf(c) }} aria-label={`Row ${r + 1}, column ${c + 1}`} />
                  </td>
                ))}
                <td className="w-8 border-0 p-0 pl-1 align-middle">
                  <span className="opacity-0 transition-opacity focus-within:opacity-100 group-hover/row:opacity-100">
                    <IconButton label="Delete row" onClick={() => delRow(r)}>
                      <Trash2 />
                    </IconButton>
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Button variant="ghost" onClick={addRow} className="-ml-2 -mt-1 px-2 text-muted-foreground">
        <Plus /> Add row
      </Button>
    </Shell>
  );
}

/* ---------- box headers (:::tip Title) ---------- */

function BoxHead({ kind, text, host }: { kind: string; text: string; host: Host }) {
  const [local, setLocal] = useText(text);
  const m = local.match(/^:::\s*([\w-]+)\s?(.*)$/);
  const title = m?.[2] ?? "";
  const meta = metaOf(kind);
  const Icon = meta.icon;
  const commit = (k: string, t: string) => {
    const next = `:::${k}${t ? " " + t : ""}`;
    setLocal(next);
    write(host, next);
  };
  const hasTitle = kind !== "read-aloud" && kind !== "secrets" && kind !== "rewards";
  const sound = React.useId().replace(/:/g, "");
  return (
    <div className="flex items-center gap-2">
      <Icon className={cn("size-4 shrink-0", kind === "read-aloud" || kind === "handout" ? "text-primary" : "text-muted-foreground")} />
      <span className={cn("shrink-0 text-[11.5px] font-semibold uppercase tracking-[.05em]", kind === "read-aloud" || kind === "handout" ? "text-primary" : "text-muted-foreground")}>{meta.title}</span>
      {hasTitle ? (
        <>
          <input
            value={title}
            onChange={(e) => commit(kind, e.target.value)}
            placeholder={kind === "cue" ? "Pocket Bard scene" : "Title"}
            aria-label={kind === "cue" ? "Pocket Bard scene" : "Title"}
            list={kind === "cue" ? sound : undefined}
            className="h-7 min-w-0 flex-1 rounded-md border border-transparent bg-transparent px-1.5 text-[14px] font-medium text-foreground outline-none placeholder:font-normal placeholder:text-muted-foreground/60 hover:border-border focus:border-foreground/30 focus:bg-background"
          />
          {kind === "cue" && <datalist id={sound}>{SOUNDTRACKS.map((s) => <option key={s} value={s} />)}</datalist>}
        </>
      ) : (
        <span className="flex-1" />
      )}
      <CardMenu
        host={host}
        extra={(close) => (
          <>
            <MenuLabel>Type</MenuLabel>
            {CONTAINER_TYPES.map((k) => {
              const I = metaOf(k).icon;
              return <MenuItem key={k} icon={<I />} label={metaOf(k).title} check={k === kind} onClick={() => (commit(k, title), close())} />;
            })}
            <div className="-mx-1 my-1 h-px bg-border" />
          </>
        )}
      />
    </div>
  );
}

/* ---------- look ---------- */

const cardTheme = EditorView.theme({
  ".cm-card-host": { padding: "6px 20px", fontFamily: "var(--font-inter), system-ui, sans-serif", lineHeight: "1.4", cursor: "default" },
  ".cm-glance-line": { padding: "0 22px 10px", cursor: "default" },
  ".cm-scene-strip": { padding: "2px 20px 10px", fontFamily: "var(--font-inter), system-ui, sans-serif", lineHeight: "1.4", cursor: "default" },
  ".cm-card-host textarea, .cm-card-host input, .cm-box-head input": { cursor: "text" },
  ".cm-card-selected .cm-card, .cm-box-head.cm-card-selected": { outline: "2px solid var(--primary)", outlineOffset: "1px" },
  ".cm-box-head, .cm-box-foot": { margin: "0 20px", backgroundColor: "color-mix(in oklab, var(--muted) 70%, transparent)", fontFamily: "var(--font-inter), system-ui, sans-serif" },
  ".cm-box-head": { padding: "8px 8px 2px 18px", borderTopLeftRadius: "6px", borderTopRightRadius: "6px", marginTop: "6px", lineHeight: "1.4" },
  ".cm-box-foot": { height: "10px", borderBottomLeftRadius: "6px", borderBottomRightRadius: "6px", marginBottom: "6px" },
  ".cm-box-read": { backgroundColor: "color-mix(in oklab, var(--primary) 6%, var(--background))", borderLeft: "3px solid var(--primary)" },
});


/* ---------- the scene's settings, outside the text ---------- */

/** Where a chapter's scene block sits: the YAML between ```scene and its closing fence (first one only). */
export function sceneBlock(text: string) {
  const m = /^```\s*scene\s*\n([\s\S]*?)^```\s*$/m.exec(text);
  if (!m) return null;
  const from = m.index + m[0].indexOf("\n") + 1;
  return { from, to: from + m[1].length, yaml: m[1] };
}


/** The scene's facts as a pop-up form: time, type, map, music, where it leads, scene art. Writes back into the text. */
export function SceneSettingsDialog({ open, onClose, text, onChange }: { open: boolean; onClose: () => void; text: string; onChange: (next: string) => void }) {
  const { maps, slug, scenes } = useEnv();
  const b = sceneBlock(text);
  const front = readFront(text);
  let d: Data | null = null;
  try {
    const v = b ? load(b.yaml) : null;
    d = v && typeof v === "object" && !Array.isArray(v) ? (v as Data) : b ? {} : null;
  } catch {
    d = null;
  }
  const set = (k: string | Data, v?: unknown) => {
    if (!b || !d) return;
    const next: Data = { ...d };
    for (const [key, val] of Object.entries(typeof k === "string" ? { [k]: v } : k)) {
      if (val === "" || val === undefined || (Array.isArray(val) && !val.length)) delete next[key];
      else next[key] = val;
    }
    onChange(text.slice(0, b.from) + yamlOut(next) + "\n" + text.slice(b.to));
  };
  return (
    <Dialog open={open} title="Scene settings" subtitle={text.match(/^#\s+(.+)$/m)?.[1].trim()} onClose={onClose} width={640} footer={<Button onClick={onClose}>Done</Button>}>
      {d ? (
        <div className="grid gap-4">
          <SceneForm d={d} set={set} maps={maps} slug={slug} scenes={scenes} />
          {CHAPTER_SETTINGS && front && (
            <FormGroup title="Chapter">
              <FrontFields d={front} set={(k, v) => onChange(setFrontKey(text, k, v))} scene />
            </FormGroup>
          )}
        </div>
      ) : (
        <p className="text-[13px] text-muted-foreground">{b ? "The scene settings have a typo. Fix them in Code." : "This chapter has no scene settings."}</p>
      )}
    </Dialog>
  );
}
