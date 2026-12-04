"use client";

import * as React from "react";
import { ArrowDown, ArrowUp, Plus, Trash2, X } from "lucide-react";
import { Button, Field, IconButton, MenuItem, Popover, Select, TextArea, TextInput } from "./ui";
import { ICON_PATHS } from "@/lib/manual/srd-icons";
import { pickIcon, type IconKind } from "@/lib/manual/icon-rules";
import { iconPath, loadIconIndex, loadIcons } from "@/lib/manual/game-icons";
import { cn } from "@/lib/utils";

/**
 * The forms inside the block cards of the Visual editor. Each form gets the block's fields (`d`) and a
 * setter; the card turns every change back into the block's text, so the text stays the truth.
 */

export type Data = Record<string, unknown>;
export type Set = (k: string, v: unknown) => void;

export const str = (v: unknown) => (v === undefined || v === null ? "" : String(v));

const SCENE_TYPES = ["Social", "Combat", "Exploration", "Puzzle", "Travel", "Ending"];
export const SOUNDTRACKS = ["Tavern", "Frozen wilds", "Feast", "Deep caves", "Epic battle", "Triumph", "Mystery", "Forest", "Storm"];
const TIMES = ["10 min", "15 min", "20 min", "30 min", "35 min", "40 min", "45 min", "50 min", "60 min"];

/** A quiet group heading inside a form ("Players see", "DM only"). */
export function Group({ children }: { children: React.ReactNode }) {
  return <p className="pt-1 text-[11.5px] font-medium uppercase tracking-[.06em] text-muted-foreground">{children}</p>;
}

/** Inputs that list choices from a datalist (maps, soundtracks). Each card gets its own ids. */
function useListId(name: string) {
  return `${name}-${React.useId().replace(/:/g, "")}`;
}

/* ---------- NPC ---------- */

export function NpcForm({ d, set, creatures }: { d: Data; set: Set; creatures: string[] }) {
  const stats = str(d.stats);
  const known = stats === "" || stats === "none" || creatures.includes(stats);
  const extra = Object.keys(d).filter((k) => !["id", "name", "role", "look", "stats", "portrait", "wants", "voice", "secret", "icon"].includes(k));
  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Name"><TextInput value={str(d.name)} onChange={(e) => set("name", e.target.value)} /></Field>
        <Field label="Role"><TextInput value={str(d.role)} onChange={(e) => set("role", e.target.value)} placeholder="Who they are in one line" /></Field>
      </div>
      <Field label="Look"><TextArea value={str(d.look)} onChange={(e) => set("look", e.target.value)} placeholder="What the players notice first" /></Field>
      <Group>DM only</Group>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Wants"><TextArea value={str(d.wants)} onChange={(e) => set("wants", e.target.value)} /></Field>
        <Field label="Secret"><TextArea value={str(d.secret)} onChange={(e) => set("secret", e.target.value)} /></Field>
      </div>
      <Field label="Voice"><TextInput value={str(d.voice)} onChange={(e) => set("voice", e.target.value)} placeholder="How to play them" /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Stats">
          <Select
            value={known ? stats : "__custom"}
            onChange={(e) => set("stats", e.target.value === "__custom" ? stats || "Custom" : e.target.value)}
            options={[{ value: "", label: "None shown" }, { value: "none", label: "None (no fighting)" }, ...creatures.map((c) => ({ value: c, label: c })), { value: "__custom", label: "Other…" }]}
          />
          {!known && <TextInput className="mt-1.5" value={stats} onChange={(e) => set("stats", e.target.value)} />}
        </Field>
        <Field label="Portrait"><TextInput value={str(d.portrait)} onChange={(e) => set("portrait", e.target.value)} placeholder="/manual-images/…" /></Field>
      </div>
      {extra.map((k) => (
        <Field key={k} label={k.charAt(0).toUpperCase() + k.slice(1)}>
          <TextArea value={str(d[k])} onChange={(e) => set(k, e.target.value)} />
        </Field>
      ))}
    </>
  );
}

/* ---------- scene facts ---------- */

