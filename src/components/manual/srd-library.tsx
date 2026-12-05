"use client";

import * as React from "react";
import { dump } from "js-yaml";
import Link from "next/link";
import { Check, ChevronLeft, Lock, Plus, Search, X } from "lucide-react";
import { Button, IconButton, Segmented } from "./ui";
import { cn } from "@/lib/utils";
import { LIBRARY_KINDS, useLibrary, type LibraryEntry, type LibraryKind } from "@/lib/manual/library";

/**
 * The SRD library: every SRD monster, spell, magic item and condition, searchable and ready to insert as
 * a block. The data is plain JSON in public/srd/<2014|2024>/ (made by scripts/srd-import.py) and loads
 * only when the library opens. Inserted blocks carry "source: SRD 5.x", which adds the CC-BY
 * attribution to the end of the manual.
 */
export type SrdEntry = Entry;
type Entry = { id: string; name: string; meta: string; kind: "statblock" | "spell" | "item" | "rule" | "npc"; data: Record<string, unknown> };
export type SrdCategory = Category;
type Category = "monsters" | "spells" | "items" | "conditions";
type Version = "2014" | "2024";
/** Where entries come from: the SRD, or the author's own private library. */
type Source = "srd" | "library";
/** The library kind that matches an SRD category (conditions have none). */
export const LIBRARY_OF: Partial<Record<Category, LibraryKind>> = { monsters: "statblock", spells: "spell", items: "item" };
const asEntry = (e: LibraryEntry): Entry => ({ id: `lib-${e.id}`, name: e.name, meta: e.meta, kind: e.kind, data: e.data });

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

/** Entries that match every search word; best name matches first (monsters by CR when not searching). */
function filterRows(rows: Entry[] | null, q: string, cat: Category) {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const t = q.trim().toLowerCase();
  const rank = (e: Entry) => (e.name.toLowerCase() === t ? 0 : e.name.toLowerCase().startsWith(t) ? 1 : 2);
  return (rows ?? [])
    .filter((e) => words.every((w) => `${e.name} ${e.meta}`.toLowerCase().includes(w)))
    .sort((a, b) => (!t ? (cat === "monsters" ? crValue(a.meta) - crValue(b.meta) || a.name.localeCompare(b.name) : 0) : rank(a) - rank(b) || a.name.localeCompare(b.name)))
    .slice(0, 400);
}

const crValue = (meta: string) => {
  const m = meta.match(/^CR ([\d/]+)/);
  if (!m) return 0;
  const [a, b] = m[1].split("/").map(Number);
  return b ? a / b : a;
};

/** **bold** and *italic* inside SRD text, nothing else. */
function Inline({ text }: { text: string }) {
  return (
    <>
      {text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g).map((part, i) =>
        part.startsWith("**") ? <strong key={i}>{part.slice(2, -2)}</strong> : part.startsWith("*") && part.length > 2 ? <em key={i}>{part.slice(1, -1)}</em> : part,
      )}
    </>
  );
}

