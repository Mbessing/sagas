"use client";

import * as React from "react";
import { createRoot, type Root } from "react-dom/client";
import type { EditorView, Panel, ViewUpdate } from "@codemirror/view";
import { SearchQuery, closeSearchPanel, findNext, findPrevious, getSearchQuery, replaceAll, replaceNext, search, setSearchQuery } from "@codemirror/search";
import { CaseSensitive, ChevronDown, ChevronRight, ChevronUp, Regex, Replace, ReplaceAll, WholeWord, X } from "lucide-react";
import { IconButton } from "./ui";
import { cn } from "@/lib/utils";

const MAX_COUNT = 999;

/** "3 of 12": how many matches there are, and which one the selection is on. */
function countMatches(view: EditorView, q: SearchQuery) {
  if (!q.search || !q.valid) return { total: 0, at: 0 };
  const sel = view.state.selection.main;
  const cur = q.getCursor(view.state);
  let total = 0;
  let at = 0;
  for (let m = cur.next(); !m.done && total < MAX_COUNT; m = cur.next()) {
    total++;
    if (m.value.from === sel.from && m.value.to === sel.to) at = total;
  }
  return { total, at };
}

/** A small toggle that sits inside the Find box (match case, whole word, pattern). */
function Toggle({ on, label, onClick, children }: { on: boolean; label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <IconButton label={label} active={on} className="size-7 [&_svg]:size-4" onClick={onClick} aria-pressed={on}>
      {children}
    </IconButton>
  );
}

function FindBar({ view, tick }: { view: EditorView; tick: number }) {
  const q = getSearchQuery(view.state);
  const [showReplace, setShowReplace] = React.useState(!!q.replace);
  // The boxes keep their own text so typing never waits for the editor to update.
  const [text, setText] = React.useState(q.search);
  const [rep, setRep] = React.useState(q.replace);
  const find = React.useRef<HTMLInputElement>(null);
  const { total, at } = React.useMemo(() => countMatches(view, q), [view, q, tick]); // eslint-disable-line react-hooks/exhaustive-deps

  const set = (patch: Partial<{ search: string; replace: string; caseSensitive: boolean; wholeWord: boolean; regexp: boolean }>) =>
    view.dispatch({
      effects: setSearchQuery.of(
        new SearchQuery({ search: text, replace: rep, caseSensitive: q.caseSensitive, wholeWord: q.wholeWord, regexp: q.regexp, ...patch }),
      ),
    });

  React.useEffect(() => {
    find.current?.focus();
    find.current?.select();
  }, []);

  const keys = (e: React.KeyboardEvent, onEnter: () => void) => {
    if (e.key === "Escape") {
      e.preventDefault();
      closeSearchPanel(view);
      view.focus();
    } else if (e.key === "Enter") {
      e.preventDefault();
      onEnter();
    }
  };
  const box = "flex h-8 min-w-0 flex-1 items-center rounded-lg border border-border bg-background pl-2.5 pr-0.5 focus-within:border-foreground/40";
  const input = "h-full w-0 min-w-0 flex-1 bg-transparent text-[13px] outline-none placeholder:text-muted-foreground";

  return (
    <div className="grid min-w-0 gap-1.5 border-b border-border bg-muted/40 px-2 py-1.5 font-sans text-foreground">
      <div className="flex flex-wrap items-center gap-1">
        <div className="flex min-w-0 flex-[1_1_240px] items-center gap-1">
        <IconButton label={showReplace ? "Hide replace" : "Replace"} onClick={() => setShowReplace((s) => !s)}>
          {showReplace ? <ChevronDown /> : <ChevronRight />}
        </IconButton>
        <label className={box}>
          <input
            ref={find}
            main-field="true"
            value={text}
            placeholder="Find"
            aria-label="Find"
            onChange={(e) => (setText(e.target.value), set({ search: e.target.value }))}
            onKeyDown={(e) => keys(e, () => (e.shiftKey ? findPrevious(view) : findNext(view)))}
            className={input}
          />
          <span className={cn("shrink-0 px-1.5 text-[12px] tabular-nums", q.search && !total ? "text-primary" : "text-muted-foreground")}>
            {q.search ? (total ? `${at || "–"} of ${total}${total >= MAX_COUNT ? "+" : ""}` : q.valid ? "No results" : "Bad pattern") : ""}
          </span>
          <Toggle on={q.caseSensitive} label="Match case" onClick={() => set({ caseSensitive: !q.caseSensitive })}>
            <CaseSensitive />
          </Toggle>
          <Toggle on={q.wholeWord} label="Whole word" onClick={() => set({ wholeWord: !q.wholeWord })}>
            <WholeWord />
          </Toggle>
          <Toggle on={q.regexp} label="Pattern (regex)" onClick={() => set({ regexp: !q.regexp })}>
            <Regex />
          </Toggle>
        </label>
        </div>
        <div className="ml-auto flex items-center">
        <IconButton label="Previous" shortcut="⇧ Enter" disabled={!total} onClick={() => findPrevious(view)}>
          <ChevronUp />
        </IconButton>
        <IconButton label="Next" shortcut="Enter" disabled={!total} onClick={() => findNext(view)}>
          <ChevronDown />
        </IconButton>
        <IconButton label="Close" shortcut="Esc" onClick={() => (closeSearchPanel(view), view.focus())}>
          <X />
        </IconButton>
        </div>
      </div>
      {showReplace && (
        <div className="flex items-center gap-1 pl-9">
          <label className={box}>
            <input
              value={rep}
              placeholder="Replace with"
              aria-label="Replace with"
              onChange={(e) => (setRep(e.target.value), set({ replace: e.target.value }))}
              onKeyDown={(e) => keys(e, () => replaceNext(view))}
              className={input}
            />
          </label>
          <IconButton label="Replace" shortcut="Enter" disabled={!total} onClick={() => replaceNext(view)}>
            <Replace />
          </IconButton>
          <IconButton label="Replace all" disabled={!total} onClick={() => replaceAll(view)}>
            <ReplaceAll />
          </IconButton>
          <span className="w-8 shrink-0" />
        </div>
      )}
    </div>
  );
}

/** CodeMirror's search, with our own Find and replace bar at the top of the editor instead of its plain panel. */
export const findBar = search({
  top: true,
  createPanel(view): Panel {
    const dom = document.createElement("div");
    let root: Root | null = createRoot(dom);
    let tick = 0;
    const render = () => root?.render(<FindBar view={view} tick={tick} />);
    return {
      dom,
      top: true,
      mount: render,
      update(u: ViewUpdate) {
        if (u.docChanged || u.selectionSet || u.transactions.some((tr) => tr.effects.some((e) => e.is(setSearchQuery)))) {
          tick++;
          render();
        }
      },
      destroy() {
        const r = root;
        root = null;
        // Unmount after CodeMirror is done with the panel, not during its update.
        setTimeout(() => r?.unmount(), 0);
      },
    };
  },
});