export function SceneForm({ d, set, maps }: { d: Data; set: Set; maps: string[] }) {
  const times = useListId("times");
  const mapList = useListId("maps");
  const sound = useListId("sound");
  return (
    <>
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,2fr)] gap-3">
        <Field label="Time"><TextInput value={str(d.time)} onChange={(e) => set("time", e.target.value)} placeholder="30 min" list={times} /></Field>
        <Field label="Type">
          <Select value={str(d.type)} onChange={(e) => set("type", e.target.value)} options={[{ value: "", label: "—" }, ...SCENE_TYPES.map((t) => ({ value: t, label: t }))]} />
        </Field>
        <Field label="Map"><TextInput value={str(d.map)} onChange={(e) => set("map", e.target.value)} list={mapList} placeholder="Map 1 · Name" /></Field>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Pocket Bard scene"><TextInput value={str(d.soundtrack)} onChange={(e) => set("soundtrack", e.target.value)} list={sound} /></Field>
        <Field label="Opening art"><TextInput value={str(d.art)} onChange={(e) => set("art", e.target.value)} placeholder="/manual-assets/art/scene.jpg" /></Field>
      </div>
      <datalist id={times}>{TIMES.map((t) => <option key={t} value={t} />)}</datalist>
      <datalist id={mapList}>{maps.map((m) => <option key={m} value={m} />)}</datalist>
      <datalist id={sound}>{SOUNDTRACKS.map((m) => <option key={m} value={m} />)}</datalist>
    </>
  );
}

/* ---------- location ---------- */

export function LocationForm({ d, set, maps }: { d: Data; set: Set; maps: string[] }) {
  const mapList = useListId("maps");
  const facts = Array.isArray(d.facts) ? d.facts.map((f) => (typeof f === "object" && f ? Object.entries(f).map(([k, v]) => `${k}: ${v}`).join(" ") : String(f))) : [];
  return (
    <>
      <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,1fr)] gap-3">
        <Field label="Name"><TextInput value={str(d.name)} onChange={(e) => set("name", e.target.value)} /></Field>
        <Field label="Map label">
          <TextInput value={str(d.map)} onChange={(e) => set("map", e.target.value)} list={mapList} placeholder="Map 1 · A" />
          <datalist id={mapList}>{maps.map((m) => <option key={m} value={m} />)}</datalist>
        </Field>
      </div>
      <Field label="Read out"><TextArea value={str(d.read)} onChange={(e) => set("read", e.target.value)} placeholder="One line for the players" /></Field>
      <ListEditor label="DM facts" items={facts} onChange={(v) => set("facts", v)} placeholder="A hazard, a use…" add="Add fact" />
    </>
  );
}

/* ---------- scaling ---------- */

export function ScaleForm({ d, set }: { d: Data; set: Set }) {
  const keys = Object.keys(d).filter((k) => k !== "id");
  const shown = keys.length ? keys : ["3", "4", "5-6"];
  return (
    <div className={cn("grid gap-3", shown.length === 3 ? "grid-cols-3" : "grid-cols-2")}>
      {shown.map((k) => (
        <Field key={k} label={`${k.replace("-", "–")} players`}>
          <TextArea value={str(d[k])} onChange={(e) => set(k, e.target.value)} />
        </Field>
      ))}
    </div>
  );
}

/* ---------- item, spell, map ---------- */

export function ItemForm({ d, set }: { d: Data; set: Set }) {
  return (
    <>
      <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,1.4fr)_minmax(0,1fr)] gap-3">
        <Field label="Name"><TextInput value={str(d.name)} onChange={(e) => set("name", e.target.value)} /></Field>
        <Field label="Type"><TextInput value={str(d.type)} placeholder="Wondrous item" onChange={(e) => set("type", e.target.value)} /></Field>
        <Field label="Rarity">
          <Select
            value={str(d.rarity)}
            onChange={(e) => set("rarity", e.target.value)}
            options={[{ value: "", label: "—" }, ...["common", "uncommon", "rare", "very rare", "legendary", "artifact"].map((r) => ({ value: r, label: r.charAt(0).toUpperCase() + r.slice(1) })), ...(d.rarity && !["common", "uncommon", "rare", "very rare", "legendary", "artifact"].includes(str(d.rarity)) ? [{ value: str(d.rarity), label: str(d.rarity) }] : [])]}
          />
        </Field>
      </div>
      <Field label="Look"><TextArea value={str(d.look)} onChange={(e) => set("look", e.target.value)} placeholder="What the players see" /></Field>
      <Field label="What it does"><TextArea value={str(d.text)} onChange={(e) => set("text", e.target.value)} /></Field>
      <Group>DM only</Group>
      <Field label="Secret"><TextArea value={str(d.secret)} onChange={(e) => set("secret", e.target.value)} /></Field>
    </>
  );
}

