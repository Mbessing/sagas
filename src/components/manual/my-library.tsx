"use client";

import * as React from "react";
import { Download, Lock, Plus, Search, Trash2, Upload } from "lucide-react";
import { Button, Field, MenuItem, Popover, Segmented, TextInput } from "./ui";
import { AutoText, Group, ItemForm, SpellForm, StatBlockForm, StatsPicker, type Data } from "./block-forms";
import { SrdEntryView, SrdPicker, type SrdEntry } from "./srd-library";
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
const SRD_CAT = { statblock: "monsters", spell: "spells", item: "items" } as const;

/**
 * The author's own library: a list on the left, the open entry's form on the right. Every change is kept
 * at once, in this browser only. Entries can start blank or as a copy of an SRD entry.
 */
export function MyLibrary() {
  const all = useLibrary();
  const [kind, setKind] = React.useState<LibraryKind>("statblock");
  const [q, setQ] = React.useState("");
  const [openId, setOpenId] = React.useState<string | null>(null);
  const [note, setNote] = React.useState("");
  const file = React.useRef<HTMLInputElement>(null);

  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const rows = all
    .filter((e) => e.kind === kind && words.every((w) => `${e.name} ${e.meta}`.toLowerCase().includes(w)))
    .sort((a, b) => a.name.localeCompare(b.name));
  const open = all.find((e) => e.id === openId && e.kind === kind) ?? rows[0];
  const count = (k: LibraryKind) => all.filter((e) => e.kind === k).length;

  React.useEffect(() => {
    if (!note) return;
    const t = setTimeout(() => setNote(""), 2500);
    return () => clearTimeout(t);
  }, [note]);

  const create = (k: LibraryKind, data: Data = BLANK[k]) => {
    setKind(k);
    setQ("");
    setOpenId(addToLibrary(k, data));
  };
  const set = (k: string | Data, v?: unknown) => {
    if (!open) return;
    setOpenId(open.id); // keep this entry open while a rename re-sorts the list
    const next: Data = { ...open.data };
    for (const [key, val] of Object.entries(typeof k === "string" ? { [k]: v } : k)) {
      if (val === "" || val === undefined || (Array.isArray(val) && !val.length)) delete next[key];
      else next[key] = val;
    }
    saveToLibrary(open.kind, next, open.id);
  };
  const fill = (e: SrdEntry) => {
    if (!open) return;
    saveToLibrary(open.kind, e.data, open.id);
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex flex-wrap items-center gap-2 border-b border-border px-3 py-2">
        <Segmented
          value={kind}
          onChange={(k) => (setKind(k), setOpenId(null))}
          options={LIBRARY_KINDS.map((k) => ({ id: k.id, label: count(k.id) ? `${k.label} ${count(k.id)}` : k.label }))}
        />
        <span className="ml-auto inline-flex items-center gap-1 text-[12px] text-muted-foreground">
          {note || (
            <>
              <Lock className="size-3.5" /> Private. Kept in this browser only.
            </>
          )}
        </span>
        <Button variant="ghost" onClick={() => file.current?.click()}>
          <Upload /> Import
        </Button>
        <Button variant="ghost" onClick={exportLibrary} disabled={!all.length}>
          <Download /> Export
        </Button>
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
      </div>

      <div className="flex min-h-0 flex-1">
        <div className="flex w-[34%] min-w-[220px] shrink-0 flex-col border-r border-border">
          <label className="flex items-center gap-2 border-b border-border px-3">
            <Search className="size-4 shrink-0 text-muted-foreground" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={`Search ${LIBRARY_KINDS.find((k) => k.id === kind)!.label.toLowerCase()}`}
              className="h-10 min-w-0 flex-1 bg-transparent text-[14px] outline-none placeholder:text-muted-foreground"
            />
          </label>
          <ul className="min-h-0 flex-1 overflow-y-auto p-1">
            {!rows.length && (
              <li className="px-3 py-6 text-[13px] text-muted-foreground">
                {q.trim() ? <>Nothing matches “{q}”.</> : <>Nothing saved yet.</>}
              </li>
            )}
            {rows.map((e) => (
              <li key={e.id}>
                <button
                  type="button"
                  onClick={() => setOpenId(e.id)}
                  className={cn("flex w-full flex-col rounded-md px-3 py-1.5 text-left", e.id === open?.id ? "bg-muted" : "hover:bg-muted/60")}
                >
                  <span className="truncate text-[14px] font-medium">{e.name}</span>
                  {e.meta && <span className="truncate text-[12px] text-muted-foreground">{e.meta}</span>}
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex min-w-0 flex-1">
          {open ? (
            <>
              <div className="min-w-0 flex-1 overflow-y-auto">
                <div className="mx-auto max-w-2xl space-y-3 px-5 py-4">
                  <div className="flex items-center gap-2">
                    {open.kind !== "npc" ? (
                      <div className="min-w-0 flex-1">
                        <SrdPicker key={open.id} cat={SRD_CAT[open.kind]} onPick={fill} placeholder="Copy from SRD" />
                      </div>
                    ) : (
                      <div className="flex-1" />
                    )}
                    <Button variant="ghost" onClick={() => (removeFromLibrary(open.id), setOpenId(null))}>
                      <Trash2 /> Delete
                    </Button>
                  </div>
                  {open.kind === "statblock" ? (
                    <StatBlockForm d={open.data} set={set} />
                  ) : open.kind === "spell" ? (
                    <SpellForm d={open.data} set={set} />
                  ) : open.kind === "item" ? (
                    <ItemForm d={open.data} set={set} />
                  ) : (
                    <NpcFields d={open.data} set={set} />
                  )}
                </div>
              </div>
              <aside className="hidden w-[38%] max-w-md shrink-0 overflow-y-auto border-l border-border px-5 py-4 xl:block">
                <SrdEntryView e={{ id: `lib-${open.id}`, name: open.name, meta: open.meta, kind: open.kind, data: open.data }} />
              </aside>
            </>
          ) : (
            <div className="grid flex-1 place-items-center p-6 text-center">
              <div className="max-w-xs space-y-3">
                <p className="text-[14px] text-muted-foreground">Your own creatures, NPCs, spells and items, ready in every manual.</p>
                <Button variant="primary" onClick={() => create(kind)}>
                  <Plus /> New {LIBRARY_KINDS.find((k) => k.id === kind)!.one.toLowerCase()}
                </Button>
              </div>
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
