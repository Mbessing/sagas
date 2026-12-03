"use client";

import * as React from "react";
import { dump } from "js-yaml";
import { Search, X } from "lucide-react";
import { Segmented } from "./ui";

/**
 * The SRD library: every SRD monster, spell, magic item and condition, searchable and ready to insert as
 * a block. The data is plain JSON in public/srd/<2014|2024>/ (made by scripts/srd-import.py) and loads
 * only when the library opens. Inserted blocks carry "source: SRD 5.x", which adds the CC-BY
 * attribution to the end of the manual.
 */
type Entry = { id: string; name: string; meta: string; kind: "statblock" | "spell" | "item" | "rule"; data: Record<string, unknown> };
type Category = "monsters" | "spells" | "items" | "conditions";
type Version = "2014" | "2024";

const CATS: { id: Category; label: string }[] = [
  { id: "monsters", label: "Monsters" },
  { id: "spells", label: "Spells" },
  { id: "items", label: "Magic items" },
  { id: "conditions", label: "Conditions" },
];
const VERSION_KEY = "sagas-srd-version";
const cache = new Map<string, Promise<Entry[]>>();
const load = (v: Version, c: Category) => {
  const key = `${v}/${c}`;
  if (!cache.has(key)) cache.set(key, fetch(`/srd/${key}.json`).then((r) => (r.ok ? r.json() : [])));
  return cache.get(key)!;
};

/** The block text for an entry, in the same shape as a block written by hand. */
export function srdBlock(e: Entry) {
  if (e.kind === "rule") {
    const { name, text, source } = e.data as { name: string; text: string; source: string };
    return `:::rule ${name}\n${text}\n<!-- ${source} -->\n:::\n`;
  }
  return "```" + e.kind + "\n" + dump(e.data, { lineWidth: -1, noRefs: true }).trimEnd() + "\n```\n";
}

const crValue = (meta: string) => {
  const m = meta.match(/^CR ([\d/]+)/);
  if (!m) return 0;
  const [a, b] = m[1].split("/").map(Number);
  return b ? a / b : a;
};

export function SrdLibrary({ open, onClose, onInsert }: { open: boolean; onClose: () => void; onInsert: (text: string) => void }) {
  const [cat, setCat] = React.useState<Category>("monsters");
  const [version, setVersion] = React.useState<Version>("2014");
  const [q, setQ] = React.useState("");
  const [rows, setRows] = React.useState<Entry[] | null>(null);
  const [sel, setSel] = React.useState(0);
  const list = React.useRef<HTMLUListElement>(null);

  React.useEffect(() => {
    try {
      if (localStorage.getItem(VERSION_KEY) === "2024") setVersion("2024"); // eslint-disable-line react-hooks/set-state-in-effect
    } catch {}
  }, []);

  React.useEffect(() => {
    if (!open) return;
    let live = true;
    load(version, cat).then((r) => live && setRows(r));
    return () => {
      live = false;
      setRows(null);
    };
  }, [open, version, cat]);

  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = (rows ?? [])
    .filter((e) => words.every((w) => `${e.name} ${e.meta}`.toLowerCase().includes(w)))
    .sort((a, b) => {
      if (!q) return cat === "monsters" ? crValue(a.meta) - crValue(b.meta) || a.name.localeCompare(b.name) : 0;
      // Exact name first, then names that start with the search, then the rest.
      const rank = (e: Entry) => (e.name.toLowerCase() === q.trim().toLowerCase() ? 0 : e.name.toLowerCase().startsWith(q.trim().toLowerCase()) ? 1 : 2);
      return rank(a) - rank(b) || a.name.localeCompare(b.name);
    })
    .slice(0, 200);

  const pick = (e?: Entry) => {
    if (!e) return;
    onInsert(srdBlock(e));
    onClose();
  };

  React.useEffect(() => {
    list.current?.querySelector(`[data-i="${sel}"]`)?.scrollIntoView({ block: "nearest" });
  }, [sel]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/30 p-4 pt-[10vh]" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div
        role="dialog"
        aria-label="SRD library"
        className="flex max-h-[75vh] w-full max-w-2xl flex-col overflow-hidden rounded-lg border border-border bg-popover text-popover-foreground shadow-[0_24px_64px_-16px_rgb(0_0_0/0.45)]"
        onKeyDown={(e) => {
          if (e.key === "Escape") onClose();
          else if (e.key === "ArrowDown") {
            e.preventDefault();
            setSel((i) => Math.min(i + 1, shown.length - 1));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setSel((i) => Math.max(i - 1, 0));
          } else if (e.key === "Enter") {
            e.preventDefault();
            pick(shown[sel]);
          }
        }}
      >
        <div className="flex items-center gap-2 border-b border-border px-3">
          <Search className="size-4 shrink-0 text-muted-foreground" />
          <input
            autoFocus
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setSel(0);
            }}
            placeholder={`Search ${CATS.find((c) => c.id === cat)!.label.toLowerCase()}`}
            className="h-12 min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-muted-foreground"
          />
          <button type="button" onClick={onClose} aria-label="Close" className="grid size-8 place-items-center rounded-lg text-muted-foreground hover:bg-muted">
            <X className="size-4" />
          </button>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-3 py-2">
          <Segmented value={cat} onChange={(c) => {
              setCat(c);
              setSel(0);
            }} options={CATS} />
          <Segmented
            value={version}
            onChange={(v) => {
              setVersion(v);
              setSel(0);
              try {
                localStorage.setItem(VERSION_KEY, v);
              } catch {}
            }}
            options={[
              { id: "2014", label: "2014 rules", tip: "SRD 5.1" },
              { id: "2024", label: "2024 rules", tip: "SRD 5.2" },
            ]}
          />
        </div>
        <ul ref={list} className="min-h-40 flex-1 overflow-y-auto p-1">
          {rows === null && <li className="px-3 py-6 text-[13px] text-muted-foreground">Loading…</li>}
          {rows !== null && !shown.length && <li className="px-3 py-6 text-[13px] text-muted-foreground">Nothing matches “{q}”.</li>}
          {shown.map((e, i) => (
            <li key={e.id} data-i={i}>
              <button
                type="button"
                onMouseEnter={() => setSel(i)}
                onClick={() => pick(e)}
                className={`flex w-full items-baseline gap-3 rounded-md px-3 py-2 text-left ${i === sel ? "bg-muted" : ""}`}
              >
                <span className="text-[14px] font-medium">{e.name}</span>
                <span className="ml-auto truncate text-[12.5px] text-muted-foreground">{e.meta}</span>
              </button>
            </li>
          ))}
        </ul>
        <p className="border-t border-border px-3 py-2 text-[11.5px] text-muted-foreground">
          From the System Reference Document ({version === "2014" ? "SRD 5.1" : "SRD 5.2"}), CC-BY 4.0. The credit is added to the end of the manual for you.
        </p>
      </div>
    </div>
  );
}
