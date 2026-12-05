"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowUpDown, BookPlus, ClipboardPaste, Swords, SquareStack, ChevronLeft, ChevronDown, Award, BookOpen, BookUser, Contact, Flag, Footprints, MapPin, ScrollText, Shield, TriangleAlert, Check, Copy, Download, Folder, Gem, HeartPulse, Info, MoreHorizontal, Pencil, Plus, Search, Skull, Trash2, Upload, UserRound, WandSparkles, X } from "lucide-react";
import { Button, Dialog, Field, IconButton, Kbd, TextArea, MenuItem, Popover, Select, TextInput, Tip } from "./ui";
import { LibrarySearch } from "./library-search";
import { AddToManual } from "./add-to-manual";
import { EncounterBar, EncounterDialog, addToEncounter } from "./encounter-builder";
import { addCards, setCards, useCards } from "@/lib/manual/cards";
import { parseStatBlock } from "@/lib/manual/statblock-paste";
import { useEncounter } from "@/lib/manual/encounter";
import { FACETS, SORTS, facetValues, valueGuide } from "@/lib/manual/library-facets";
import { AutoText, CharacterForm, FactionForm, GameIconSvg, Group, IconPicker, ItemForm, LocationForm, SpellForm, StatBlockForm, StatsPicker, TrapForm, type Data } from "./block-forms";
import { pickIcon, type IconKind } from "@/lib/manual/icon-rules";
import { iconPath, loadIcons } from "@/lib/manual/game-icons";
import { LIB_GROUPS, CollectionsFilter, FilterChip, LIB_CATS, inPicked, type CollectionPick, lower, srdBlock, SrdPicker, VERSIONS, isMine, useLibraryRows, useRulesVersion, type LibCat, type SrdEntry } from "./srd-library";
import {
  addCollection,
  addToLibrary,
  restoreEntry,
  type LibraryEntry,
  setInCollection,
  useCollections,
  exportLibrary,
  importLibrary,
  removeFromLibrary,
  saveToLibrary,
  useLibrary,
  type LibraryKind,
} from "@/lib/manual/library";
import { cn } from "@/lib/utils";
import { useTermPopover } from "./term-popover";
import { PrintView, useLibraryTheme } from "./print-view";
import type { Theme } from "@/lib/manual/themes";

/** Long entries (stat blocks with many actions, classes) flow over a whole page; short ones sit in a column. */
const isWide = (e: SrdEntry) =>
  (e.kind === "statblock" || e.kind === "character" || (e.kind === "rule" && !!(e.data as { group?: string }).group)) &&
  JSON.stringify(e.data).length > 1800;

/** What a new entry starts with, so the form has something to change. */
/** A new entry starts with only its name: the form's grey hints show what goes where. */
const blank = (): Data => ({});
/** Icons as in the manual: creatures, spells and items carry one (NPCs don't). */
const ICON_KIND: Partial<Record<LibraryKind, IconKind>> = { statblock: "creature", spell: "spell", item: "item" };

/** The entry's icon in the list: the one picked, else the automatic one. */
/** The game icon an entry shows: the one picked, else the one its name and type suggest ("" for none). */
function entryIconId(kind: string, d: Data) {
  // Reference text (classes, feats, rules) carries no icon; conditions and every item (magic or not) do.
  if (kind === "rule" && d.group) return "";
  const k: IconKind | undefined = kind === "rule" ? "condition" : ICON_KIND[kind as LibraryKind];
  const own = typeof d.icon === "string" ? d.icon : "";
  return !k || own === "none" ? "" : own || pickIcon(k, String(d.name ?? ""), String((kind === "spell" ? d.level : d.type) ?? ""));
}

const toAdd = (e: SrdEntry) => ({ name: e.name, kind: e.kind, block: srdBlock(e) });

function EntryIcon({ kind, d }: { kind: string; d: Data }) {
  const k: IconKind | undefined = kind === "rule" ? "condition" : ICON_KIND[kind as LibraryKind];
  const id = entryIconId(kind, d);
  const show = !!k && !(kind === "rule" && d.group);
  const [, setLoaded] = React.useState(0);
  React.useEffect(() => {
    if (id && !iconPath(id)) loadIcons([id]).then(() => setLoaded((n) => n + 1));
  }, [id]);
  if (!show) return null;
  return <span className="grid size-5 shrink-0 place-items-center text-primary">{id && <GameIconSvg id={id} className="size-[18px]" />}</span>;
}

const CAT_ICONS: Record<LibCat, React.ComponentType<{ className?: string }>> = {
  monsters: Skull,
  npcs: UserRound,
  characters: Contact,
  locations: MapPin,
  factions: Flag,
  traps: TriangleAlert,
  items: Gem,
  spells: WandSparkles,
  handouts: ScrollText,
  classes: Shield,
  species: Footprints,
  backgrounds: BookUser,
  feats: Award,
  conditions: HeartPulse,
  rules: BookOpen,
};
const GROUPS = LIB_GROUPS;

/**
 * The Library: categories in a sidebar; for each, a search, the filters that fit it and a list (your own
 * entries first, then the SRD); the open entry on the right. Your own entries open as a form, kept at once
 * in this browser only. SRD entries open to read, and Duplicate makes your own copy to change.
 */
