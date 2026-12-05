"use client";

import * as React from "react";
import { Copy, Download, Lock, MoreHorizontal, Plus, Search, Trash2, Upload } from "lucide-react";
import { Button, Field, IconButton, MenuItem, Popover, Segmented, TextInput } from "./ui";
import { AutoText, GameIconSvg, Group, IconPicker, ItemForm, SpellForm, StatBlockForm, StatsPicker, type Data } from "./block-forms";
import { pickIcon, type IconKind } from "@/lib/manual/icon-rules";
import { iconPath, loadIcons } from "@/lib/manual/game-icons";
import { LIB_CATS, MineTag, SOURCES, SrdEntryView, VERSIONS, isMine, useLibraryRows, useRulesVersion, type LibCat, type SourceFilter, type SrdEntry } from "./srd-library";
import {
  LIBRARY_KINDS,
  addToLibrary,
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

/**
 * The Library: the SRD and the author's own entries in one list, filtered by category and source.
 * Own entries come first, are tagged "Mine" and open as a form (every change is kept at once, in this
 * browser only). SRD entries open to read, and Duplicate makes an own copy to change.
 */
export function MyLibrary() {
  const all = useLibrary();
  const [cat, setCat] = React.useState<LibCat>("monsters");
  const [source, setSource] = React.useState<SourceFilter>("all");
  const [version, setVersion] = useRulesVersion();
  const [q, setQ] = React.useState("");
  const [openId, setOpenId] = React.useState<string | null>(null);
  const [note, setNote] = React.useState("");
  const file = React.useRef<HTMLInputElement>(null);
  const list = React.useRef<HTMLUListElement>(null);
  const { rows, cat: c } = useLibraryRows(cat, source, version, q);
  const shown = rows ?? [];
  const current = shown.find((e) => e.id === openId) ?? shown[0];
  const mineEntry = current && isMine(current) ? all.find((e) => `lib-${e.id}` === current.id) : undefined;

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
    setOpenId(null);
    if (list.current) list.current.scrollTop = 0;
  };
  const create = (k: LibraryKind, data: Data = BLANK[k]) => {
    const target = LIB_CATS.find((x) => x.mine === k)!;
    setCat(target.id);
    setQ("");
    if (source === "srd") setSource("all");
    setOpenId(`lib-${addToLibrary(k, data)}`);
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
    setNote(`Duplicated ${e.name}. Change it as you like.`);
  };
  const newMenu = (
    <Popover
      align="end"
      width={200}
      trigger={({ toggle, open: o }) => (
        <Button variant="primary" onClick={toggle} aria-expanded={o}>
          <Plus /> New
        </Button>
      )}
    >
      {(close) => (
        <>
          {LIBRARY_KINDS.map((k) => (
            <MenuItem key={k.id} label={k.one} onClick={() => (close(), create(k.id))} />
          ))}
        </>
      )}
    </Popover>
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex flex-wrap items-center gap-2 border-b border-border px-3 py-2">
        <Segmented value={cat} onChange={pickCat} options={LIB_CATS.map((x) => ({ id: x.id, label: x.label }))} />
        <Segmented value={source} onChange={(v) => (setSource(v), setOpenId(null))} options={SOURCES} />
        {source !== "mine" && c.srd && <Segmented value={version} onChange={(v) => (setVersion(v), setOpenId(null))} options={VERSIONS} />}
        <span className="ml-auto inline-flex items-center gap-1 text-[12px] text-muted-foreground">
          {note || (
            <>
              <Lock className="size-3.5" /> Your entries stay in this browser.
            </>
          )}
        </span>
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
              <MenuItem icon={<Upload />} label="Import…" onClick={() => (close(), file.current?.click())} />
              <MenuItem icon={<Download />} label="Export mine" onClick={() => (close(), exportLibrary())} />
            </>
          )}
        </Popover>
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
        {newMenu}
      </div>

      <div className="flex min-h-0 flex-1">
        <div className="flex w-[30%] min-w-[240px] shrink-0 flex-col border-r border-border">
          <label className="flex items-center gap-2 border-b border-border px-3">
            <Search className="size-4 shrink-0 text-muted-foreground" />
            <input
              value={q}
              onChange={(e) => (setQ(e.target.value), setOpenId(null))}
              placeholder={`Search ${c.label.toLowerCase()}`}
              className="h-10 min-w-0 flex-1 bg-transparent text-[14px] outline-none placeholder:text-muted-foreground"
            />
          </label>
          <ul ref={list} className="min-h-0 flex-1 overflow-y-auto p-1">
            {rows === null && <li className="px-3 py-6 text-[13px] text-muted-foreground">Loading…</li>}
            {rows !== null && !shown.length && (
              <li className="px-3 py-6 text-[13px] text-muted-foreground">
                {q.trim() ? <>Nothing matches “{q}”.</> : c.mine ? <>None of your own yet.</> : <>Only in the SRD.</>}
              </li>
            )}
            {shown.map((e) => (
              <li key={e.id}>
                <button
                  type="button"
                  aria-current={e.id === current?.id}
                  onClick={() => setOpenId(e.id)}
                  className={cn("flex w-full items-center gap-2.5 rounded-md px-3 py-1.5 text-left", e.id === current?.id ? "bg-muted" : "hover:bg-muted/60")}
                >
                  <EntryIcon kind={e.kind} d={e.data} />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-[14px] font-medium">{e.name}</span>
                    {e.meta && <span className="truncate text-[12px] text-muted-foreground">{e.meta}</span>}
                  </span>
                  {isMine(e) && source === "all" && <MineTag />}
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex min-w-0 flex-1">
          {mineEntry ? (
            <>
              <div className="min-w-0 flex-1 overflow-y-auto">
                <div className="mx-auto max-w-2xl space-y-3 px-5 py-4">
                  <div className="flex items-center gap-2">
                    <MineTag />
                    <span className="flex-1" />
                    {ICON_KIND[mineEntry.kind] && <IconPicker d={mineEntry.data} kind={ICON_KIND[mineEntry.kind]!} set={set} />}
                    <Button variant="ghost" onClick={() => (removeFromLibrary(mineEntry.id), setOpenId(null))}>
                      <Trash2 /> Delete
                    </Button>
                  </div>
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
              <aside className="hidden w-[38%] max-w-md shrink-0 overflow-y-auto border-l border-border px-5 py-4 xl:block">
                <SrdEntryView e={current!} />
              </aside>
            </>
          ) : current ? (
            <div className="min-w-0 flex-1 overflow-y-auto">
              <div className="mx-auto max-w-2xl px-5 py-4">
                {c.mine && (
                  <div className="mb-3 flex justify-end">
                    <Button onClick={() => duplicate(current)}>
                      <Copy /> Duplicate
                    </Button>
                  </div>
                )}
                <SrdEntryView e={current} />
              </div>
            </div>
          ) : (
            <div className="grid flex-1 place-items-center p-6 text-center">
              {c.mine && (
                <div className="max-w-xs space-y-3">
                  <p className="text-[14px] text-muted-foreground">Make your own, or duplicate one from the SRD and change it.</p>
                  <Button variant="primary" onClick={() => create(c.mine!)}>
                    <Plus /> New {c.one.toLowerCase()}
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
