"use client";

import * as React from "react";
import { ArrowUpDown, Copy, Download, Folder, Gem, HeartPulse, Info, Lock, MoreHorizontal, Pencil, Plus, Search, Skull, Trash2, Upload, UserRound, WandSparkles, X } from "lucide-react";
import { Button, Field, IconButton, MenuItem, Popover, Select, TextInput, Tip } from "./ui";
import { FACETS, SORTS, facetValues } from "@/lib/manual/library-facets";
import { AutoText, GameIconSvg, Group, IconPicker, ItemForm, SpellForm, StatBlockForm, StatsPicker, type Data } from "./block-forms";
import { pickIcon, type IconKind } from "@/lib/manual/icon-rules";
import { iconPath, loadIcons } from "@/lib/manual/game-icons";
import { FilterChip, LIB_CATS, lower, SrdEntryView, VERSIONS, isMine, useLibraryRows, useRulesVersion, type LibCat, type SourceFilter, type SrdEntry } from "./srd-library";
import {
  addCollection,
  addToLibrary,
  removeCollection,
  renameCollection,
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

/** What a new entry starts with, so the form has something to change. */
const BLANK: Record<LibraryKind, Data> = {
  statblock: { name: "New creature", size: "Medium", type: "humanoid", alignment: "neutral", ac: "12", hp: "11 (2d8 + 2)", speed: "30 ft.", str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10, cr: "1/2 (100 XP)" },
  npc: { name: "New NPC", role: "" },
  spell: { name: "New spell", level: "Level 1 Evocation", casting: "1 action", range: "60 feet", components: "V, S", duration: "Instantaneous", text: "" },
  item: { name: "New item", type: "Wondrous item", rarity: "uncommon", text: "" },
};
/** Icons as in the manual: creatures, spells and items carry one (NPCs don't). */
const ICON_KIND: Partial<Record<LibraryKind, IconKind>> = { statblock: "creature", spell: "spell", item: "item" };

/** The entry's icon in the list: the one picked, else the automatic one. */
function EntryIcon({ kind, d }: { kind: string; d: Data }) {
  const k: IconKind | undefined = kind === "rule" ? "condition" : ICON_KIND[kind as LibraryKind];
  const own = typeof d.icon === "string" ? d.icon : "";
  const id = !k || own === "none" ? "" : own || pickIcon(k, String(d.name ?? ""), String((kind === "spell" ? d.level : d.type) ?? ""));
  const [, setLoaded] = React.useState(0);
  React.useEffect(() => {
    if (id && !iconPath(id)) loadIcons([id]).then(() => setLoaded((n) => n + 1));
  }, [id]);
  if (!k) return null;
  return <span className="grid size-5 shrink-0 place-items-center text-primary">{id && <GameIconSvg id={id} className="size-[18px]" />}</span>;
}

const CAT_ICONS: Record<LibCat, React.ComponentType<{ className?: string }>> = { monsters: Skull, npcs: UserRound, spells: WandSparkles, items: Gem, conditions: HeartPulse };

/**
 * The Library: categories in a sidebar; for each, a search, the filters that fit it and a list (your own
 * entries first, then the SRD); the open entry on the right. Your own entries open as a form, kept at once
 * in this browser only. SRD entries open to read, and Duplicate makes your own copy to change.
 */
export function MyLibrary() {
  const all = useLibrary();
  const [cat, setCat] = React.useState<LibCat>("monsters");
  /** "all", "mine", "srd", or "c:<collection>". */
  const [source, setSource] = React.useState<string>("all");
  const collections = useCollections();
  const lastOpen = React.useRef<Partial<Record<LibCat, string>>>({});
  const [version, setVersion] = useRulesVersion();
  const [q, setQ] = React.useState("");
  const [filters, setFilters] = React.useState<Record<string, string>>({});
  const [sort, setSort] = React.useState("name");
  const [openId, setOpenId] = React.useState<string | null>(null);
  const [note, setNote] = React.useState("");
  const file = React.useRef<HTMLInputElement>(null);
  const list = React.useRef<HTMLUListElement>(null);
  const { rows: found, cat: c } = useLibraryRows(cat, "all", version, q);
  const both = !!c.srd && !!c.mine;
  const showSource = (both || (!!c.mine && collections.length > 0)) || !!source.startsWith("c:");
  const facets = FACETS[cat] ?? [];
  const sorts = SORTS[cat] ?? [];
  const matches = (e: SrdEntry) => facets.every((f) => !filters[f.id] || f.get(e) === filters[f.id]);
  const sortBy = sorts.find((x) => x.id === sort) ?? sorts[0];
  const order = (rows: SrdEntry[]) => (q.trim() || !sortBy ? rows : [...rows].sort(sortBy.cmp));
  const pool = found ?? [];
  const coll = source.startsWith("c:") ? source.slice(2) : "";
  const src = coll ? "mine" : c0(cat, source as SourceFilter);
  const byId = new Map(all.map((e) => [`lib-${e.id}`, e]));
  const inColl = (e: SrdEntry) => !coll || !!byId.get(e.id)?.collections?.includes(coll);
  const mineRows = src === "srd" ? [] : order(pool.filter((e) => isMine(e) && inColl(e) && matches(e)));
  const srdRows = src === "mine" ? [] : order(pool.filter((e) => !isMine(e) && matches(e)));
  const shown = [...mineRows, ...srdRows];
  const current = shown.find((e) => e.id === openId) ?? shown[0];
  const mineEntry = current && isMine(current) ? all.find((e) => `lib-${e.id}` === current.id) : undefined;
  const mineCount = (k?: LibraryKind) => (k ? all.filter((e) => e.kind === k).length : 0);
  const filtered = facets.some((f) => filters[f.id]);
  const currentId = current?.id;
  React.useEffect(() => {
    if (currentId) lastOpen.current[cat] = currentId;
  }, [cat, currentId]);

  React.useEffect(() => {
    if (!note) return;
    const t = setTimeout(() => setNote(""), 2500);
    return () => clearTimeout(t);
  }, [note]);
  React.useEffect(() => {
    list.current?.querySelector('[aria-current="true"]')?.scrollIntoView({ block: "nearest" });
  }, [openId]);

  const pickCat = (k: LibCat) => {
    setCat(k);
    setFilters({});
    setSort("name");
    setOpenId(lastOpen.current[k] ?? null); // each category opens where you left it, else on its first entry
    if (list.current) list.current.scrollTop = 0;
  };
  const create = (k: LibraryKind, data: Data = BLANK[k]) => {
    const target = LIB_CATS.find((x) => x.mine === k)!;
    if (target.id !== cat) pickCat(target.id);
    setQ("");
    setFilters({});
    if (source === "srd") setSource("all");
    setOpenId(`lib-${addToLibrary(k, data, coll ? [coll] : undefined)}`);
  };
  const set = (k: string | Data, v?: unknown) => {
    if (!mineEntry) return;
    setOpenId(`lib-${mineEntry.id}`); // keep this entry open while a rename re-sorts the list
    const next: Data = { ...mineEntry.data };
    for (const [key, val] of Object.entries(typeof k === "string" ? { [k]: v } : k)) {
      if (val === "" || val === undefined || (Array.isArray(val) && !val.length)) delete next[key];
      else next[key] = val;
    }
    saveToLibrary(mineEntry.kind, next, mineEntry.id);
  };
  const duplicate = (e: SrdEntry) => {
    if (!c.mine) return;
    create(c.mine, e.data);
    setNote(`${e.name} copied to your entries.`);
  };
  const row = (e: SrdEntry) => (
    <li key={e.id}>
      <button
        type="button"
        aria-current={e.id === current?.id}
        onClick={() => setOpenId(e.id)}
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
      {/* Categories */}
      <nav aria-label="Categories" className="flex w-52 shrink-0 flex-col border-r border-border bg-muted/30">
        <ul className="space-y-0.5 p-2">
          {LIB_CATS.map((x) => {
            const I = CAT_ICONS[x.id];
            const n = mineCount(x.mine);
            return (
              <li key={x.id}>
                <button
                  type="button"
                  aria-current={x.id === cat}
                  onClick={() => pickCat(x.id)}
                  className={cn(
                    "flex h-9 w-full items-center gap-2.5 rounded-md px-2.5 text-[14px] transition-colors",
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
        <Collections
          active={coll}
          onPick={(name) => (setSource(name && name !== coll ? `c:${name}` : "all"), setOpenId(null))}
          count={(name) => all.filter((e) => e.collections?.includes(name)).length}
        />
        <div className="mt-auto space-y-2 border-t border-border p-3">
          <Field label="Rules">
            <Select value={version} onChange={(e) => setVersion(e.target.value as typeof version)} options={VERSIONS.map((v) => ({ value: v.id, label: v.tip }))} />
          </Field>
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
      <div className="flex w-[380px] shrink-0 flex-col border-r border-border">
        <div className="space-y-2 border-b border-border p-2.5">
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
                <Button variant="primary" className="w-8 px-0" aria-label={`New ${lower(c.one)}`} onClick={() => create(c.mine!)}>
                  <Plus />
                </Button>
              </Tip>
            )}
          </div>
          {(showSource || facets.length > 0) && (
            <div className="flex flex-wrap items-center gap-1.5">
              {showSource && (
                <FilterChip
                  label="Source"
                  value={coll || (src === "mine" ? "Mine" : src === "srd" ? "SRD" : "")}
                  options={[
                    ...(c.mine ? [{ value: "Mine", count: pool.filter(isMine).length }] : []),
                    ...(c.srd ? [{ value: "SRD", count: pool.filter((e) => !isMine(e)).length }] : []),
                    ...(c.mine ? collections.map((n) => ({ value: n, count: pool.filter((e) => byId.get(e.id)?.collections?.includes(n)).length })) : []),
                  ]}
                  onChange={(v) => (setSource(v === "Mine" ? "mine" : v === "SRD" ? "srd" : v ? `c:${v}` : "all"), setOpenId(null))}
                />
              )}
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
          <span aria-live="polite">{note || (found === null ? "Loading…" : `${shown.length} ${shown.length === 1 ? lower(c.one) : lower(c.label)}`)}</span>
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
              {q.trim() || filtered ? "Nothing matches." : c.mine ? `No ${lower(c.label)} of your own yet.` : "Nothing here."}
            </li>
          )}
          {both && src === "all" && mineRows.length > 0 ? (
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
      </div>

      {/* The open entry */}
      <div className="flex min-w-0 flex-1 flex-col">
        {current && (
          <div className="flex h-12 shrink-0 items-center gap-2 border-b border-border px-4">
            {mineEntry ? (
              <span className="inline-flex items-center gap-1.5 text-[12.5px] text-muted-foreground">
                <Lock className="size-3.5" /> Yours{s(mineEntry.data.source) ? `, based on ${s(mineEntry.data.source)}` : ""}
              </span>
            ) : (
              <span className="text-[12.5px] text-muted-foreground">{s(current.data.source) || "SRD"} · CC-BY 4.0</span>
            )}
            <span className="flex-1" />
            {mineEntry ? (
              <>
                <EntryCollections id={mineEntry.id} value={mineEntry.collections ?? []} />
                {ICON_KIND[mineEntry.kind] && <IconPicker d={mineEntry.data} kind={ICON_KIND[mineEntry.kind]!} set={set} />}
                <Button variant="ghost" onClick={() => (removeFromLibrary(mineEntry.id), setOpenId(null))}>
                  <Trash2 /> Delete
                </Button>
              </>
            ) : (
              c.mine && (
                <Button onClick={() => duplicate(current)}>
                  <Copy /> Duplicate
                </Button>
              )
            )}
          </div>
        )}
        <div className="flex min-h-0 flex-1">
          {mineEntry ? (
            <>
              <div className="min-w-0 flex-1 overflow-y-auto">
                <div className="mx-auto max-w-2xl space-y-3 px-5 py-4">
                  {mineEntry.kind === "statblock" ? (
                    <StatBlockForm d={mineEntry.data} set={set} />
                  ) : mineEntry.kind === "spell" ? (
                    <SpellForm d={mineEntry.data} set={set} />
                  ) : mineEntry.kind === "item" ? (
                    <ItemForm d={mineEntry.data} set={set} />
                  ) : (
                    <NpcFields d={mineEntry.data} set={set} />
                  )}
                </div>
              </div>
              <aside aria-label="Preview" className="hidden w-[40%] max-w-md shrink-0 overflow-y-auto border-l border-border bg-muted/20 px-5 py-4 2xl:block">
                <SrdEntryView e={current!} bare />
              </aside>
            </>
          ) : current ? (
            <div className="min-w-0 flex-1 overflow-y-auto">
              <div className="mx-auto max-w-2xl px-6 py-5">
                <SrdEntryView e={current} bare />
              </div>
            </div>
          ) : (
            <div className="grid flex-1 place-items-center p-6 text-center">
              {c.mine && found !== null && (
                <div className="max-w-xs space-y-3">
                  <p className="text-[14px] text-muted-foreground">Make your own, or open an SRD entry and duplicate it.</p>
                  <Button variant="primary" onClick={() => create(c.mine!)}>
                    <Plus /> New {lower(c.one)}
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/** Collections in the sidebar: pick one to show only its entries; add, rename and delete in place. */
function Collections({ active, onPick, count }: { active: string; onPick: (name: string) => void; count: (name: string) => number }) {
  const list = useCollections();
  const [editing, setEditing] = React.useState<string | null>(null); // "" = a new one
  const [text, setText] = React.useState("");
  const start = (name: string) => (setEditing(name), setText(name));
  const done = () => {
    if (editing === "") {
      const n = addCollection(text);
      if (n) onPick(n);
    } else if (editing) {
      renameCollection(editing, text);
      if (active === editing && text.trim()) onPick(text.trim());
    }
    setEditing(null);
  };
  const input = (
    <input
      autoFocus
      value={text}
      onChange={(e) => setText(e.target.value)}
      onBlur={done}
      onKeyDown={(e) => (e.key === "Enter" ? done() : e.key === "Escape" ? setEditing(null) : null)}
      placeholder="Collection name"
      className="h-8 w-full rounded-md border border-foreground/30 bg-background px-2.5 text-[13.5px] outline-none"
    />
  );
  return (
    <div className="border-t border-border p-2">
      <div className="flex h-7 items-center pl-2.5 pr-0.5 text-[11.5px] font-medium uppercase tracking-wide text-muted-foreground">
        <span className="flex-1">Collections</span>
        <IconButton label="New collection" className="size-7" onClick={() => start("")}>
          <Plus />
        </IconButton>
      </div>
      <ul className="space-y-0.5">
        {list.map((name) =>
          editing === name ? (
            <li key={name}>{input}</li>
          ) : (
            <li key={name} className="group relative">
              <button
                type="button"
                aria-current={active === name}
                onClick={() => onPick(name)}
                className={cn(
                  "flex h-8 w-full items-center gap-2.5 rounded-md pl-2.5 pr-8 text-[13.5px] transition-colors",
                  active === name ? "bg-background font-medium text-foreground shadow-[0_0_0_1px_var(--border)]" : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                <Folder className="size-4 shrink-0" />
                <span className="flex-1 truncate text-left">{name}</span>
                <span className="text-[12px] tabular-nums text-muted-foreground group-hover:invisible">{count(name) || ""}</span>
              </button>
              <div className="absolute right-0.5 top-0.5 hidden group-hover:block has-[[aria-expanded=true]]:block">
                <Popover
                  align="end"
                  width={180}
                  trigger={({ toggle, open }) => (
                    <IconButton label="Collection options" className="size-7" onClick={toggle} aria-expanded={open}>
                      <MoreHorizontal />
                    </IconButton>
                  )}
                >
                  {(close) => (
                    <>
                      <MenuItem icon={<Pencil />} label="Rename" onClick={() => (close(), start(name))} />
                      <MenuItem icon={<Trash2 />} label="Delete" hint="Its entries stay" danger onClick={() => (close(), removeCollection(name), active === name && onPick(""))} />
                    </>
                  )}
                </Popover>
              </div>
            </li>
          ),
        )}
        {editing === "" && <li>{input}</li>}
        {!list.length && editing === null && (
          <li>
            <button type="button" onClick={() => start("")} className="h-8 w-full rounded-md px-2.5 text-left text-[13px] text-muted-foreground hover:bg-muted hover:text-foreground">
              Group entries, e.g. by campaign
            </button>
          </li>
        )}
      </ul>
    </div>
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

/** NPCs exist only as your own entries and conditions only in the SRD, so the source filter applies where both do. */
const c0 = (cat: LibCat, source: SourceFilter): SourceFilter => {
  const c = LIB_CATS.find((x) => x.id === cat)!;
  return c.srd && c.mine ? source : "all";
};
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