export function MyLibrary({ initialCat, initialOpen }: { initialCat?: string; initialOpen?: string } = {}) {
  const all = useLibrary();
  const [cat, setCat] = React.useState<LibCat>(() => (LIB_CATS.some((x) => x.id === initialCat) ? (initialCat as LibCat) : "monsters"));
  const [picked, setPicked] = React.useState<CollectionPick>([]);
  const lastOpen = React.useRef<Partial<Record<LibCat, string>>>({});
  const [version, setVersion] = useRulesVersion();
  const look = useLibraryTheme();
  const [q, setQ] = React.useState("");
  const [filters, setFilters] = React.useState<Record<string, string>>({});
  const [sort, setSort] = React.useState("name");
  const [openId, setOpenId] = React.useState<string | null>(initialOpen ?? null);
  // Phones: one pane at a time (list, then the entry), categories in a slide-in menu.
  const [mView, setMView] = React.useState<"list" | "entry">(initialOpen ? "entry" : "list");
  const [navOpen, setNavOpen] = React.useState(false);
  const [searchAll, setSearchAll] = React.useState(false);
  /** What "Add to manual" adds: the open entry, or the encounter. */
  const [adding, setAdding] = React.useState<{ name: string; kind: string; block: string } | null>(null);
  const [encOpen, setEncOpen] = React.useState(false);
  const [added, setAdded] = React.useState<{ text: string; href?: string; enc?: boolean } | null>(null);
  const printCards = useCards();
  const enc = useEncounter();
  const encCount = enc.creatures.reduce((t, c) => t + c.n, 0);
  /** Print-and-play cards: spells, items and conditions. */
  const cardCat = cat === "spells" || cat === "items" || cat === "conditions";
  React.useEffect(() => {
    if (!added) return;
    const t = setTimeout(() => setAdded(null), 8000);
    return () => clearTimeout(t);
  }, [added]);
  React.useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== "k") return;
      e.preventDefault();
      setSearchAll((v) => !v);
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, []);
  const [note, setNote] = React.useState("");
  /** The editor pop-up: new (blank or from an entry, as Duplicate does) or editing one of your own. */
  const [dialog, setDialog] = React.useState<{ from?: SrdEntry; entry?: LibraryEntry } | null>(null);
  const [deleted, setDeleted] = React.useState<LibraryEntry | null>(null);
  const file = React.useRef<HTMLInputElement>(null);
  const list = React.useRef<HTMLUListElement>(null);
  const { rows: found, cat: c } = useLibraryRows(cat, "all", version, q);
  const both = !!c.srd && !!c.mine;
  const facets = FACETS[cat] ?? [];
  const sorts = SORTS[cat] ?? [];
  const matches = (e: SrdEntry) => facets.every((f) => !filters[f.id] || f.get(e) === filters[f.id]);
  const sortBy = sorts.find((x) => x.id === sort) ?? sorts[0];
  const order = (rows: SrdEntry[]) => (q.trim() || !sortBy ? rows : [...rows].sort(sortBy.cmp));
  const pool = found ?? [];
  const byId = new Map(all.map((e) => [`lib-${e.id}`, e]));
  const keep = (e: SrdEntry) => inPicked(picked, e, byId.get(e.id)) && matches(e);
  const mineRows = order(pool.filter((e) => isMine(e) && keep(e)));
  const srdRows = order(pool.filter((e) => !isMine(e) && keep(e)));
  /** A new entry goes into the collection being looked at, when exactly one is picked. */
  const pickedColl = picked.filter((p) => p.startsWith("c:")).map((p) => p.slice(2));
  const shown = [...mineRows, ...srdRows];
  const current = shown.find((e) => e.id === openId) ?? shown[0];
  const mineEntry = current && isMine(current) ? all.find((e) => `lib-${e.id}` === current.id) : undefined;
  const onCards = !!current && printCards.some((x) => x.id === current.id);
  const inEnc = (current && enc.creatures.find((x) => x.id === current.id)?.n) || 0;
  const mineCount = (k?: LibraryKind) => (k ? all.filter((e) => e.kind === k).length : 0);
  const filtered = facets.some((f) => filters[f.id]);
  const currentId = current?.id;
  React.useEffect(() => {
    if (currentId) lastOpen.current[cat] = currentId;
  }, [cat, currentId]);

  React.useEffect(() => {
    if (!deleted) return;
    const t = setTimeout(() => setDeleted(null), 8000);
    return () => clearTimeout(t);
  }, [deleted]);
  React.useEffect(() => {
    if (!note) return;
    const t = setTimeout(() => setNote(""), 2500);
    return () => clearTimeout(t);
  }, [note]);
  // Keep the open entry in view, also when it was opened from a link or search before the list had loaded.
  const listReady = found !== null;
  React.useEffect(() => {
    if (listReady) list.current?.querySelector('[aria-current="true"]')?.scrollIntoView({ block: "nearest" });
  }, [openId, listReady, cat, mView]);

  const pickCat = (k: LibCat) => {
    setCat(k);
    setFilters({});
    setPicked([]);
    setSort("name");
    setOpenId(lastOpen.current[k] ?? null); // each category opens where you left it, else on its first entry
    setNavOpen(false);
    setMView("list");
    if (list.current) list.current.scrollTop = 0;
  };
  /** Makes the entry from the New dialog and opens it for editing, making sure the list shows it. */
  const create = (k: LibraryKind, data: Data, collections: string[]) => {
    const id = addToLibrary(k, data, collections);
    setQ("");
    setFilters({});
    if (picked.length && !inPicked(picked, { id: `lib-${id}` } as SrdEntry, { collections })) setPicked([]);
    setOpenId(`lib-${id}`);
    setMView("entry");
    setDialog(null);
  };
  /** Writes the edited entry back, collections included. */
  const update = (e: LibraryEntry, data: Data, cols: string[]) => {
    saveToLibrary(e.kind, data, e.id);
    const had = e.collections ?? [];
    for (const n of new Set([...had, ...cols])) if (had.includes(n) !== cols.includes(n)) setInCollection(e.id, n, cols.includes(n));
    setOpenId(`lib-${e.id}`);
    setDialog(null);
  };
  const remove = (e: LibraryEntry) => {
    removeFromLibrary(e.id);
    setDeleted(e);
    setOpenId(null);
    setMView("list");
  };
  const open = (id: string) => (setOpenId(id), setMView("entry"));
  // Rules terms in the cards: a dotted word explains itself; "Open in Library" jumps to its entry.
  const terms = useTermPopover(version, (t) => {
    if (t.cat !== cat) pickCat(t.cat);
    setQ("");
    setFilters({});
    setPicked([]);
    open(t.id);
  });
  /** From the search across the whole Library: open an entry, or a category searched for the same words. */
  const jump = (k: LibCat, id?: string, words = "") => {
    if (k !== cat) pickCat(k);
    setQ(words);
    setFilters({});
    setPicked([]);
    setNavOpen(false);
    if (id) return open(id);
    setOpenId(null);
    setMView("list");
  };
  const edit = (id: string) => {
    const e = all.find((x) => `lib-${x.id}` === id);
    if (e) setDialog({ entry: e });
  };
  const row = (e: SrdEntry) => (
    <li key={e.id}>
      <button
        type="button"
        aria-current={e.id === current?.id}
        onClick={() => open(e.id)}
        onDoubleClick={() => isMine(e) && edit(e.id)}
        className={cn("flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left", e.id === current?.id ? "bg-muted" : "hover:bg-muted/60")}
      >
        <EntryIcon kind={e.kind} d={e.data} />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-[14px] font-medium">{e.name}</span>
          {e.meta && e.meta !== c.one && <span className="truncate text-[12px] text-muted-foreground">{e.meta}</span>}
        </span>
      </button>
    </li>
  );
  const groupHead = (label: string, n: number) => (
    <li className="px-2.5 pb-1 pt-3 text-[11.5px] font-medium uppercase tracking-wide text-muted-foreground first:pt-1">
      {label} <span className="font-normal">{n}</span>
    </li>
  );

  return (
    <div className="flex min-h-0 flex-1">
      {terms.popover}
      {adding && <AddToManual entry={adding} open onClose={() => setAdding(null)} onAdded={(text, href) => setAdded({ text, href })} />}
      <EncounterDialog
        open={encOpen}
        onClose={() => setEncOpen(false)}
        version={version}
        onAddToManual={(block) => (setEncOpen(false), setAdding({ name: "Encounter", kind: "encounter", block }))}
      />
      {added && (
        <div role="status" className="fixed bottom-4 left-1/2 z-50 flex max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-3 rounded-lg bg-foreground py-2.5 pl-4 pr-2 text-[13px] text-background shadow-lg">
          <span className="min-w-0 truncate">{added.text}</span>
          {added.href ? (
            <a href={added.href} className="shrink-0 rounded-md px-2 py-1 font-medium underline underline-offset-2 hover:bg-background/10">
              Open
            </a>
          ) : (
            <button type="button" onClick={() => (setAdded(null), setEncOpen(true))} className="shrink-0 rounded-md px-2 py-1 font-medium underline underline-offset-2 hover:bg-background/10">
              Open
            </button>
          )}
          <button type="button" aria-label="Dismiss" onClick={() => setAdded(null)} className="grid size-6 shrink-0 place-items-center rounded-md hover:bg-background/10">
            <X className="size-3.5" />
          </button>
        </div>
      )}
      <LibrarySearch
        open={searchAll}
        onClose={() => setSearchAll(false)}
        version={version}
        onPick={(k, id) => jump(k, id)}
        onAll={(k, words) => jump(k, undefined, words)}
        icon={(e) => <EntryIcon kind={e.kind} d={e.data as Data} />}
        catIcon={(k) => React.createElement(CAT_ICONS[k], { className: "size-4" })}
      />
      {/* Categories */}
      {navOpen && <div className="fixed inset-0 z-40 bg-black/30 lg:hidden" onClick={() => setNavOpen(false)} aria-hidden />}
      <nav aria-label="Categories" className={cn("shrink-0 flex-col border-r border-border lg:static lg:z-auto lg:flex lg:w-52 lg:bg-muted/30 lg:shadow-none", navOpen ? "fixed inset-y-0 left-0 z-50 flex w-72 bg-background shadow-xl" : "hidden")}>
        <div className="min-h-0 flex-1 overflow-y-auto p-2">
        <button type="button" onClick={() => setSearchAll(true)} className="mb-2 flex h-8 w-full items-center gap-2 rounded-md border border-border bg-background px-2.5 text-[13px] text-muted-foreground hover:border-foreground/30 hover:text-foreground">
          <Search className="size-4 shrink-0" />
          <span className="flex-1 text-left">Search all</span>
          <span className="hidden lg:inline"><Kbd>⌘K</Kbd></span>
        </button>
        {GROUPS.map((g) => (
        <div key={g.id} className="mb-2">
        <p className="px-2.5 pb-1 pt-1.5 text-[11.5px] font-medium uppercase tracking-wide text-muted-foreground">{g.label}</p>
        <ul className="space-y-px">
          {LIB_CATS.filter((x) => x.group === g.id).map((x) => {
            const I = CAT_ICONS[x.id];
            const n = mineCount(x.mine);
            return (
              <li key={x.id}>
                <button
                  type="button"
                  aria-current={x.id === cat}
                  onClick={() => pickCat(x.id)}
                  className={cn(
                    "flex h-8 w-full items-center gap-2.5 rounded-md px-2.5 text-[13.5px] transition-colors",
                    x.id === cat ? "bg-background font-medium text-foreground shadow-[0_0_0_1px_var(--border)]" : "text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  <I className="size-4 shrink-0" />
                  <span className="flex-1 text-left">{x.label}</span>
                  {n > 0 && <span className="text-[12px] tabular-nums text-muted-foreground">{n}</span>}
                </button>
              </li>
            );
          })}
        </ul>
        </div>
        ))}
        <div className="mb-2">
          <p className="px-2.5 pb-1 pt-1.5 text-[11.5px] font-medium uppercase tracking-wide text-muted-foreground">Tools</p>
          <ul className="space-y-px">
            <li>
              <button type="button" onClick={() => (setNavOpen(false), setEncOpen(true))} className="flex h-8 w-full items-center gap-2.5 rounded-md px-2.5 text-[13.5px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">
                <Swords className="size-4 shrink-0" />
                <span className="flex-1 text-left">Encounter</span>
                {encCount > 0 && <span className="text-[12px] tabular-nums text-muted-foreground">{encCount}</span>}
              </button>
            </li>
            <li>
              <Link href="/manual/library/cards" className="flex h-8 w-full items-center gap-2.5 rounded-md px-2.5 text-[13.5px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">
                <SquareStack className="size-4 shrink-0" />
                <span className="flex-1 text-left">Print cards</span>
                {printCards.length > 0 && <span className="text-[12px] tabular-nums text-muted-foreground">{printCards.length}</span>}
              </Link>
            </li>
          </ul>
        </div>
        </div>
        <div className="shrink-0 space-y-2 border-t border-border p-3">
          <Field label="Rules">
            <Select value={version} onChange={(e) => setVersion(e.target.value as typeof version)} options={VERSIONS.map((v) => ({ value: v.id, label: v.tip }))} />
          </Field>
          {look.themes.length > 0 && (
            <Field label="Theme">
              <Select value={look.id} onChange={(e) => look.pick(e.target.value)} options={look.themes.map((t) => ({ value: t.id, label: t.name }))} />
            </Field>
          )}
          <div className="flex items-center gap-0.5">
            <Button variant="ghost" className="h-7 px-2 text-[12.5px]" onClick={() => file.current?.click()}>
              <Upload /> Import
            </Button>
            <Button variant="ghost" className="h-7 px-2 text-[12.5px]" onClick={exportLibrary} disabled={!all.length}>
              <Download /> Export
            </Button>
            <Tip label="Your entries are saved in this browser only. Export to move them." side="top" className="ml-auto">
              <span tabIndex={0} aria-label="Where your entries are saved" className="grid size-7 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground">
                <Info className="size-4" />
              </span>
            </Tip>
          </div>
          <input
            ref={file}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (!f) return;
              try {
                const n = await importLibrary(f);
                setNote(`Imported ${n} ${n === 1 ? "entry" : "entries"}.`);
              } catch {
                setNote("That file isn't a library export.");
              }
            }}
          />
        </div>
      </nav>

      {/* Search, filters, list */}
      <div className={cn("w-full shrink-0 flex-col border-border lg:flex lg:w-[380px] lg:border-r", mView === "entry" ? "hidden" : "flex")}>
        <div className="space-y-2 border-b border-border p-2.5">
          <div className="flex items-center justify-between lg:hidden">
            <button type="button" onClick={() => setNavOpen(true)} aria-label="Categories" className="-mx-0.5 flex h-9 items-center gap-2 rounded-md px-1.5 text-[15px] font-medium hover:bg-muted">
              {React.createElement(CAT_ICONS[cat], { className: "size-4" })}
              {c.label}
              <ChevronDown className="size-4 text-muted-foreground" />
            </button>
            <IconButton label="Search all" onClick={() => setSearchAll(true)}>
              <Search />
            </IconButton>
          </div>
          <div className="flex items-center gap-2">
            <label className="flex h-8 min-w-0 flex-1 items-center gap-2 rounded-md border border-border px-2.5 focus-within:border-foreground/40">
              <Search className="size-4 shrink-0 text-muted-foreground" />
              <input
                value={q}
                onChange={(e) => (setQ(e.target.value), setOpenId(null))}
                placeholder={`Search ${lower(c.label)}`}
                className="min-w-0 flex-1 bg-transparent text-[13.5px] outline-none placeholder:text-muted-foreground"
              />
              {q && (
                <button type="button" aria-label="Clear search" onClick={() => setQ("")} className="text-muted-foreground hover:text-foreground">
                  <X className="size-3.5" />
                </button>
              )}
            </label>
            {c.mine && (
              <Tip label={`New ${lower(c.one)}`}>
                <Button variant="primary" className="w-8 px-0" aria-label={`New ${lower(c.one)}`} onClick={() => setDialog({})}>
                  <Plus />
                </Button>
              </Tip>
            )}
          </div>
          {(!!c.mine || facets.length > 0) && (
            <div className="flex flex-wrap items-center gap-1.5">
              <CollectionsFilter
                picked={picked}
                onChange={(p) => (setPicked(p), setOpenId(null))}
                rows={pool}
                srdLabel={c.srd ? (version === "2024" ? "SRD 5.2" : "SRD 5.1") : undefined}
                mine={!!c.mine}
              />
              {facets.map((f) => (
                <FilterChip
                  key={f.id}
                  label={f.label}
                  value={filters[f.id] ?? ""}
                  options={facetValues(f, pool)}
                  onChange={(v) => (setFilters((o) => ({ ...o, [f.id]: v })), setOpenId(null))}
                />
              ))}
            </div>
          )}
        </div>
        <div className="flex h-8 shrink-0 items-center justify-between border-b border-border px-3 text-[12px] text-muted-foreground">
          <span aria-live="polite">{deleted ? (
            <>
              Deleted {deleted.name}.{" "}
              <button type="button" className="font-medium text-foreground underline underline-offset-2" onClick={() => (restoreEntry(deleted), setOpenId(`lib-${deleted.id}`), setDeleted(null))}>
                Undo
              </button>
            </>
          ) : note || (found === null ? "Loading…" : `${shown.length} ${shown.length === 1 ? lower(c.one) : lower(c.label)}`)}</span>
          {sorts.length > 1 && !q.trim() && (
            <label className="flex items-center gap-1">
              <ArrowUpDown className="size-3.5" />
              <select value={sortBy.id} onChange={(e) => setSort(e.target.value)} aria-label="Sort" className="bg-transparent font-medium text-foreground outline-none">
                {sorts.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.label}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
        <ul ref={list} className="min-h-0 flex-1 overflow-y-auto p-1.5">
          {found !== null && !shown.length && (
            <li className="px-3 py-8 text-center text-[13px] text-muted-foreground">
              {q.trim() || filtered || picked.length ? "Nothing matches." : c.mine ? "" : "Nothing here."}
            </li>
          )}
          {both && mineRows.length > 0 && srdRows.length > 0 ? (
            <>
              {groupHead("Mine", mineRows.length)}
              {mineRows.map(row)}
              {srdRows.length > 0 && groupHead("SRD", srdRows.length)}
              {srdRows.map(row)}
            </>
          ) : (
            shown.map(row)
          )}
        </ul>
        {cat === "monsters" && <EncounterBar version={version} onOpen={() => setEncOpen(true)} />}
        {cardCat && (printCards.length > 0 || ((q.trim() || filtered || picked.length > 0) && shown.length > 0)) && (
          <div className="flex shrink-0 items-center gap-2 border-t border-border bg-muted/40 px-2 py-1.5">
            <Link href="/manual/library/cards" className="flex h-8 flex-1 items-center gap-2.5 rounded-md px-1.5 text-[13px] font-medium hover:bg-muted">
              <SquareStack className="size-4 shrink-0 text-primary" />
              Print cards <span className="font-normal text-muted-foreground">· {printCards.length}</span>
            </Link>
            {(q.trim() || filtered || picked.length > 0) && shown.length > 0 && shown.length <= 200 && (
              <Button variant="ghost" className="h-8 px-2 text-[12.5px]" onClick={() => {
                const n = addCards(shown);
                setAdded({ text: n ? `Added ${n} to print cards.` : "Already on your print cards.", href: "/manual/library/cards" });
              }}>
                Add {shown.length} shown
              </Button>
            )}
          </div>
        )}
      </div>

      {/* The open entry: read it, or (your own) edit it beside a live preview */}
      <div className={cn("min-w-0 flex-1 flex-col lg:flex", mView === "list" ? "hidden" : "flex")}>
        <div className="flex h-11 shrink-0 items-center border-b border-border px-1.5 lg:hidden">
          <Button variant="ghost" className="px-2" onClick={() => setMView("list")}>
            <ChevronLeft /> {c.label}
          </Button>
        </div>
        {current && (
          <div className="flex h-12 shrink-0 items-center gap-1.5 border-b border-border pl-3 pr-2 lg:pl-4">
            {mineEntry ? (
              <span className="text-[12.5px] text-muted-foreground">{s(mineEntry.data.source) ? `Yours, based on ${s(mineEntry.data.source)}` : "Yours"}</span>
            ) : (
              <span className="truncate text-[12.5px] text-muted-foreground">{s(current.data.source) || "SRD"} · CC-BY 4.0</span>
            )}
            {current.kind === "item" && !s(current.data.value) && valueGuide(current) && (
              <Tip label="Our own guide by rarity. The SRD gives magic items no price." side="bottom">
                <span tabIndex={0} className="ml-1 shrink-0 whitespace-nowrap rounded-md bg-muted px-1.5 py-0.5 text-[12px] text-muted-foreground">
                  Guide {valueGuide(current)}
                </span>
              </Tip>
            )}
            <span className="flex-1" />
            <Popover
              align="end"
              width={220}
              trigger={({ toggle, open: o }) => (
                <Button onClick={toggle} aria-expanded={o}>
                  <Plus /> Add to <ChevronDown className="!size-3.5 text-muted-foreground" />
                </Button>
              )}
            >
              {(close) => (
                <>
                  <MenuItem icon={<BookPlus />} label="Manual…" onClick={() => (close(), setAdding(toAdd(current)))} />
                  {cardCat && (
                    <MenuItem
                      icon={<SquareStack />}
                      label="Print cards"
                      check={onCards}
                      onClick={() => {
                        close();
                        if (onCards) return setCards((all) => all.filter((x) => x.id !== current.id));
                        addCards([current]);
                        setAdded({ text: `Added ${current.name} to print cards.`, href: "/manual/library/cards" });
                      }}
                    />
                  )}
                  {current.kind === "statblock" && (
                    <MenuItem
                      icon={<Swords />}
                      label="Encounter"
                      suffix={inEnc ? `×${inEnc}` : undefined}
                      onClick={() => (close(), addToEncounter(current), setAdded({ text: `Added ${current.name} to the encounter.`, enc: true }))}
                    />
                  )}
                </>
              )}
            </Popover>
            {mineEntry ? (
              <>
                <EntryCollections id={mineEntry.id} value={mineEntry.collections ?? []} />
                <Popover
                  align="end"
                  width={200}
                  trigger={({ toggle, open: o }) => (
                    <IconButton label="More" onClick={toggle} aria-expanded={o}>
                      <MoreHorizontal />
                    </IconButton>
                  )}
                >
                  {(close) => (
                    <>
                      <MenuItem icon={<Copy />} label="Duplicate" onClick={() => (close(), setDialog({ from: current }))} />
                      <div className="-mx-1 my-1 h-px bg-border" />
                      <MenuItem icon={<Trash2 />} label="Delete" danger onClick={() => (close(), remove(mineEntry))} />
                    </>
                  )}
                </Popover>
                <Button variant="primary" onClick={() => setDialog({ entry: mineEntry })}>
                  <Pencil /> Edit
                </Button>
              </>
            ) : (
              c.mine && (
                <Button onClick={() => setDialog({ from: current })}>
                  <Copy /> Duplicate to edit
                </Button>
              )
            )}
          </div>
        )}
        <div className="flex min-h-0 flex-1">
          {current ? (
            <div className="min-w-0 flex-1 overflow-y-auto bg-muted/40" onDoubleClick={() => mineEntry && setDialog({ entry: mineEntry })}>
              <div className="mx-auto max-w-[960px] px-3 py-4 lg:px-8 lg:py-8">
                <PrintView block={srdBlock(current)} theme={look.theme} wide={isWide(current)} icon={entryIconId(current.kind, current.data)} name={current.name} bindTerms={terms.bind} />
              </div>
            </div>
          ) : (
            <div className="grid flex-1 place-items-center p-6 text-center">
              {c.mine && found !== null && (
                <div className="max-w-xs space-y-3">
                  <p className="text-[14px] text-muted-foreground">{q.trim() || filtered || picked.length ? "Nothing matches." : `No ${lower(c.label)} yet.`}</p>
                  <Button variant="primary" onClick={() => setDialog({})}>
                    <Plus /> New {lower(c.one)}
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
      {c.mine && (
        <EntryEditor
          key={dialog ? (dialog.entry?.id ?? dialog.from?.id ?? "blank") : "closed"}
          open={!!dialog}
          kind={c.mine}
          one={c.one}
          cat={cat}
          canCopy={!!c.srd || mineCount(c.mine) > 0}
          from={dialog?.from}
          entry={dialog?.entry}
          collections={pickedColl}
          theme={look.theme}
          onClose={() => setDialog(null)}
          onSave={(data, cols) => (dialog?.entry ? update(dialog.entry, data, cols) : create(c.mine!, data, cols))}
        />
      )}
    </div>
  );
}

/**
 * The editor pop-up, for a new entry (blank, or a copy of an SRD or own entry) and for changing one of your
 * own: every field in one place, with a live preview beside it. Nothing is saved until Create or Save, so
 * Cancel leaves the library as it was.
 */
function EntryEditor({
  open,
  kind,
  one,
  cat,
  canCopy,
  from,
  entry,
  collections: preset,
  theme,
  onClose,
  onSave,
}: {
  theme?: Theme;
  open: boolean;
  kind: LibraryKind;
  one: string;
  cat: LibCat;
  /** There is something to start from: SRD entries, or own ones of this kind. */
  canCopy: boolean;
  from?: SrdEntry;
  entry?: LibraryEntry;
  collections: string[];
  onClose: () => void;
  onSave: (data: Data, collections: string[]) => void;
}) {
  const all = useCollections();
  const [d, setD] = React.useState<Data>(() => ({ ...(entry ? entry.data : from ? from.data : blank()) }));
  const [base, setBase] = React.useState<SrdEntry | undefined>(undefined);
  const [cols, setCols] = React.useState<string[]>(entry?.collections ?? preset);
  const [adding, setAdding] = React.useState("");
  const [dirty, setDirty] = React.useState(false);
  /** Paste a stat block as text (from your own books or notes) and fill the fields from it. */
  const [paste, setPaste] = React.useState<string | null>(null);
  const form = React.useRef<HTMLDivElement>(null);
  const name = s(d.name).trim();
  const ok = name.length > 0;
  // The dialog takes the focus as it opens; hand it to the name field right after.
  React.useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => form.current?.querySelector<HTMLInputElement>("input")?.select(), 30);
    return () => clearTimeout(t);
  }, [open]);
  const set = (k: string | Data, v?: unknown) => {
    setDirty(true);
    setD((prev) => {
      const next: Data = { ...prev };
      for (const [key, val] of Object.entries(typeof k === "string" ? { [k]: v } : k)) {
        if (val === "" || val === undefined || (Array.isArray(val) && !val.length)) delete next[key];
        else next[key] = val;
      }
      return next;
    });
  };
  /** Starting from an entry fills every field from it; a name already typed stays. */
  const startFrom = (e?: SrdEntry) => {
    setBase(e);
    setDirty(true);
    setD((prev) => ({ ...(e ? e.data : blank()), ...(s(prev.name).trim() ? { name: prev.name } : {}) }));
  };
  const save = () => {
    if (ok) onSave({ ...d, name }, cols);
  };
  const preview: SrdEntry = { id: "draft", name: name || `New ${lower(one)}`, meta: "", kind, data: { ...d, name: name || `New ${lower(one)}` } };
  const toggle = (n: string) => (setDirty(true), setCols(cols.includes(n) ? cols.filter((x) => x !== n) : [...cols, n]));
  return (
    <Dialog
      open={open}
      title={entry ? `Edit ${entry.name}` : from ? `Duplicate ${from.name}` : `New ${lower(one)}`}
      onClose={onClose}
      sticky={dirty}
      width={1080}
      bodyClassName="flex h-[min(72vh,760px)]"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" disabled={!ok || (!!entry && !dirty)} onClick={save}>
            {entry ? "Save" : from ? "Duplicate" : "Create"}
          </Button>
        </>
      }
    >
      <form
        className="min-w-0 flex-1 overflow-y-auto"
        onSubmit={(e) => (e.preventDefault(), save())}
        onKeyDown={(e) => {
          if (e.key !== "Enter") return;
          // Enter in a menu (icon search) belongs to the menu, not to Create.
          if ((e.target as HTMLElement).closest("[data-popover]")) return e.preventDefault();
          if (!(e.metaKey || e.ctrlKey)) return;
          e.preventDefault();
          save();
        }}
      >
        <div className="space-y-3 px-5 py-4">
          {kind === "statblock" && !from && !entry && paste !== null && (
            <Field label="Paste a stat block" group>
              <TextArea
                autoFocus
                rows={8}
                value={paste}
                onChange={(e) => setPaste(e.target.value)}
                placeholder={"Goblin\nSmall humanoid, neutral evil\nArmor Class 15\nHit Points 7 (2d6)\n…"}
                className="font-mono text-[12px]"
              />
              <div className="mt-2 flex justify-end gap-2">
                <Button variant="ghost" onClick={() => setPaste(null)}>
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  disabled={!paste.trim()}
                  onClick={() => {
                    const p = parseStatBlock(paste);
                    setBase(undefined);
                    setDirty(true);
                    setD((prev) => ({ ...p, ...(prev.icon ? { icon: prev.icon } : {}) }));
                    setPaste(null);
                  }}
                >
                  Fill in
                </Button>
              </div>
            </Field>
          )}
          {canCopy && !from && !entry && paste === null && (
            <Field label="Start from" group>
              {base ? (
                <div className="flex h-8 items-center gap-2 rounded-md border border-border px-2.5 text-[13px]">
                  <span className="flex-1 truncate">{base.name}</span>
                  <button type="button" aria-label="Start blank instead" onClick={() => startFrom(undefined)} className="text-muted-foreground hover:text-foreground">
                    <X className="size-3.5" />
                  </button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <div className="min-w-0 flex-1">
                    <SrdPicker cat={cat} onPick={startFrom} placeholder="Blank, or copy an existing one" />
                  </div>
                  {kind === "statblock" && (
                    <Button onClick={() => setPaste("")}>
                      <ClipboardPaste /> Paste text
                    </Button>
                  )}
                </div>
              )}
            </Field>
          )}
          <div ref={form} className="space-y-3">
            {kind === "statblock" ? (
              <StatBlockForm d={d} set={set} />
            ) : kind === "spell" ? (
              <SpellForm d={d} set={set} />
            ) : kind === "item" ? (
              <ItemForm d={d} set={set} />
            ) : kind === "character" ? (
              <CharacterForm d={d} set={set} />
            ) : kind === "location" ? (
              <LocationForm d={d} set={set} maps={[]} />
            ) : kind === "faction" ? (
              <FactionForm d={d} set={set} />
            ) : kind === "trap" ? (
              <TrapForm d={d} set={set} />
            ) : kind === "handout" ? (
              <HandoutFields d={d} set={set} />
            ) : (
              <NpcFields d={d} set={set} />
            )}
          </div>
          <div className="flex flex-wrap items-start gap-x-8 gap-y-3 border-t border-border pt-3">
            {ICON_KIND[kind] && (
              <Field label="Icon" group>
                <IconPicker d={d} kind={ICON_KIND[kind]!} set={set} />
              </Field>
            )}
            <Field label="Collections" group className="min-w-0 flex-1">
              <div className="flex flex-wrap gap-1.5">
                {all.map((n) => {
                  const on = cols.includes(n);
                  return (
                    <button
                      key={n}
                      type="button"
                      role="checkbox"
                      aria-checked={on}
                      onClick={() => toggle(n)}
                      className={cn(
                        "inline-flex h-7 items-center gap-1.5 rounded-md border px-2 text-[12.5px] font-medium transition-colors",
                        on ? "border-foreground bg-foreground text-background" : "border-border text-foreground hover:border-foreground/40",
                      )}
                    >
                      {on && <Check className="size-3.5" />}
                      {n}
                    </button>
                  );
                })}
                <input
                  value={adding}
                  onChange={(e) => setAdding(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key !== "Enter") return;
                    e.preventDefault();
                    if (!adding.trim()) return;
                    const n = addCollection(adding);
                    if (n && !cols.includes(n)) {
                      setDirty(true);
                      setCols([...cols, n]);
                    }
                    setAdding("");
                  }}
                  placeholder="+ New collection"
                  aria-label="New collection"
                  className="h-7 w-36 rounded-md border border-dashed border-border bg-transparent px-2 text-[12.5px] outline-none placeholder:text-muted-foreground focus:border-solid focus:border-foreground/40"
                />
              </div>
            </Field>
          </div>
        </div>
        <button type="submit" hidden />
      </form>
      <aside aria-label="Preview" className="hidden w-[46%] shrink-0 overflow-y-auto border-l border-border bg-muted/40 px-5 py-4 lg:block">
        <p className="mb-3 text-[11.5px] font-medium uppercase tracking-wide text-muted-foreground">Preview</p>
        <PrintView block={srdBlock(preview)} theme={theme} wide={isWide(preview)} icon={entryIconId(kind, d)} name={preview.name} />
      </aside>
    </Dialog>
  );
}