export function SpellForm({ d, set }: { d: Data; set: Set }) {
  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Name"><TextInput value={str(d.name)} onChange={(e) => set("name", e.target.value)} /></Field>
        <Field label="Level and school"><TextInput value={str(d.level)} placeholder="1st-level evocation" onChange={(e) => set("level", e.target.value)} /></Field>
      </div>
      <div className="grid grid-cols-4 gap-3">
        <Field label="Casting time"><TextInput value={str(d.casting)} placeholder="1 action" onChange={(e) => set("casting", e.target.value)} /></Field>
        <Field label="Range"><TextInput value={str(d.range)} placeholder="60 feet" onChange={(e) => set("range", e.target.value)} /></Field>
        <Field label="Components"><TextInput value={str(d.components)} placeholder="V, S" onChange={(e) => set("components", e.target.value)} /></Field>
        <Field label="Duration"><TextInput value={str(d.duration)} placeholder="Instantaneous" onChange={(e) => set("duration", e.target.value)} /></Field>
      </div>
      <Field label="What it does"><TextArea value={str(d.text)} onChange={(e) => set("text", e.target.value)} /></Field>
      <Field label="At higher levels"><TextArea value={str(d.higher)} onChange={(e) => set("higher", e.target.value)} /></Field>
    </>
  );
}

export function MapForm({ d, set }: { d: Data; set: Set }) {
  const areas = d.areas && typeof d.areas === "object" && !Array.isArray(d.areas) ? (d.areas as Record<string, unknown>) : {};
  return (
    <>
      <div className="grid grid-cols-[minmax(0,2.5fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.2fr)] gap-3">
        <Field label="Name"><TextInput value={str(d.name)} onChange={(e) => set("name", e.target.value)} /></Field>
        <Field label="Number"><TextInput inputMode="numeric" value={str(d.number)} onChange={(e) => set("number", e.target.value ? Number(e.target.value) || e.target.value : "")} /></Field>
        <Field label="Size"><TextInput value={str(d.size)} placeholder="A2" onChange={(e) => set("size", e.target.value)} /></Field>
        <Field label="Squares"><TextInput value={str(d.squares)} placeholder="24 × 16" onChange={(e) => set("squares", e.target.value)} /></Field>
      </div>
      <Field label="Image"><TextInput value={str(d.file)} placeholder="/manual-images/map-1.jpg" onChange={(e) => set("file", e.target.value)} /></Field>
      <ListEditor
        label="Areas"
        items={Object.values(areas).map(str)}
        marker={(i) => String.fromCharCode(65 + i)}
        onChange={(v) => set("areas", Object.fromEntries(v.map((x, i) => [String.fromCharCode(65 + i), x])))}
        placeholder="What is in this area"
        add="Add area"
      />
    </>
  );
}

/* ---------- stat block ---------- */