/** Paragraphs, bullet lines and simple | tables from the SRD text. */
function Prose({ text, lead }: { text: string; lead?: React.ReactNode }) {
  const blocks = text.split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);
  return (
    <>
      {blocks.map((b, i) => {
        const lines = b.split("\n").map((l) => l.trim()).filter(Boolean);
        if (lines.every((l) => l.startsWith("|"))) {
          const rows = lines.filter((l) => !/^\|[\s|:-]+\|$/.test(l)).map((l) => l.replace(/^\||\|$/g, "").split("|").map((c) => c.trim()));
          return (
            <table key={i} className="my-2 w-full border-collapse text-[13px]">
              <tbody>
                {rows.map((r, k) => (
                  <tr key={k} className={k ? "border-t border-border" : "font-semibold"}>
                    {r.map((c, m) => (
                      <td key={m} className="py-1 pr-3 align-top"><Inline text={c} /></td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          );
        }
        return (
          <p key={i} className="my-2 whitespace-pre-line">
            {i === 0 && lead}
            <Inline text={b} />
          </p>
        );
      })}
    </>
  );
}

const mod = (n: number) => (n >= 10 ? "+" : "") + Math.floor((n - 10) / 2);

/** A full SRD entry to read, before (or without) inserting it. */
export function SrdEntryView({ e }: { e: Entry }) {
  const d = e.data as Record<string, unknown>;
  const s = (k: string) => (d[k] === undefined ? "" : String(d[k]));
  const line = (label: string, k: string) => (s(k) ? <p className="my-0.5"><strong>{label}</strong> {s(k)}</p> : null);
  const named = (title: string, k: string) => {
    const list = d[k] as { name: string; text: string }[] | undefined;
    if (!list?.length) return null;
    return (
      <section className="mt-4">
        {title && <h3 className="mb-1 border-b border-primary/40 pb-0.5 text-[13px] font-semibold uppercase tracking-wide text-primary">{title}</h3>}
        {list.map((a) => (
          <div key={a.name}>
            <Prose text={a.text} lead={<><strong className="italic">{a.name}.</strong> </>} />
          </div>
        ))}
      </section>
    );
  };
  return (
    <article className="text-[14px] leading-relaxed [&_p:first-child]:mt-0">
      <h2 className="text-[20px] font-semibold leading-tight">{e.name}</h2>
      {e.kind === "statblock" && (
        <>
          <p className="mb-3 italic text-muted-foreground">{[s("size"), s("type")].filter(Boolean).join(" ")}{s("alignment") ? `, ${s("alignment")}` : ""}</p>
          {line("Armor Class", "ac")}
          {line("Hit Points", "hp")}
          {line("Speed", "speed")}
          <div className="my-3 grid grid-cols-6 rounded-md border border-border text-center text-[12.5px]">
            {["str", "dex", "con", "int", "wis", "cha"].map((k) => (
              <div key={k} className="py-1.5">
                <div className="font-semibold uppercase">{k}</div>
                <div>{s(k)} ({mod(Number(d[k]))})</div>
              </div>
            ))}
          </div>
          {line("Saving Throws", "saves")}
          {line("Skills", "skills")}
          {line("Vulnerabilities", "vulnerabilities")}
          {line("Resistances", "resistances")}
          {line("Immunities", "immunities")}
          {line("Condition Immunities", "conditions")}
          {line("Senses", "senses")}
          {line("Languages", "languages")}
          {line("Challenge", "cr")}
          {named("", "traits")}
          {named("Actions", "actions")}
          {named("Bonus actions", "bonus")}
          {named("Reactions", "reactions")}
          {named("Legendary actions", "legendary")}
        </>
      )}
      {e.kind === "spell" && (
        <>
          <p className="mb-3 italic text-muted-foreground">{s("level")}</p>
          {line("Casting time", "casting")}
          {line("Range", "range")}
          {line("Components", "components")}
          {line("Duration", "duration")}
          <div className="mt-3"><Prose text={s("text")} /></div>
          {s("higher") && <Prose text={s("higher")} lead={<><strong className="italic">At higher levels.</strong> </>} />}
        </>
      )}
      {e.kind === "item" && (
        <>
          <p className="mb-3 italic text-muted-foreground">
            {[s("type"), s("rarity"), d.attunement ? (typeof d.attunement === "string" ? `requires attunement ${d.attunement}` : "requires attunement") : ""].filter(Boolean).join(", ")}
          </p>
          <Prose text={s("text")} />
        </>
      )}
      {e.kind === "rule" && <div className="mt-3"><Prose text={s("text")} /></div>}
      {e.kind === "npc" && (
        <>
          {s("role") && <p className="mb-3 italic text-muted-foreground">{s("role")}</p>}
          {line("Look", "look")}
          {line("Stats", "stats")}
          {line("Wants", "wants")}
          {line("Voice", "voice")}
          {line("Secret", "secret")}
        </>
      )}
      {e.id.startsWith("lib-") ? (
        <p className="mt-6 flex items-center gap-1 text-[11.5px] text-muted-foreground"><Lock className="size-3" /> My library{s("source") && ` · from ${s("source")}`}</p>
      ) : (
        <p className="mt-6 text-[11.5px] text-muted-foreground">{s("source")} · CC-BY 4.0</p>
      )}
    </article>
  );
}

/**
 * The whole SRD as a reference: search on the left, the full entry on the right. With onInsert, the
 * entry can go into the manual as a block (Enter, double-click or the Insert button).
 */
export function SrdBrowser({
  onInsert,
  onClose,
  autoFocus = true,
  panel = false,
}: {
  onInsert?: (text: string) => void;
  onClose?: () => void;
  autoFocus?: boolean;
  /** A narrow side panel: list above the entry, and it stays open after Insert. */
  panel?: boolean;
}) {
  const [cat, setCat] = React.useState<Category>("monsters");
  const [version, setVersion] = React.useState<Version>("2014");
  const [q, setQ] = React.useState("");
  const [rows, setRows] = React.useState<Entry[] | null>(null);
  const [sel, setSel] = React.useState(0);
  const list = React.useRef<HTMLUListElement>(null);
  const detail = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    try {
      if (localStorage.getItem(VERSION_KEY) === "2024") setVersion("2024"); // eslint-disable-line react-hooks/set-state-in-effect
    } catch {}
  }, []);

  React.useEffect(() => {
    let live = true;
    load(version, cat).then((r) => live && setRows(r));
    return () => {
      live = false;
      setRows(null);
    };
  }, [version, cat]);

  const shown = filterRows(rows, q, cat);
  const current = shown[Math.min(sel, shown.length - 1)];

  const insert = (e?: Entry) => {
    if (!e || !onInsert) return;
    onInsert(srdBlock(e));
    if (!panel) onClose?.();
  };

  React.useEffect(() => {
    list.current?.querySelector(`[data-i="${sel}"]`)?.scrollIntoView({ block: "nearest" });
    detail.current?.scrollTo({ top: 0 });
  }, [sel, cat, version]);

  return (
    <div
      className="flex min-h-0 flex-1 flex-col"
      onKeyDown={(e) => {
        if (e.key === "Escape") onClose?.();
        else if (e.key === "ArrowDown") {
          e.preventDefault();
          setSel((i) => Math.min(i + 1, shown.length - 1));
        } else if (e.key === "ArrowUp") {
          e.preventDefault();
          setSel((i) => Math.max(i - 1, 0));
        } else if (e.key === "Enter" && onInsert) {
          e.preventDefault();
          insert(current);
        }
      }}
    >
      <div className="flex items-center gap-2 border-b border-border px-3">
        <Search className="size-4 shrink-0 text-muted-foreground" />
        <input
          autoFocus={autoFocus}
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setSel(0);
          }}
          placeholder={`Search ${CATS.find((c) => c.id === cat)!.label.toLowerCase()}`}
          className={cn("min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted-foreground", panel ? "h-10 text-[14px]" : "h-12 text-[15px]")}
        />
        {onClose && (
          <button type="button" onClick={onClose} aria-label="Close" className="grid size-8 place-items-center rounded-lg text-muted-foreground hover:bg-muted">
            <X className="size-4" />
          </button>
        )}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-3 py-2">
        <Segmented
          value={cat}
          onChange={(c) => {
            setCat(c);
            setSel(0);
          }}
          options={CATS}
        />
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
      <div className={cn("flex min-h-0 flex-1", panel && "flex-col")}>
        <ul ref={list} className={cn("min-h-40 shrink-0 overflow-y-auto p-1", panel ? "h-[38%] border-b border-border" : "w-[42%] min-w-[220px] border-r border-border")}>
          {rows === null && <li className="px-3 py-6 text-[13px] text-muted-foreground">Loading…</li>}
          {rows !== null && !shown.length && <li className="px-3 py-6 text-[13px] text-muted-foreground">Nothing matches “{q}”.</li>}
          {shown.map((e, i) => (
            <li key={e.id} data-i={i}>
              <button
                type="button"
                onClick={() => setSel(i)}
                onDoubleClick={() => insert(e)}
                className={`flex w-full flex-col rounded-md px-3 py-1.5 text-left ${e === current ? "bg-muted" : "hover:bg-muted/60"}`}
              >
                <span className="text-[14px] font-medium">{e.name}</span>
                <span className="truncate text-[12px] text-muted-foreground">{e.meta}</span>
              </button>
            </li>
          ))}
        </ul>
        <div className="flex min-w-0 flex-1 flex-col">
          <div ref={detail} className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
            {current ? <SrdEntryView e={current} /> : null}
          </div>
          {onInsert && current && (
            <div className="flex items-center justify-end gap-2 border-t border-border px-3 py-2">
              {!panel && <span className="mr-auto text-[11.5px] text-muted-foreground">The SRD credit is added to the end of the manual for you.</span>}
              <Button variant="primary" onClick={() => insert(current)}>
                <Plus /> Insert
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * The SRD reference as a drawer beside the pages: search and browse a list, open an entry to read it in
 * full, and insert it at the cursor. Insert is on every row (on hover) and on the open entry.
 */
export function SrdPanel({ onInsert, onClose, source: initialSource = "srd" }: { onInsert: (text: string) => void; onClose: () => void; source?: Source }) {
  const [source, setSource] = React.useState<Source>(initialSource);
  React.useEffect(() => setSource(initialSource), [initialSource]); // eslint-disable-line react-hooks/set-state-in-effect
  const library = useLibrary();
  const [libKind, setLibKind] = React.useState<LibraryKind>("statblock");
  const [cat, setCat] = React.useState<Category>("monsters");
  const [version, setVersion] = React.useState<Version>("2014");
  const [q, setQ] = React.useState("");
  const [rows, setRows] = React.useState<Entry[] | null>(null);
  const [sel, setSel] = React.useState(0);
  const [open, setOpen] = React.useState<Entry | null>(null);
  const [done, setDone] = React.useState<string | null>(null);
  const list = React.useRef<HTMLUListElement>(null);
  const search = React.useRef<HTMLInputElement>(null);
  const listTop = React.useRef(0);

  React.useEffect(() => setVersion(readVersion()), []); // eslint-disable-line react-hooks/set-state-in-effect
  React.useEffect(() => {
    let live = true;
    load(version, cat).then((r) => live && setRows(r));
    return () => {
      live = false;
      setRows(null);
    };
  }, [version, cat]);
  React.useEffect(() => {
    if (!done) return;
    const t = setTimeout(() => setDone(null), 1400);
    return () => clearTimeout(t);
  }, [done]);

  const mine = source === "library";
  const shown = mine
    ? filterRows(library.filter((e) => e.kind === libKind).map(asEntry), q, "spells").sort((a, b) => (q.trim() ? 0 : a.name.localeCompare(b.name)))
    : filterRows(rows, q, cat);
  const catLabel = mine ? LIBRARY_KINDS.find((c) => c.id === libKind)!.label : CATS.find((c) => c.id === cat)!.label;
  const insert = (e: Entry) => {
    onInsert(srdBlock(e));
    setDone(e.id);
  };
  const show = (e: Entry) => {
    listTop.current = list.current?.scrollTop ?? 0;
    setOpen(e);
  };
  const back = () => {
    setOpen(null);
    requestAnimationFrame(() => {
      if (list.current) list.current.scrollTop = listTop.current;
      search.current?.focus();
    });
  };
  React.useEffect(() => {
    list.current?.querySelector(`[data-i="${sel}"]`)?.scrollIntoView({ block: "nearest" });
  }, [sel]);

  const insertButton = (e: Entry, primary: boolean) => {
    const ok = done === e.id;
    return (
      <Button variant={primary ? "primary" : "outline"} className={cn(!primary && "h-7 px-2 text-[12.5px]")} onClick={(ev) => (ev.stopPropagation(), insert(e))}>
        {ok ? <Check /> : <Plus />} {ok ? "Inserted" : "Insert"}
      </Button>
    );
  };

  return (
    <div
      className="flex min-h-0 flex-1 flex-col"
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.preventDefault();
          if (open) back();
          else onClose();
        } else if (open) {
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) insert(open);
        } else if (e.key === "ArrowDown") {
          e.preventDefault();
          setSel((i) => Math.min(i + 1, shown.length - 1));
        } else if (e.key === "ArrowUp") {
          e.preventDefault();
          setSel((i) => Math.max(i - 1, 0));
        } else if (e.key === "Enter" && shown[sel]) {
          e.preventDefault();
          if (e.metaKey || e.ctrlKey) insert(shown[sel]);
          else show(shown[sel]);
        }
      }}
    >
      {open ? (
        <>
          <div className="flex h-11 shrink-0 items-center gap-1 border-b border-border px-1.5">
            <Button variant="ghost" className="px-2" onClick={back}>
              <ChevronLeft /> {catLabel}
            </Button>
            <div className="ml-auto flex items-center gap-1">
              {insertButton(open, true)}
              <IconButton label="Close" onClick={onClose}>
                <X />
              </IconButton>
            </div>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
            <SrdEntryView e={open} />
          </div>
          <p className="shrink-0 border-t border-border px-4 py-2 text-[12px] text-muted-foreground">{mine ? "Goes in at the cursor as a copy." : "Goes in at the cursor. The SRD credit is added to the end of the manual."}</p>
        </>
      ) : (
        <>
          <div className="flex h-11 shrink-0 items-center gap-2 border-b border-border pl-3 pr-1.5">
            <Search className="size-4 shrink-0 text-muted-foreground" />
            <input
              ref={search}
              autoFocus
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setSel(0);
              }}
              placeholder={`Search ${catLabel.toLowerCase()}`}
              aria-label={mine ? "Search My library" : "Search the SRD"}
              className="h-10 min-w-0 flex-1 bg-transparent text-[14px] outline-none placeholder:text-muted-foreground"
            />
            <IconButton label="Close" onClick={onClose}>
              <X />
            </IconButton>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-border px-3 py-2">
            <Segmented
              value={source}
              onChange={(v) => {
                setSource(v);
                setSel(0);
              }}
              options={[
                { id: "srd", label: "SRD" },
                { id: "library", label: "My library", tip: "Your own entries, private to you" },
              ]}
            />
            {mine ? (
              <Segmented
                value={libKind}
                onChange={(k) => {
                  setLibKind(k);
                  setSel(0);
                }}
                options={LIBRARY_KINDS.map((k) => ({ id: k.id, label: k.label }))}
              />
            ) : (
            <>
            <Segmented
              value={cat}
              onChange={(c) => {
                setCat(c);
                setSel(0);
                if (list.current) list.current.scrollTop = 0;
              }}
              options={CATS}
            />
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
                { id: "2014", label: "2014", tip: "2014 rules (SRD 5.1)" },
                { id: "2024", label: "2024", tip: "2024 rules (SRD 5.2)" },
              ]}
            />
            </>
            )}
          </div>
          <ul ref={list} className="min-h-0 flex-1 overflow-y-auto p-1">
            {!mine && rows === null && <li className="px-3 py-6 text-[13px] text-muted-foreground">Loading…</li>}
            {(mine || rows !== null) && !shown.length && (
              <li className="px-3 py-6 text-[13px] text-muted-foreground">
                {q.trim() ? <>Nothing matches “{q}”.</> : <>No {catLabel.toLowerCase()} saved yet.</>}
                {mine && (
                  <Link href="/manual/library" target="_blank" className="mt-2 block font-medium text-foreground underline underline-offset-2">
                    Open My library
                  </Link>
                )}
              </li>
            )}
            {shown.map((e, i) => (
              <li key={e.id} data-i={i} className="group relative">
                <button
                  type="button"
                  onClick={() => show(e)}
                  onMouseEnter={() => setSel(i)}
                  className={cn("flex w-full flex-col rounded-md py-1.5 pl-3 pr-24 text-left", i === sel && "bg-muted")}
                >
                  <span className="truncate text-[14px] font-medium">{e.name}</span>
                  <span className="truncate text-[12px] text-muted-foreground">{e.meta}</span>
                </button>
                <div className={cn("absolute right-2 top-1/2 -translate-y-1/2", i === sel || done === e.id ? "block" : "hidden group-hover:block")}>{insertButton(e, false)}</div>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

/** The SRD reference as a dialog over the editor, with Insert. */
export function SrdLibrary({ open, onClose, onInsert }: { open: boolean; onClose: () => void; onInsert: (text: string) => void }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/30 p-4 pt-[6vh]" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div
        role="dialog"
        aria-label="SRD reference"
        className="flex h-[84vh] w-full max-w-5xl flex-col overflow-hidden rounded-lg border border-border bg-popover text-popover-foreground shadow-[0_24px_64px_-16px_rgb(0_0_0/0.45)]"
      >
        <SrdBrowser onInsert={onInsert} onClose={onClose} />
      </div>
    </div>
  );
}

/** SRD entries of one category, in the rules version the author last picked. */
export const loadSrd = (c: Category) => load(readVersion(), c);

const readVersion = (): Version => {
  try {
    return localStorage.getItem(VERSION_KEY) === "2024" ? "2024" : "2014";
  } catch {
    return "2014";
  }
};

/**
 * "Fill from SRD" inside a block's settings: type a name, pick one, and the block's fields are filled.
 * The author's own library comes first, then the SRD in the rules version last picked in the SRD library.
 * With cat "npcs" it searches only the library (the SRD has no NPCs).
 */
export function SrdPicker({ cat, onPick, autoFocus, placeholder }: { cat: Category | "npcs"; onPick: (e: Entry) => void; autoFocus?: boolean; placeholder?: string }) {
  const [q, setQ] = React.useState("");
  const [rows, setRows] = React.useState<Entry[] | null>(null);
  const [open, setOpen] = React.useState(false);
  const [sel, setSel] = React.useState(0);
  const [version, setVersion] = React.useState<Version>("2014");
  const box = React.useRef<HTMLDivElement>(null);
  const library = useLibrary();
  const libKind: LibraryKind | undefined = cat === "npcs" ? "npc" : LIBRARY_OF[cat];
  const srdCat = cat === "npcs" ? null : cat;

  const start = () => {
    setOpen(true);
    if (rows || !srdCat) return;
    const v = readVersion();
    setVersion(v);
    load(v, srdCat).then(setRows);
  };
  React.useEffect(() => {
    if (!open) return;
    const off = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", off);
    return () => document.removeEventListener("mousedown", off);
  }, [open]);

  const t = q.trim().toLowerCase();
  const byName = (list: Entry[], n: number) =>
    list
      .filter((e) => e.name.toLowerCase().includes(t))
      .sort((a, b) => Number(!a.name.toLowerCase().startsWith(t)) - Number(!b.name.toLowerCase().startsWith(t)) || a.name.localeCompare(b.name))
      .slice(0, n);
  const mine = byName(library.filter((e) => e.kind === libKind).map(asEntry), t ? 6 : 8);
  const srd = t && srdCat ? byName(rows ?? [], 8) : [];
  const shown = [...mine, ...srd];
  const pick = (e?: Entry) => {
    if (!e) return;
    onPick(e);
    setQ("");
    setOpen(false);
  };
  const rules = version === "2024" ? "2024" : "2014";
  const hint = srdCat ? (placeholder ? `${placeholder} (${rules} rules)` : `Fill from SRD (${rules} rules)`) : placeholder ?? "Search My library";

  return (
    <div ref={box} className="relative">
      <label className="relative block">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
        <input
          value={q}
          autoFocus={autoFocus}
          onFocus={start}
          onChange={(e) => {
            setQ(e.target.value);
            setSel(0);
            start();
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setSel((i) => Math.min(i + 1, shown.length - 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setSel((i) => Math.max(i - 1, 0));
            } else if (e.key === "Enter") {
              e.preventDefault();
              pick(shown[sel]);
            } else if (e.key === "Escape") setOpen(false);
          }}
          placeholder={hint}
          aria-label={hint}
          className="h-8 w-full rounded-md border border-dashed border-border bg-background pl-8 pr-2 text-[13px] outline-none placeholder:text-muted-foreground focus:border-solid focus:border-foreground/40"
        />
      </label>
      {open && (t || mine.length > 0) && (
        <ul className="absolute inset-x-0 top-9 z-20 max-h-64 overflow-y-auto rounded-md border border-border bg-popover p-1 shadow-lg">
          {srdCat && t && rows === null && <li className="px-2 py-1.5 text-[12.5px] text-muted-foreground">Loading…</li>}
          {(rows !== null || !srdCat) && !shown.length && <li className="px-2 py-1.5 text-[12.5px] text-muted-foreground">Nothing matches.</li>}
          {shown.map((e, i) => (
            <li key={e.id}>
              {(i === 0 || i === mine.length) && (mine.length > 0 || !srdCat) && (
                <div className="flex items-center gap-1 px-2 pb-0.5 pt-1.5 text-[11px] font-medium text-muted-foreground">
                  {i < mine.length ? <><Lock className="size-3" /> My library</> : "SRD"}
                </div>
              )}
              <button
                type="button"
                onMouseEnter={() => setSel(i)}
                onMouseDown={(ev) => ev.preventDefault()}
                onClick={() => pick(e)}
                className={`flex w-full flex-col rounded px-2 py-1 text-left ${i === sel ? "bg-muted" : ""}`}
              >
                <span className="text-[13px]">{e.name}</span>
                {e.meta && <span className="truncate text-[11.5px] text-muted-foreground">{e.meta}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