/** Which collections an own entry is in, as a menu of ticks, with a new one at the bottom. */
function EntryCollections({ id, value }: { id: string; value: string[] }) {
  const list = useCollections();
  const [text, setText] = React.useState("");
  return (
    <Popover
      align="end"
      width={240}
      trigger={({ toggle, open }) => (
        <Button variant="ghost" onClick={toggle} aria-expanded={open} className="max-w-[260px]">
          <Folder /> <span className="truncate">{value.length ? value.join(", ") : "Add to collection"}</span>
        </Button>
      )}
    >
      {() => (
        <>
          {list.map((n) => (
            <MenuItem key={n} icon={<Folder />} label={n} check={value.includes(n)} onClick={() => setInCollection(id, n, !value.includes(n))} />
          ))}
          {list.length > 0 && <div className="-mx-1 my-1 h-px bg-border" />}
          <form
            className="p-1"
            onSubmit={(e) => {
              e.preventDefault();
              if (text.trim()) setInCollection(id, text, true);
              setText("");
            }}
          >
            <TextInput value={text} onChange={(e) => setText(e.target.value)} placeholder="New collection" aria-label="New collection" />
          </form>
        </>
      )}
    </Popover>
  );
}

const s = (v: unknown) => (v === undefined || v === null ? "" : String(v));

