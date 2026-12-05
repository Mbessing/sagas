"use client";

import * as React from "react";
import { dump } from "js-yaml";
import Link from "next/link";
import { Check, ChevronDown, ChevronLeft, Lock, Plus, Search, Settings2, Trash2, X } from "lucide-react";
import { Button, Dialog, IconButton, MenuItem, Popover, TextInput, Tip } from "./ui";
import { FACETS, facetValues } from "@/lib/manual/library-facets";
import { cn } from "@/lib/utils";
import { PrintView, useLibraryTheme } from "./print-view";
import { addCollection, removeCollection, renameCollection, useCollections, useLibrary, type LibraryEntry, type LibraryKind } from "@/lib/manual/library";

/**
 * The SRD library: every SRD monster, spell, magic item and condition, searchable and ready to insert as
 * a block. The data is plain JSON in public/srd/<2014|2024>/ (made by scripts/srd-import.py) and loads
 * only when the library opens. Inserted blocks carry "source: SRD 5.x", which adds the CC-BY
 * attribution to the end of the manual.
 */
export type SrdEntry = Entry;
type Entry = { id: string; name: string; meta: string; kind: LibraryKind | "rule"; data: Record<string, unknown> };
export type SrdCategory = Category;
type Category = "monsters" | "spells" | "items" | "conditions" | "classes" | "species" | "backgrounds" | "feats" | "equipment" | "rules";
type Version = "2014" | "2024";
/** The library kind that matches an SRD category (conditions have none). */
export const LIBRARY_OF: Partial<Record<Category, LibraryKind>> = { monsters: "statblock", spells: "spell", items: "item" };
const asEntry = (e: LibraryEntry): Entry => ({ id: `lib-${e.id}`, name: e.name, meta: e.meta, kind: e.kind, data: e.data });

const VERSION_KEY = "sagas-srd-version";
const cache = new Map<string, Promise<Entry[]>>();
const load = (v: Version, c: Category) => {
  const key = `${v}/${c}`;
  if (!cache.has(key)) cache.set(key, fetch(`/srd/${key}.json`).then((r) => (r.ok ? r.json() : [])));
  return cache.get(key)!;
};