const SIZES = ["Tiny", "Small", "Medium", "Large", "Huge", "Gargantuan"];
const ABILITIES = ["str", "dex", "con", "int", "wis", "cha"] as const;
const mod = (n: number) => {
  const m = Math.floor((n - 10) / 2);
  return `${m >= 0 ? "+" : "−"}${Math.abs(m)}`;
};
/** Lines a stat block may have. The first few always show; the rest show once filled in, or via Add. */
const SB_LINES: { k: string; label: string; always?: boolean; hint?: string }[] = [
  { k: "saves", label: "Saving throws", hint: "Con +8, Wis +3" },
  { k: "skills", label: "Skills", always: true, hint: "Perception +3, Stealth +4" },
  { k: "vulnerabilities", label: "Damage vulnerabilities" },
  { k: "resistances", label: "Damage resistances" },
  { k: "immunities", label: "Damage immunities" },
  { k: "conditions", label: "Condition immunities" },
  { k: "senses", label: "Senses", always: true, hint: "passive Perception 10" },
  { k: "languages", label: "Languages", always: true, hint: "Common" },
];
const SB_LISTS: { k: string; label: string; always?: boolean; one: string }[] = [
  { k: "traits", label: "Traits", always: true, one: "trait" },
  { k: "actions", label: "Actions", always: true, one: "action" },
  { k: "bonus", label: "Bonus actions", one: "bonus action" },
  { k: "reactions", label: "Reactions", one: "reaction" },
  { k: "legendary", label: "Legendary actions", one: "legendary action" },
];
type Named = { name?: unknown; text?: unknown };

export function statSummary(d: Data) {
  const type = [d.size, d.type].filter(Boolean).join(" ");
  return [type, d.ac && `AC ${str(d.ac).split(" ")[0]}`, d.hp && `HP ${str(d.hp).split(" ")[0]}`, d.cr && `CR ${str(d.cr).split(" ")[0]}`].filter(Boolean).join(" · ");
}

export function StatBlockForm({ d, set }: { d: Data; set: Set }) {
  const [added, setAdded] = React.useState<string[]>([]);
  const has = (k: string) => d[k] !== undefined || added.includes(k);
  const lines = SB_LINES.filter((l) => l.always || has(l.k));
  const lists = SB_LISTS.filter((l) => l.always || (Array.isArray(d[l.k]) && (d[l.k] as unknown[]).length) || added.includes(l.k));
  const missing = [...SB_LINES.filter((l) => !lines.includes(l)), ...SB_LISTS.filter((l) => !lists.includes(l))];
  return (
    <>
      <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,1.2fr)_minmax(0,1.5fr)_minmax(0,1.5fr)] gap-3">
        <Field label="Name"><TextInput value={str(d.name)} onChange={(e) => set("name", e.target.value)} /></Field>
        <Field label="Size">
          <Select value={str(d.size)} onChange={(e) => set("size", e.target.value)} options={[...(SIZES.includes(str(d.size)) ? [] : [{ value: str(d.size), label: str(d.size) || "—" }]), ...SIZES.map((s) => ({ value: s, label: s }))]} />
        </Field>
        <Field label="Type"><TextInput value={str(d.type)} placeholder="beast" onChange={(e) => set("type", e.target.value)} /></Field>
        <Field label="Alignment"><TextInput value={str(d.alignment)} placeholder="unaligned" onChange={(e) => set("alignment", e.target.value)} /></Field>
      </div>
      <div className="grid grid-cols-4 gap-3">
        <Field label="Armor class"><TextInput value={str(d.ac)} placeholder="13 (natural armor)" onChange={(e) => set("ac", e.target.value)} /></Field>
        <Field label="Hit points"><TextInput value={str(d.hp)} placeholder="11 (2d8 + 2)" onChange={(e) => set("hp", e.target.value)} /></Field>
        <Field label="Speed"><TextInput value={str(d.speed)} placeholder="30 ft." onChange={(e) => set("speed", e.target.value)} /></Field>
        <Field label="Challenge"><TextInput value={str(d.cr)} placeholder="1/4 (50 XP)" onChange={(e) => set("cr", e.target.value)} /></Field>
      </div>
      <div className="grid grid-cols-6 gap-2 rounded-lg bg-muted/60 p-2">
        {ABILITIES.map((a) => {
          const v = d[a];
          const n = typeof v === "number" ? v : Number(v);
          return (
            <label key={a} className="flex flex-col items-center gap-1">
              <span className="text-[11.5px] font-semibold tracking-[.06em] text-muted-foreground">{a.toUpperCase()}</span>
              <TextInput
                inputMode="numeric"
                value={str(v)}
                onChange={(e) => {
                  const t = e.target.value.replace(/[^\d]/g, "").slice(0, 2);
                  set(a, t === "" ? "" : Number(t));
                }}
                className="h-8 text-center tabular-nums"
              />
              <span className="text-[12px] tabular-nums text-muted-foreground">{Number.isFinite(n) && str(v) !== "" ? mod(n) : " "}</span>
            </label>
          );
        })}
      </div>
      <div className="grid grid-cols-2 gap-3">
        {lines.map((l) => (
          <Field key={l.k} label={l.label}><TextInput value={str(d[l.k])} placeholder={l.hint} onChange={(e) => set(l.k, e.target.value)} /></Field>
        ))}
      </div>
      {lists.map((l) => (
        <NamedList key={l.k} label={l.label} one={l.one} items={Array.isArray(d[l.k]) ? (d[l.k] as Named[]) : []} onChange={(v) => set(l.k, v)} />
      ))}
      <div className="flex items-center gap-2">
        {missing.length > 0 && (
          <Popover
            width={240}
            trigger={({ toggle, open }) => (
              <Button variant="ghost" onClick={toggle} aria-expanded={open} className="-ml-2 px-2 text-muted-foreground">
                <Plus /> Add line
              </Button>
            )}
          >
            {(close) => missing.map((l) => <MenuItem key={l.k} label={l.label} onClick={() => (setAdded((a) => [...a, l.k]), close())} />)}
          </Popover>
        )}
        <Field label="Source" className="ml-auto flex items-center gap-2 [&>span]:mb-0 [&>span]:shrink-0 [&>span]:text-muted-foreground">
          <TextInput value={str(d.source)} placeholder="Own creation" onChange={(e) => set("source", e.target.value)} className="w-40" />
        </Field>
      </div>
    </>
  );
}