/** NPC fields without the portrait: pictures belong to a manual, not to the library. */
function NpcFields({ d, set }: { d: Data; set: (k: string | Data, v?: unknown) => void }) {
  const s = (k: string) => (d[k] === undefined ? "" : String(d[k]));
  return (
    <>
      <Group>Players see</Group>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Name"><TextInput value={s("name")} onChange={(e) => set("name", e.target.value)} /></Field>
        <Field label="Role"><TextInput value={s("role")} onChange={(e) => set("role", e.target.value)} placeholder="Who they are in one line" /></Field>
      </div>
      <Field label="Look"><AutoText value={s("look")} onChange={(v) => set("look", v)} placeholder="What the players notice first" /></Field>
      <Group>DM only</Group>
      <Field label="Stats"><StatsPicker value={s("stats")} onChange={(v) => set("stats", v)} creatures={[]} /></Field>
      <Field label="Wants"><AutoText value={s("wants")} onChange={(v) => set("wants", v)} placeholder="What drives them" /></Field>
      <Field label="Voice"><AutoText value={s("voice")} onChange={(v) => set("voice", v)} placeholder="How to play them" /></Field>
      <Field label="Secret"><AutoText value={s("secret")} onChange={(v) => set("secret", v)} placeholder="What only the DM knows" /></Field>
    </>
  );
}

/** A handout: a title and the text the players get, as the manual prints it (Markdown allowed). */
function HandoutFields({ d, set }: { d: Data; set: (k: string | Data, v?: unknown) => void }) {
  return (
    <>
      <Field label="Title"><TextInput value={s(d.name)} onChange={(e) => set("name", e.target.value)} placeholder="A letter sealed with black wax" /></Field>
      <Field label="Text"><AutoText value={s(d.text)} onChange={(v) => set("text", v)} placeholder="What the players read" className="min-h-40" /></Field>
    </>
  );
}