/** The block text for an entry, in the same shape as a block written by hand. */
export function srdBlock(e: Entry) {
  if (e.kind === "handout") {
    const { name, text } = e.data as { name?: string; text?: string };
    return `:::handout ${name ?? ""}\n${text ?? ""}\n:::\n`;
  }
  if (e.kind === "rule" && e.data.group) {
    // Reference text (a class, a species, a feat, a rule): set as the manual's own text under a heading, as a
    // rulebook prints it, not squeezed into a box.
    const { name, text, source } = e.data as { name: string; text: string; source: string };
    return `### ${name}\n\n*${e.meta}*\n\n${text}\n\n<!-- ${source} -->\n`;
  }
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
    .slice(0, 800);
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
        if (lines.every((l) => /^[-*•] /.test(l))) {
          return (
            <ul key={i} className="my-2 list-disc space-y-1 pl-5">
              {lines.map((l, k) => (
                <li key={k}><Inline text={l.slice(2)} /></li>
              ))}
            </ul>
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
export function SrdEntryView({ e, bare }: { e: Entry; /** Without the source line (shown elsewhere). */ bare?: boolean }) {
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
          {["str", "dex", "con", "int", "wis", "cha"].some((k) => d[k] !== undefined && d[k] !== "") && (
            <div className="my-3 grid grid-cols-6 rounded-md border border-border text-center text-[12.5px]">
              {["str", "dex", "con", "int", "wis", "cha"].map((k) => (
                <div key={k} className="py-1.5">
                  <div className="font-semibold uppercase">{k}</div>
                  <div>{d[k] === undefined || d[k] === "" || isNaN(Number(d[k])) ? "—" : `${s(k)} (${mod(Number(d[k]))})`}</div>
                </div>
              ))}
            </div>
          )}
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
      {bare ? null : e.id.startsWith("lib-") ? (
        <p className="mt-6 flex items-center gap-1 text-[11.5px] text-muted-foreground"><Lock className="size-3" /> Mine, private to you{s("source") && ` · from ${s("source")}`}</p>
      ) : (
        <p className="mt-6 text-[11.5px] text-muted-foreground">{s("source")} · CC-BY 4.0</p>
      )}
    </article>
  );
}

/* ---------- one Library: the SRD and the author's own entries together ---------- */

export type LibCat =
  | "monsters" | "npcs" | "characters" | "locations" | "factions" | "traps" | "items" | "spells" | "handouts"
  | "classes" | "species" | "backgrounds" | "feats" | "conditions" | "rules";
export type SourceFilter = "all" | "mine" | "srd";
/** The Library's categories, with where each comes from: the SRD, the author's own library, or both. */
/**
 * Four groups, by what a DM looks for: the adventure (cast, places, traps, handouts), items and spells,
 * the players' side (pre-made characters and the SRD's player options), and the rules.
 */
export type LibGroup = "adventure" | "loot" | "players" | "rules";
// Grouped by what a DM looks for: the adventure's cast and places, the loot, the players' side, the rules.
export const LIB_GROUPS: { id: LibGroup; label: string }[] = [
  { id: "adventure", label: "Adventure" },
  { id: "loot", label: "Items & spells" },
  { id: "players", label: "Players" },
  { id: "rules", label: "Rules" },
];
export const LIB_CATS: { id: LibCat; label: string; one: string; group: LibGroup; srd?: Category; also?: Category; mine?: LibraryKind }[] = [
  { id: "monsters", label: "Creatures", one: "Creature", group: "adventure", srd: "monsters", mine: "statblock" },
  { id: "npcs", label: "NPCs", one: "NPC", group: "adventure", mine: "npc" },
  { id: "locations", label: "Locations", one: "Location", group: "adventure", mine: "location" },
  { id: "factions", label: "Factions", one: "Faction", group: "adventure", mine: "faction" },
  { id: "traps", label: "Traps & hazards", one: "Trap or hazard", group: "adventure", mine: "trap" },
  { id: "handouts", label: "Handouts", one: "Handout", group: "adventure", mine: "handout" },
  // Magic items and mundane gear in one place (a Magic / Mundane filter tells them apart).
  { id: "items", label: "Items", one: "Item", group: "loot", srd: "items", also: "equipment", mine: "item" },
  { id: "spells", label: "Spells", one: "Spell", group: "loot", srd: "spells", mine: "spell" },
  { id: "characters", label: "Characters", one: "Character", group: "players", mine: "character" },
  { id: "classes", label: "Classes", one: "Class", group: "players", srd: "classes" },
  { id: "species", label: "Species", one: "Species", group: "players", srd: "species" },
  { id: "backgrounds", label: "Backgrounds", one: "Background", group: "players", srd: "backgrounds" },
  { id: "feats", label: "Feats", one: "Feat", group: "players", srd: "feats" },
  { id: "conditions", label: "Conditions", one: "Condition", group: "rules", srd: "conditions" },
  { id: "rules", label: "Rules glossary", one: "Rule", group: "rules", srd: "rules" },
];
export const SOURCES: { id: SourceFilter; label: string; tip?: string }[] = [
  { id: "all", label: "All" },
  { id: "mine", label: "Mine", tip: "Your own entries, private to you" },
  { id: "srd", label: "SRD" },
];
/** "Creatures" → "creatures", but "NPCs" stays. */
export const lower = (s: string) => (/^[A-Z]{2}/.test(s) ? s : s.toLowerCase());
export const isMine = (e: Entry) => e.id.startsWith("lib-");

/** The rules version the author last picked, kept across pages. */
export function useRulesVersion(): [Version, (v: Version) => void] {
  const [version, setVersion] = React.useState<Version>("2014");
  React.useEffect(() => setVersion(readVersion()), []); // eslint-disable-line react-hooks/set-state-in-effect
  return [
    version,
    (v) => {
      setVersion(v);
      try {
        localStorage.setItem(VERSION_KEY, v);
      } catch {}
    },
  ];
}
export const VERSIONS: { id: Version; label: string; tip: string }[] = [
  { id: "2014", label: "2014", tip: "2014 rules (SRD 5.1)" },
  { id: "2024", label: "2024", tip: "2024 rules (SRD 5.2)" },
];

/**
 * The rows of one category: the author's own entries first (by name), then the SRD's.
 * rows is null while the SRD part loads.
 */
export function useLibraryRows(cat: LibCat, source: SourceFilter, version: Version, q: string) {
  const c = LIB_CATS.find((x) => x.id === cat)!;
  const library = useLibrary();
  const [srd, setSrd] = React.useState<Entry[] | null>(null);
  const wantSrd = source !== "mine" && !!c.srd;
  React.useEffect(() => {
    if (!wantSrd || !c.srd) return;
    let live = true;
    Promise.all([load(version, c.srd), c.also ? load(version, c.also) : Promise.resolve([])]).then(
      ([a, b]) => live && setSrd(b.length ? [...a, ...b].sort((x, y) => x.name.localeCompare(y.name)) : a),
    );
    return () => {
      live = false;
      setSrd(null);
    };
  }, [wantSrd, version, c.srd, c.also]);
  const mine =
    source !== "srd" && c.mine
      ? filterRows(library.filter((e) => e.kind === c.mine).map(asEntry), q, "spells").sort((a, b) => (q.trim() ? 0 : a.name.localeCompare(b.name)))
      : [];
  const rows = wantSrd && srd === null ? null : [...mine, ...(wantSrd ? filterRows(srd, q, c.srd!) : [])];
  return { rows, mine: mine.length, cat: c };
}

/** A small "Mine" tag on the author's own entries. */
export function MineTag() {
  return <span className="shrink-0 rounded bg-muted px-1.5 py-px text-[11px] font-medium text-muted-foreground">Mine</span>;
}

/** A filter as a compact menu button: "Type", or "Type: Dragon" once one is picked. */
export function FilterChip({ label, value, options, onChange }: { label: string; value: string; options: { value: string; count: number }[]; onChange: (v: string) => void }) {
  return (
    <Popover
      width={220}
      trigger={({ toggle, open }) =>
        value ? (
          <span className="inline-flex h-7 shrink-0 items-center rounded-md border border-foreground/25 bg-muted text-[12.5px] font-medium text-foreground">
            <button type="button" onClick={toggle} aria-expanded={open} aria-label={`${label}: ${value}`} className="h-full max-w-[120px] truncate pl-2 pr-1">
              {value}
            </button>
            <button type="button" onClick={() => onChange("")} aria-label={`Clear ${label.toLowerCase()}`} className="grid h-full place-items-center pl-0.5 pr-1.5 text-muted-foreground hover:text-foreground">
              <X className="size-3.5" />
            </button>
          </span>
        ) : (
          <button
            type="button"
            onClick={toggle}
            aria-expanded={open}
            className="inline-flex h-7 shrink-0 items-center gap-1 rounded-md border border-border px-2 text-[12.5px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground aria-expanded:bg-muted"
          >
            {label}
            <ChevronDown className="size-3.5" />
          </button>
        )
      }
    >
      {(close) => (
        <div className="max-h-72 overflow-y-auto">
          <MenuItem label={`Any ${label.toLowerCase()}`} check={!value} onClick={() => (onChange(""), close())} />
          {options.map((o) => (
            <MenuItem key={o.value} label={o.value} suffix={String(o.count)} check={value === o.value} onClick={() => (onChange(o.value), close())} />
          ))}
        </div>
      )}
    </Popover>
  );
}

/* ---------- the Collections filter: SRD, Unsorted and your own collections, pick any ---------- */

/** "srd", "unsorted" (your entries in no collection) or "c:<name>". Empty means everything. */
export type CollectionPick = string[];

/** Whether an entry is in what's picked. own = its library record, for your own entries. */
export function inPicked(picked: CollectionPick, e: Entry, own?: { collections?: string[] }) {
  if (!picked.length) return true;
  if (!isMine(e)) return picked.includes("srd");
  const cs = own?.collections ?? [];
  return cs.length ? cs.some((c) => picked.includes(`c:${c}`)) : picked.includes("unsorted");
}

function Box({ on }: { on: boolean }) {
  return (
    <span aria-hidden className={cn("grid size-4 shrink-0 place-items-center rounded-[4px] border", on ? "border-foreground bg-foreground text-background" : "border-muted-foreground/50")}>
      {on && <Check className="size-3" strokeWidth={3} />}
    </span>
  );
}

/**
 * One filter for where entries come from: the SRD (built in, read-only), Unsorted, and each of your
 * collections, each with a count; tick any number. New and Manage collections sit at the bottom.
 */
export function CollectionsFilter({
  picked,
  onChange,
  rows,
  srdLabel,
  mine,
}: {
  picked: CollectionPick;
  onChange: (p: CollectionPick) => void;
  /** The category's entries (before this filter), for the counts. */
  rows: Entry[];
  /** "SRD 5.1", or undefined when the category has no SRD entries. */
  srdLabel?: string;
  /** Whether the category has your own entries. */
  mine: boolean;
}) {
  const library = useLibrary();
  const collections = useCollections();
  const [adding, setAdding] = React.useState(false);
  const [text, setText] = React.useState("");
  const [manage, setManage] = React.useState(false);
  const own = new Map(library.map((x) => [`lib-${x.id}`, x]));
  const count = (id: string) => rows.filter((e) => inPicked([id], e, own.get(e.id))).length;
  const options = [
    ...(srdLabel ? [{ id: "srd", label: srdLabel, locked: true }] : []),
    ...(mine ? [{ id: "unsorted", label: "Unsorted", locked: false }] : []),
    ...(mine ? collections.map((n) => ({ id: `c:${n}`, label: n, locked: false })) : []),
  ];
  const toggle = (id: string) => onChange(picked.includes(id) ? picked.filter((x) => x !== id) : [...picked, id]);
  const names = picked.map((id) => options.find((o) => o.id === id)?.label).filter(Boolean) as string[];
  const add = () => {
    const n = addCollection(text);
    if (n && !picked.includes(`c:${n}`)) onChange([...picked, `c:${n}`]);
    setText("");
    setAdding(false);
  };
  if (options.length < 2 && !mine) return null;
  return (
    <>
      <Popover
        width={248}
        trigger={({ toggle: open, open: isOpen }) =>
          names.length ? (
            <span className="inline-flex h-7 shrink-0 items-center rounded-md border border-foreground/25 bg-muted text-[12.5px] font-medium text-foreground">
              <button type="button" onClick={open} aria-expanded={isOpen} className="flex h-full max-w-[150px] items-center gap-1.5 pl-2 pr-1">
                <span className="truncate">{names.length === 1 ? names[0] : `${names.length} collections`}</span>
              </button>
              <button type="button" onClick={() => onChange([])} aria-label="Show all collections" className="grid h-full place-items-center pl-0.5 pr-1.5 text-muted-foreground hover:text-foreground">
                <X className="size-3.5" />
              </button>
            </span>
          ) : (
            <button
              type="button"
              onClick={open}
              aria-expanded={isOpen}
              className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-md border border-border px-2 text-[12.5px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground aria-expanded:bg-muted"
            >
              Collections <ChevronDown className="size-3.5" />
            </button>
          )
        }
      >
        {(close) => (
          <div>
            <div className="max-h-72 overflow-y-auto">
              {options.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  role="menuitemcheckbox"
                  aria-checked={picked.includes(o.id)}
                  onClick={() => toggle(o.id)}
                  className="flex h-8 w-full items-center gap-2.5 rounded-md px-2 text-left text-[13px] hover:bg-muted"
                >
                  <Box on={picked.includes(o.id)} />
                  <span className={cn("flex-1 truncate", o.id === "unsorted" && "text-muted-foreground")}>{o.label}</span>
                  {o.locked && (
                    <Tip label="Built in, read-only">
                      <Lock className="size-3.5 text-muted-foreground" />
                    </Tip>
                  )}
                  <span className="w-7 text-right text-[12px] tabular-nums text-muted-foreground">{count(o.id)}</span>
                </button>
              ))}
            </div>
            <div className="-mx-1 my-1 h-px bg-border" />
            {adding ? (
              <form className="p-1" onSubmit={(e) => (e.preventDefault(), add())}>
                <input
                  autoFocus
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  onBlur={() => (text.trim() ? add() : setAdding(false))}
                  onKeyDown={(e) => e.key === "Escape" && (e.stopPropagation(), setAdding(false))}
                  placeholder="Collection name"
                  className="h-8 w-full rounded-md border border-foreground/30 bg-background px-2.5 text-[13px] outline-none"
                />
              </form>
            ) : (
              <MenuItem icon={<Plus />} label="New collection" onClick={() => setAdding(true)} />
            )}
            {collections.length > 0 && <MenuItem icon={<Settings2 />} label="Manage collections" onClick={() => (close(), setManage(true))} />}
          </div>
        )}
      </Popover>
      <ManageCollections open={manage} onClose={() => setManage(false)} onRenamed={(from, to) => onChange(picked.map((p) => (p === `c:${from}` ? `c:${to}` : p)))} />
    </>
  );
}

/** Rename and delete collections. Deleting one keeps its entries. */
function ManageCollections({ open, onClose, onRenamed }: { open: boolean; onClose: () => void; onRenamed: (from: string, to: string) => void }) {
  const collections = useCollections();
  const library = useLibrary();
  return (
    <Dialog open={open} title="Collections" onClose={onClose} width={420} footer={<Button variant="primary" onClick={onClose}>Done</Button>}>
      <ul className="space-y-1.5">
        {collections.map((n) => (
          <li key={n} className="flex items-center gap-2">
            <TextInput
              defaultValue={n}
              aria-label={`Rename ${n}`}
              onBlur={(e) => {
                const to = e.target.value.trim();
                if (to && to !== n) {
                  renameCollection(n, to);
                  onRenamed(n, to);
                } else e.target.value = n;
              }}
              onKeyDown={(e) => e.key === "Enter" && (e.currentTarget as HTMLInputElement).blur()}
              className="flex-1"
            />
            <span className="w-16 text-right text-[12px] text-muted-foreground">{((k) => `${k} ${k === 1 ? "entry" : "entries"}`)(library.filter((x) => x.collections?.includes(n)).length)}</span>
            <IconButton label="Delete collection (keeps its entries)" onClick={() => removeCollection(n)}>
              <Trash2 />
            </IconButton>
          </li>
        ))}
        {!collections.length && <li className="text-[13px] text-muted-foreground">No collections.</li>}
      </ul>
    </Dialog>
  );
}

/** The rules version as a compact menu button. */
function RulesChip({ value, onChange }: { value: Version; onChange: (v: Version) => void }) {
  return (
    <Popover
      align="end"
      width={200}
      trigger={({ toggle, open }) => (
        <button type="button" onClick={toggle} aria-expanded={open} className="inline-flex h-7 shrink-0 items-center gap-1 rounded-md px-2 text-[12.5px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground aria-expanded:bg-muted">
          {value} rules <ChevronDown className="size-3.5" />
        </button>
      )}
    >
      {(close) => (
        <>
          {VERSIONS.map((v) => (
            <MenuItem key={v.id} label={v.tip} check={value === v.id} onClick={() => (onChange(v.id), close())} />
          ))}
        </>
      )}
    </Popover>
  );
}

/**
 * The Library as a drawer beside the pages: search and browse a list, open an entry to read it in full,
 * and insert it at the cursor. Insert is on every row (on hover) and on the open entry.
 */
export function SrdPanel({ onInsert, onClose }: { onInsert: (text: string) => void; onClose: () => void }) {
  const look = useLibraryTheme();
  const [cat, setCat] = React.useState<LibCat>("monsters");
  const [picked, setPicked] = React.useState<CollectionPick>([]);
  const library = useLibrary();
  const [version, setVersion] = useRulesVersion();
  const [q, setQ] = React.useState("");
  const [sel, setSel] = React.useState(0);
  const [open, setOpen] = React.useState<Entry | null>(null);
  const [done, setDone] = React.useState<string | null>(null);
  const list = React.useRef<HTMLUListElement>(null);
  const search = React.useRef<HTMLInputElement>(null);
  const listTop = React.useRef(0);
  const [filters, setFilters] = React.useState<Record<string, string>>({});
  const { rows: all, cat: c } = useLibraryRows(cat, "all", version, q);
  const facets = FACETS[cat] ?? [];
  const own = new Map(library.map((x) => [`lib-${x.id}`, x]));
  const shownRows = all && all.filter((e) => inPicked(picked, e, own.get(e.id)) && facets.every((f) => !filters[f.id] || f.get(e) === filters[f.id]));
  const shown = shownRows ?? [];

  React.useEffect(() => {
    if (!done) return;
    const t = setTimeout(() => setDone(null), 1400);
    return () => clearTimeout(t);
  }, [done]);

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
  const reset = () => {
    setSel(0);
    if (list.current) list.current.scrollTop = 0;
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
              <ChevronLeft /> {c.label}
            </Button>
            <div className="ml-auto flex items-center gap-1">
              {insertButton(open, true)}
              <IconButton label="Close" onClick={onClose}>
                <X />
              </IconButton>
            </div>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto bg-muted/40 px-4 py-4">
            <PrintView block={srdBlock(open)} theme={look.theme} name={open.name} />
          </div>
          <p className="shrink-0 border-t border-border px-4 py-2 text-[12px] text-muted-foreground">
            {isMine(open) ? "Goes in at the cursor as a copy." : "Goes in at the cursor. The SRD credit is added to the end of the manual."}
          </p>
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
              placeholder={`Search ${lower(c.label)}`}
              aria-label="Search the library"
              className="h-10 min-w-0 flex-1 bg-transparent text-[14px] outline-none placeholder:text-muted-foreground"
            />
            {c.srd && <RulesChip value={version} onChange={(v) => (setVersion(v), reset())} />}
            <IconButton label="Close" onClick={onClose}>
              <X />
            </IconButton>
          </div>
          <div className="shrink-0 space-y-2 border-b border-border px-3 py-2">
            <select
              value={cat}
              onChange={(e) => (setCat(e.target.value as LibCat), setFilters({}), setPicked([]), reset())}
              aria-label="Category"
              className="h-8 w-full rounded-lg border border-input bg-background px-2.5 text-[13px] font-medium outline-none focus-visible:border-foreground/40"
            >
              {LIB_GROUPS.map(({ id: g, label }) => (
                <optgroup key={g} label={label}>
                  {LIB_CATS.filter((x) => x.group === g).map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.label}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
            {(!!c.mine || facets.length > 0) && (
              <div className="flex flex-wrap items-center gap-1.5">
                <CollectionsFilter picked={picked} onChange={(p) => (setPicked(p), reset())} rows={all ?? []} srdLabel={c.srd ? (version === "2024" ? "SRD 5.2" : "SRD 5.1") : undefined} mine={!!c.mine} />
                {facets.map((f) => (
                  <FilterChip key={f.id} label={f.label} value={filters[f.id] ?? ""} options={facetValues(f, all ?? [])} onChange={(v) => (setFilters((o) => ({ ...o, [f.id]: v })), reset())} />
                ))}
              </div>
            )}
          </div>
          <ul ref={list} className="min-h-0 flex-1 overflow-y-auto p-1">
            {shownRows === null && <li className="px-3 py-6 text-[13px] text-muted-foreground">Loading…</li>}
            {shownRows !== null && !shown.length && (
              <li className="px-3 py-6 text-[13px] text-muted-foreground">
                {q.trim() ? <>Nothing matches “{q}”.</> : <>No {lower(c.label)} of your own yet.</>}
                {c.mine && (
                  <Link href="/manual/library" target="_blank" className="mt-2 block font-medium text-foreground underline underline-offset-2">
                    Open the Library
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
                  <span className="flex items-center gap-1.5">
                    <span className="truncate text-[14px] font-medium">{e.name}</span>
                    {isMine(e) && !!c.srd && <MineTag />}
                  </span>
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
export function SrdPicker({ cat, onPick, autoFocus, placeholder }: { cat: LibCat; onPick: (e: Entry) => void; autoFocus?: boolean; placeholder?: string }) {
  const [q, setQ] = React.useState("");
  const [rows, setRows] = React.useState<Entry[] | null>(null);
  const [open, setOpen] = React.useState(false);
  const [sel, setSel] = React.useState(0);
  const [version, setVersion] = React.useState<Version>("2014");
  const box = React.useRef<HTMLDivElement>(null);
  const library = useLibrary();
  const lc = LIB_CATS.find((x) => x.id === cat);
  const libKind: LibraryKind | undefined = lc?.mine;
  const srdCat = lc?.srd ?? null;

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
  const hint = srdCat ? (placeholder ? `${placeholder} (${rules} rules)` : `Fill from SRD (${rules} rules)`) : placeholder ?? "Search your NPCs";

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
                  {i < mine.length ? "Mine" : "SRD"}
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

/** Every Library entry of every category (SRD for the rules version, plus your own), for searching them all at once.
 *  Loads only while `on` (the search is open). */
export function useLibraryIndex(version: Version, on: boolean) {
  const library = useLibrary();
  const [srd, setSrd] = React.useState<{ cat: LibCat; e: Entry }[] | null>(null);
  React.useEffect(() => {
    if (!on) return;
    let live = true;
    const jobs = LIB_CATS.flatMap((c) => [c.srd, c.also].filter((x): x is Category => !!x).map((s) => load(version, s).then((rows) => rows.map((e) => ({ cat: c.id, e })))));
    Promise.all(jobs).then((parts) => live && setSrd(parts.flat()));
    return () => {
      live = false;
    };
  }, [on, version]);
  const mine = library.flatMap((e) => {
    const c = LIB_CATS.find((x) => x.mine === e.kind);
    return c ? [{ cat: c.id, e: asEntry(e) }] : [];
  });
  return srd ? [...mine, ...srd] : null;
}

/** How well a name matches: whole name, start of the name, start of a word, anywhere; meta only last. Undefined: no match. */
export function matchRank(e: { name: string; meta: string }, q: string) {
  const t = q.trim().toLowerCase();
  const words = t.split(/\s+/).filter(Boolean);
  const name = e.name.toLowerCase();
  if (!words.length || !words.every((w) => `${name} ${e.meta.toLowerCase()}`.includes(w))) return undefined;
  if (name === t) return 0;
  if (name.startsWith(t)) return 1;
  if (new RegExp(`\\b${t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`).test(name)) return 2;
  return words.every((w) => name.includes(w)) ? 3 : 4;
}