/** Traits, actions, reactions: a name and a text per row. */
function NamedList({ label, one, items, onChange }: { label: string; one: string; items: Named[]; onChange: (v: Named[]) => void }) {
  const upd = (i: number, k: "name" | "text", v: string) => onChange(items.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
  const move = (i: number, by: number) => {
    const next = [...items];
    const [x] = next.splice(i, 1);
    next.splice(i + by, 0, x);
    onChange(next);
  };
  return (
    <div>
      <span className="mb-1.5 block text-[12.5px] font-medium">{label}</span>
      <div className="space-y-2">
        {items.map((it, i) => (
          <div key={i} className="group/row flex gap-1.5">
            <div className="min-w-0 flex-1 space-y-1">
              <TextInput value={str(it.name)} placeholder="Name" onChange={(e) => upd(i, "name", e.target.value)} className="font-medium" />
              <TextArea rows={1} className="min-h-8" value={str(it.text)} placeholder="What it does" onChange={(e) => upd(i, "text", e.target.value)} />
            </div>
            <RowTools i={i} n={items.length} onMove={move} onRemove={() => onChange(items.filter((_, j) => j !== i))} />
          </div>
        ))}
        <Button variant="ghost" onClick={() => onChange([...items, { name: "", text: "" }])} className="-ml-2 px-2 text-muted-foreground">
          <Plus /> Add {one}
        </Button>
      </div>
    </div>
  );
}

/** Up, down and remove for one row of a list; shown on hover or focus so the form stays calm. */
function RowTools({ i, n, onMove, onRemove }: { i: number; n: number; onMove: (i: number, by: number) => void; onRemove: () => void }) {
  return (
    <div className="flex shrink-0 flex-col opacity-0 transition-opacity focus-within:opacity-100 group-hover/row:opacity-100">
      <IconButton label="Remove" onClick={onRemove}>
        <Trash2 />
      </IconButton>
      {n > 1 && (
        <>
          <IconButton label="Move up" disabled={i === 0} onClick={() => onMove(i, -1)}>
            <ArrowUp />
          </IconButton>
          <IconButton label="Move down" disabled={i === n - 1} onClick={() => onMove(i, 1)}>
            <ArrowDown />
          </IconButton>
        </>
      )}
    </div>
  );
}

export function ListEditor({ label, items, onChange, placeholder, add = "Add", marker }: { label: string; items: string[]; onChange: (v: string[]) => void; placeholder?: string; add?: string; marker?: (i: number) => string }) {
  return (
    <div>
      <span className="mb-1.5 block text-[12.5px] font-medium">{label}</span>
      <div className="space-y-1.5">
        {items.map((f, i) => (
          <div key={i} className="group/row flex items-start gap-1.5">
            {marker && <span className="w-4 shrink-0 pt-1.5 text-center text-[12.5px] font-semibold text-muted-foreground">{marker(i)}</span>}
            <TextInput value={f} placeholder={placeholder} onChange={(e) => onChange(items.map((x, j) => (j === i ? e.target.value : x)))} />
            <span className="opacity-0 transition-opacity focus-within:opacity-100 group-hover/row:opacity-100">
              <IconButton label="Remove" onClick={() => onChange(items.filter((_, j) => j !== i))}>
                <Trash2 />
              </IconButton>
            </span>
          </div>
        ))}
        <Button variant="ghost" onClick={() => onChange([...items, ""])} className="-ml-2 px-2 text-muted-foreground">
          <Plus /> {add}
        </Button>
      </div>
    </div>
  );
}

/* ---------- quick stats (line format, not YAML) ---------- */

export type QsRow = { name: string; count: string; as: string; key: string; rest: string };
export function parseQs(body: string): QsRow[] {
  return body
    .split("\n")
    .filter((l) => /^\s*-\s*\S/.test(l))
    .map((l) => l.replace(/^\s*-\s*/, "").trim())
    .map((l) => {
      const [head, ...parts] = l.split("|").map((x) => x.trim());
      const m = head.match(/^(.*?)(?:\s*[×x]\s*(\d+))?$/);
      const opt: Record<string, string> = {};
      const rest: string[] = [];
      for (const p of parts) {
        const i = p.indexOf(":");
        const k = i > 0 ? p.slice(0, i).trim().toLowerCase() : "";
        if (k === "as" || k === "key") opt[k] = p.slice(i + 1).trim();
        else rest.push(p);
      }
      return { name: (m?.[1] ?? head).trim(), count: m?.[2] ?? "", as: opt.as ?? "", key: opt.key ?? "", rest: rest.join(" | ") };
    });
}
export function writeQs(rows: QsRow[]) {
  return rows
    .map((r) => {
      const parts = [`${r.name}${r.count && r.count !== "1" ? ` ×${r.count}` : ""}`];
      if (r.as) parts.push(`as: ${r.as}`);
      if (r.key) parts.push(`key: ${r.key}`);
      if (r.rest) parts.push(r.rest);
      return "- " + parts.join(" | ");
    })
    .join("\n");
}

export function QuickStatsForm({ rows, creatures, onChange }: { rows: QsRow[]; creatures: string[]; onChange: (r: QsRow[]) => void }) {
  const list = useListId("creatures");
  const upd = (i: number, p: Partial<QsRow>) => onChange(rows.map((x, j) => (j === i ? { ...x, ...p } : x)));
  return (
    <div>
      <div className="grid grid-cols-[minmax(0,2fr)_64px_minmax(0,3fr)_32px] items-end gap-x-2 gap-y-1.5">
        <span className="text-[12.5px] font-medium">Creature</span>
        <span className="text-[12.5px] font-medium">Count</span>
        <span className="text-[12.5px] font-medium">Watch for</span>
        <span />
        {rows.map((r, i) => {
          const unknown = !creatures.includes(r.name);
          return (
            <React.Fragment key={i}>
              <div className="min-w-0">
                <TextInput value={r.name} list={list} onChange={(e) => upd(i, { name: e.target.value })} />
                {(unknown || r.as) && (
                  <Select
                    className="mt-1 text-muted-foreground"
                    aria-label="Uses the stats of"
                    value={r.as}
                    onChange={(e) => upd(i, { as: e.target.value })}
                    options={[{ value: "", label: "Uses the stats of…" }, ...creatures.map((c) => ({ value: c, label: `Stats: ${c}` }))]}
                  />
                )}
              </div>
              <TextInput inputMode="numeric" className="self-start text-center" value={r.count || "1"} onChange={(e) => upd(i, { count: e.target.value.replace(/\D/g, "") })} />
              <TextArea rows={1} className="min-h-8 self-start" value={r.key} placeholder="The one thing to remember mid-fight" onChange={(e) => upd(i, { key: e.target.value })} />
              <IconButton label="Remove" className="self-start" onClick={() => onChange(rows.filter((_, j) => j !== i))}>
                <X />
              </IconButton>
            </React.Fragment>
          );
        })}
      </div>
      <datalist id={list}>{creatures.map((c) => <option key={c} value={c} />)}</datalist>
      <Button variant="ghost" onClick={() => onChange([...rows, { name: creatures[0] ?? "Wolf", count: "", as: "", key: "", rest: "" }])} className="-ml-2 mt-1.5 px-2 text-muted-foreground">
        <Plus /> Add creature
      </Button>
    </div>
  );
}

/* ---------- the block's game icon ---------- */

const ICON_IDS = Object.keys(ICON_PATHS);
const iconLabel = (id: string) => id.replace(/-/g, " ").replace(/^./, (c) => c.toUpperCase());
export function GameIconSvg({ id, className }: { id: string; className?: string }) {
  const d = iconPath(id);
  return (
    <svg viewBox="0 0 512 512" className={className} aria-hidden="true">
      {d && <path d={d} fill="currentColor" />}
    </svg>
  );
}

/** Rough groups of the icon names, so the full set can be browsed without searching. */
const GROUPS: { id: string; label: string; re?: RegExp }[] = [
  { id: "srd", label: "Used for SRD" },
  { id: "creatures", label: "Creatures", re: /\b(dragon|wolf|bear|spider|snake|bat|troll|ogre|goblin|orc|zombie|ghost|vampire|skeleton|demon|devil|imp|golem|slime|tentacle|kraken|octopus|horse|eagle|owl|raven|crow|boar|cat|lion|tiger|shark|fish|crab|scorpion|bee|beetle|worm|griffin|hydra|unicorn|minotaur|centaur|harpy|medusa|gargoyle|ape|elephant|mammoth|frog|deer|goat|bull|dog|whale|dolphin|monster|beast|giant|fairy|wyvern|lizard|bird|insect|rat|mouse|fox|rabbit|cow|pig|sheep|squid)s?\b/ },
  { id: "people", label: "People", re: /\b(wizard|knight|bandit|guard|priest|cultist|king|queen|viking|pirate|ninja|samurai|warrior|archer|monk|soldier|thief|woman|man\b|face|person|hood|cowled|dwarf|elf|barbarian|character)s?\b/ },
  { id: "weapons", label: "Weapons and armour", re: /\b(sword|axe|bow|arrow|dagger|spear|mace|hammer|shield|armor|helm|blade|club|whip|crossbow|flail|lance|halberd|trident|gun|cannon|knife|sickle|scythe)s?\b/ },
  { id: "magic", label: "Magic", re: /\b(magic|spell|rune|orb|wand|staff|crystal|potion|portal|aura|curse|holy|pentagram|pentacle|star|moon|sun|fire|flame|ice|lightning|bolt|poison|heal|eye|cauldron|scroll|book)s?\b/ },
  { id: "items", label: "Items", re: /\b(chest|coin|gem|ring|amulet|necklace|key|lantern|rope|bag|bottle|horn|cup|goblet|crown|map|compass|candle|torch|tool|boots|glove|belt|cloak|hat|box|barrel|anvil|bell|mirror|dice|card|scroll|book)s?\b/ },
  { id: "places", label: "Places", re: /\b(castle|tower|house|bridge|cave|tree|forest|mountain|door|gate|temple|church|ruin|village|camp|tent|ship|boat|wall|stairs|island|volcano|well|throne)s?\b/ },
  { id: "all", label: "All" },
];
const PAGE = 120;

/**
 * The game icon on a creature, item or spell, as a small button in the card header that opens a picker:
 * Automatic (from the name and type), None, or any of the 4,000+ game-icons. Search and the groups work on
 * the names; the drawings load a letter at a time as they show.
 */
export function IconPicker({ d, kind, set }: { d: Data; kind: IconKind; set: Set }) {
  const [open, setOpen] = React.useState(false);
  const [q, setQ] = React.useState("");
  const [group, setGroup] = React.useState("srd");
  const [count, setCount] = React.useState(PAGE);
  const [names, setNames] = React.useState<string[]>([]);
  const [, setLoaded] = React.useState(0);
  const words = q.trim().toLowerCase().replace(/\s+/g, "-");
  const g = GROUPS.find((x) => x.id === group)!;
  const pool = words || group !== "srd" ? names : ICON_IDS;
  const list = React.useMemo(() => pool.filter((id) => (words ? id.includes(words) : g.re ? g.re.test(id) : true)), [pool, words, g]);
  const shownIds = list.slice(0, count);
  const key = shownIds.join(",");
  const own = typeof d.icon === "string" ? d.icon : d.icon === false ? "none" : "";
  const auto = pickIcon(kind, String(d.name ?? ""), String((kind === "spell" ? d.level : d.type) ?? ""));
  const shown = own === "none" ? "" : own || auto;
  React.useEffect(() => {
    if (open && !names.length) loadIconIndex().then(setNames);
  }, [open, names.length]);
  React.useEffect(() => {
    const ids = [...(open && key ? key.split(",") : []), ...(shown && !iconPath(shown) ? [shown] : [])];
    if (ids.length) loadIcons(ids).then(() => setLoaded((n) => n + 1));
  }, [open, key, shown]);
  const label = own === "none" ? "Icon: none" : own ? `Icon: ${iconLabel(own)}` : `Icon: automatic (${iconLabel(auto)})`;
  return (
    <Popover
      width={320}
      align="end"
      open={open}
      onOpenChange={setOpen}
      trigger={({ toggle, open }) => (
        <IconButton label={label} onClick={toggle} aria-expanded={open} className="text-primary hover:text-primary">
          {shown ? <GameIconSvg id={shown} className="!size-[18px]" /> : <X />}
        </IconButton>
      )}
    >
      {() => (
        <div className="space-y-2 p-1">
          <div className="flex gap-1.5">
            <Button className={cn("flex-1", !own && "bg-muted")} aria-pressed={!own} onClick={() => set("icon", "")}>Automatic</Button>
            <Button className={cn("flex-1", own === "none" && "bg-muted")} aria-pressed={own === "none"} onClick={() => set("icon", "none")}>None</Button>
          </div>
          <TextInput value={q} onChange={(e) => (setQ(e.target.value), setCount(PAGE))} placeholder={`Search ${names.length ? names.length.toLocaleString("en") : "4,000+"} icons`} />
          {!words && <Select value={group} onChange={(e) => (setGroup(e.target.value), setCount(PAGE))} options={GROUPS.map((x) => ({ value: x.id, label: x.label }))} />}
          <div className="grid max-h-64 grid-cols-7 gap-1 overflow-y-auto">
            {shownIds.map((id) => (
              <button
                key={id}
                type="button"
                title={iconLabel(id)}
                aria-label={iconLabel(id)}
                onClick={() => set("icon", id)}
                className={cn("flex aspect-square items-center justify-center rounded-md hover:bg-muted", shown === id ? "bg-muted text-primary ring-1 ring-primary" : "text-foreground")}
              >
                <GameIconSvg id={id} className="size-5" />
              </button>
            ))}
            {!list.length && <p className="col-span-7 py-2 text-[12.5px] text-muted-foreground">{names.length || !words ? "No icon called that." : "Loading…"}</p>}
            {list.length > count && (
              <Button className="col-span-7" onClick={() => setCount((c) => c + PAGE)}>
                Show more ({(list.length - count).toLocaleString("en")})
              </Button>
            )}
          </div>
          <p className="text-[12px] text-muted-foreground">From game-icons.net, credited on the last page.</p>
        </div>
      )}
    </Popover>
  );
}
