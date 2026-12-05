"use client";

import * as React from "react";
import { CornerDownLeft, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Kbd } from "./ui";
import { LIB_CATS, MineTag, isMine, lower, matchRank, useLibraryIndex, type LibCat, type SrdEntry } from "./srd-library";

const PER_CAT = 5;

type Row = { key: string; cat: LibCat; e?: SrdEntry; more?: number };

/**
 * Search the whole Library at once (⌘K): every category, SRD and your own entries, grouped by category.
 * Picking an entry opens it; "All N" opens the category with the same search.
 */
export function LibrarySearch({
  open,
  onClose,
  version,
  onPick,
  onAll,
  icon,
  catIcon,
}: {
  open: boolean;
  onClose: () => void;
  version: "2014" | "2024";
  onPick: (cat: LibCat, id: string) => void;
  onAll: (cat: LibCat, q: string) => void;
  icon: (e: SrdEntry) => React.ReactNode;
  catIcon: (cat: LibCat) => React.ReactNode;
}) {
  const index = useLibraryIndex(version, open);
  const [q, setQ] = React.useState("");
  const [active, setActive] = React.useState(0);
  const listRef = React.useRef<HTMLDivElement>(null);
  const input = React.useRef<HTMLInputElement>(null);

  const groups = React.useMemo(() => {
    if (!index || !q.trim()) return [];
    const hits = new Map<LibCat, { e: SrdEntry; r: number }[]>();
    for (const { cat, e } of index) {
      const r = matchRank(e, q);
      if (r === undefined) continue;
      if (!hits.has(cat)) hits.set(cat, []);
      hits.get(cat)!.push({ e, r: r - (isMine(e) ? 0.5 : 0) });
    }
    return LIB_CATS.filter((c) => hits.has(c.id))
      .map((c) => {
        const list = hits.get(c.id)!.sort((a, b) => a.r - b.r || a.e.name.localeCompare(b.e.name));
        return { cat: c.id, label: c.label, best: list[0].r, rows: list.slice(0, PER_CAT).map((x) => x.e), total: list.length };
      })
      .sort((a, b) => Math.floor(a.best) - Math.floor(b.best));
  }, [index, q]);

  const rows: Row[] = groups.flatMap((g) => [
    ...g.rows.map((e) => ({ key: `${g.cat}:${e.id}`, cat: g.cat, e })),
    ...(g.total > PER_CAT ? [{ key: `${g.cat}:more`, cat: g.cat, more: g.total }] : []),
  ]);
  const at = Math.min(active, Math.max(rows.length - 1, 0));

  React.useEffect(() => {
    if (!open) return;
    const before = document.activeElement as HTMLElement | null;
    input.current?.focus();
    input.current?.select();
    return () => before?.focus?.();
  }, [open]);
  React.useEffect(() => {
    listRef.current?.querySelector('[data-active="true"]')?.scrollIntoView({ block: "nearest" });
  }, [at]);

  if (!open) return null;
  const choose = (r: Row | undefined) => {
    if (!r) return;
    if (r.e) onPick(r.cat, r.e.id);
    else onAll(r.cat, q);
    onClose();
  };
  const onKey = (ev: React.KeyboardEvent) => {
    const len = Math.max(rows.length, 1);
    if (ev.key === "ArrowDown") setActive((at + 1) % len);
    else if (ev.key === "ArrowUp") setActive((at - 1 + len) % len);
    else if (ev.key === "Enter") choose(rows[at]);
    else if (ev.key === "Escape") onClose();
    else return;
    ev.preventDefault();
  };

  let n = -1;
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/30 sm:p-4 sm:pt-[10vh]" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label="Search the Library" className="flex h-dvh w-full flex-col bg-popover text-popover-foreground sm:h-auto sm:max-h-[70vh] sm:max-w-[600px] sm:rounded-lg sm:border sm:border-border sm:shadow-[0_24px_64px_-16px_rgb(0_0_0/0.45)]">
        <div className="flex shrink-0 items-center gap-2.5 border-b border-border px-4">
          <Search className="size-4 shrink-0 text-muted-foreground" />
          <input
            ref={input}
            value={q}
            onChange={(e) => (setQ(e.target.value), setActive(0))}
            onKeyDown={onKey}
            placeholder="Search the Library"
            role="combobox"
            aria-expanded={rows.length > 0}
            aria-controls="lib-search-list"
            aria-activedescendant={rows[at] ? `ls-${rows[at].key}` : undefined}
            className="h-12 min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-muted-foreground"
          />
          <button type="button" onClick={onClose} aria-label="Close" className="grid size-7 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground">
            <X className="size-4" />
          </button>
        </div>
        <div ref={listRef} id="lib-search-list" role="listbox" className="min-h-0 flex-1 overflow-y-auto p-1.5">
          {!q.trim() ? (
            <p className="px-3 py-6 text-center text-[13px] text-muted-foreground">Creatures, spells, items, rules and your own entries.</p>
          ) : !index ? (
            <p className="px-3 py-6 text-center text-[13px] text-muted-foreground">Loading…</p>
          ) : !rows.length ? (
            <p className="px-3 py-6 text-center text-[13px] text-muted-foreground">Nothing matches.</p>
          ) : (
            groups.map((g) => (
              <div key={g.cat} role="group" aria-label={g.label} className="mb-1">
                <p className="px-2.5 pb-1 pt-2 text-[11.5px] font-medium uppercase tracking-wide text-muted-foreground">{g.label}</p>
                {rows
                  .filter((r) => r.cat === g.cat)
                  .map((r) => {
                    n++;
                    const i = n;
                    const on = i === at;
                    return (
                      <button
                        key={r.key}
                        id={`ls-${r.key}`}
                        type="button"
                        role="option"
                        aria-selected={on}
                        data-active={on}
                        onMouseMove={() => i !== at && setActive(i)}
                        onClick={() => choose(r)}
                        className={cn("flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left", on && "bg-muted")}
                      >
                        {r.e ? (
                          <>
                            {icon(r.e)}
                            <span className="flex min-w-0 flex-1 flex-col">
                              <span className="flex items-center gap-1.5">
                                <span className="truncate text-[14px] font-medium">{r.e.name}</span>
                                {isMine(r.e) && <MineTag />}
                              </span>
                              {r.e.meta && <span className="truncate text-[12px] text-muted-foreground">{r.e.meta}</span>}
                            </span>
                          </>
                        ) : (
                          <>
                            <span className="grid size-5 shrink-0 place-items-center text-muted-foreground">{catIcon(r.cat)}</span>
                            <span className="flex-1 text-[13px] text-muted-foreground">
                              All {r.more} {lower(g.label)}
                            </span>
                          </>
                        )}
                        {on && <CornerDownLeft className="size-3.5 shrink-0 text-muted-foreground" />}
                      </button>
                    );
                  })}
              </div>
            ))
          )}
        </div>
        <div className="hidden shrink-0 items-center gap-3 border-t border-border px-4 py-2 text-[12px] text-muted-foreground sm:flex">
          <span className="flex items-center gap-1">
            <Kbd>↑</Kbd>
            <Kbd>↓</Kbd> Move
          </span>
          <span className="flex items-center gap-1">
            <Kbd>↵</Kbd> Open
          </span>
          <span className="flex items-center gap-1">
            <Kbd>Esc</Kbd> Close
          </span>
        </div>
      </div>
    </div>
  );
}
