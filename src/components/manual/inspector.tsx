"use client";

import * as React from "react";
import { dump, load } from "js-yaml";
import { BookOpen, Clapperboard, Code2, Link2, Map as MapIcon, ScrollText, Gem, MessageSquareQuote, KeyRound, Lightbulb, MapPin, Music, Plus, Skull, Sparkles, Star, Swords, Trash2, UserRound, Users, WandSparkles, X } from "lucide-react";
import type { BlockAt } from "@/lib/manual/blocks";
import { slugId } from "@/lib/manual/model";
import { Button, Field, IconButton, Select, TextArea, TextInput } from "./ui";
import { SrdPicker, type SrdCategory, type SrdEntry } from "./srd-library";
import { ICON_PATHS } from "@/lib/manual/srd-icons";
import { iconPath, loadIconIndex, loadIcons } from "@/lib/manual/game-icons";
import { pickIcon, type IconKind } from "@/lib/manual/icon-rules";

/**
 * The properties panel for the block under the cursor (like Figma's right panel): proper fields
 * instead of markup. Every change is written straight back into the text, so the text stays the truth.
 */

const META: Record<string, { title: string; icon: React.ComponentType<{ className?: string }> }> = {
  npc: { title: "NPC", icon: UserRound },
  scene: { title: "Scene facts", icon: Clapperboard },
  location: { title: "Location", icon: MapPin },
  scale: { title: "Scaling", icon: Users },
  quickstats: { title: "Quick stats", icon: Swords },
  statblock: { title: "Stat block", icon: Skull },
  "read-aloud": { title: "Read-aloud", icon: MessageSquareQuote },
  tip: { title: "DM tip", icon: Lightbulb },
  cue: { title: "Soundtrack cue", icon: Music },
  sidebar: { title: "Sidebar", icon: BookOpen },
  rule: { title: "Rule box", icon: BookOpen },
  secrets: { title: "Secrets and clues", icon: KeyRound },
  rewards: { title: "Rewards", icon: Star },
  item: { title: "Item", icon: Gem },
  spell: { title: "Spell", icon: WandSparkles },
  map: { title: "Battle map", icon: MapIcon },
  handout: { title: "Handout", icon: ScrollText },
};

const SCENE_TYPES = ["Social", "Combat", "Exploration", "Puzzle", "Travel", "Ending"];
const SOUNDTRACKS = ["Tavern", "Frozen wilds", "Feast", "Deep caves", "Epic battle", "Triumph", "Mystery", "Forest", "Storm"];
const CONTAINER_TYPES = ["read-aloud", "tip", "cue", "sidebar", "rule", "secrets", "rewards", "handout"];

const yamlOut = (o: Record<string, unknown>) => dump(o, { lineWidth: -1, noRefs: true }).trimEnd();

export function Inspector({
  block,
  creatures,
  maps,
  onReplace,
  onClose,
  onShowText,
}: {
  block: BlockAt;
  creatures: string[];
  maps: string[];
  onReplace: (text: string) => void;
  onClose: () => void;
  onShowText: () => void;
}) {
  const meta = META[block.kind] ?? { title: block.kind, icon: Sparkles };
  const Icon = meta.icon;
  return (
    <aside className="flex h-full min-h-0 w-[280px] shrink-0 flex-col border-l border-border bg-background" aria-label="Block properties">
      <div className="flex h-10 shrink-0 items-center gap-2 border-b border-border pl-3 pr-1">
        <Icon className="size-4 text-muted-foreground" />
        <span className="truncate text-[13px] font-medium">{meta.title}</span>
        <div className="ml-auto flex">
          <IconButton label="Show in text" onClick={onShowText}>
            <Code2 />
          </IconButton>
          <IconButton label="Close panel" onClick={onClose}>
            <X />
          </IconButton>
        </div>
      </div>
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-3">
        {block.form === "container" ? (
          <ContainerForm block={block} onReplace={onReplace} />
        ) : block.kind === "npc" ? (
          <YamlForm block={block} onReplace={onReplace} render={(d, set) => <NpcForm d={d} set={set} creatures={creatures} />} />
        ) : block.kind === "scene" ? (
          <YamlForm block={block} onReplace={onReplace} render={(d, set) => <SceneForm d={d} set={set} maps={maps} />} />
        ) : block.kind === "location" ? (
          <YamlForm block={block} onReplace={onReplace} render={(d, set) => <LocationForm d={d} set={set} maps={maps} />} />
        ) : block.kind === "scale" ? (
          <YamlForm block={block} onReplace={onReplace} render={(d, set) => <ScaleForm d={d} set={set} />} />
        ) : block.kind === "quickstats" ? (
          <QuickStatsForm block={block} creatures={creatures} onReplace={onReplace} />
        ) : block.kind === "statblock" ? (
          <>
            <FromSrd block={block} cat="monsters" onReplace={onReplace} />
            <StatBlockForm block={block} />
            <IconField block={block} kind="creature" onReplace={onReplace} />
          </>
        ) : block.kind === "item" ? (
          <>
            <FromSrd block={block} cat="items" onReplace={onReplace} />
            <IconField block={block} kind="item" onReplace={onReplace} />
            <YamlForm block={block} onReplace={onReplace} render={(d, set) => <ItemForm d={d} set={set} />} />
          </>
        ) : block.kind === "spell" ? (
          <>
            <FromSrd block={block} cat="spells" onReplace={onReplace} />
            <IconField block={block} kind="spell" onReplace={onReplace} />
            <YamlForm block={block} onReplace={onReplace} render={(d, set) => <SpellForm d={d} set={set} />} />
          </>
        ) : block.kind === "map" ? (
          <YamlForm block={block} onReplace={onReplace} render={(d, set) => <MapForm d={d} set={set} />} />
        ) : null}
      </div>
    </aside>
  );
}

/* ---------- YAML-backed forms ---------- */

/**
 * Insert the type first, then fill it by hand or pick an SRD entry here. Picking fills every field
 * from the SRD; the block keeps its id and the parts the SRD doesn't have (what players see, the DM's secret).
 */
const KEEP = ["id", "look", "secret"];
function FromSrd({ block, cat, onReplace }: { block: BlockAt; cat: SrdCategory; onReplace: (t: string) => void }) {
  const fill = (e: SrdEntry) => {
    let old: Data = {};
    try {
      old = (load(block.body) as Data) ?? {};
    } catch {}
    // Placeholder text from a fresh block isn't worth keeping.
    const keep = (k: string) => old[k] !== undefined && !["What the players see.", "What only the DM knows."].includes(String(old[k]));
    const next: Data = { ...(keep("id") ? { id: old.id } : {}), ...e.data };
    for (const k of KEEP.slice(1)) if (keep(k)) next[k] = old[k];
    onReplace("```" + block.kind + "\n" + yamlOut(next) + "\n```");
  };
  return <SrdPicker cat={cat} onPick={fill} />;
}

type Data = Record<string, unknown>;

function YamlForm({ block, onReplace, render }: { block: BlockAt; onReplace: (t: string) => void; render: (d: Data, set: (k: string, v: unknown) => void) => React.ReactNode }) {
  let data: Data | null = null;
  let error = "";
  try {
    data = (load(block.body) as Data) ?? {};
    if (typeof data !== "object") throw new Error("not a list of fields");
  } catch (e) {
    error = (e as Error).message.split("\n")[0];
  }
  if (!data) return <p className="text-[13px] text-primary">Can&apos;t read this block: {error}</p>;
  const d = data;
  const set = (k: string, v: unknown) => {
    const next: Data = { ...d };
    if (v === "" || v === undefined || (Array.isArray(v) && !v.length)) delete next[k];
    else next[k] = v;
    onReplace("```" + block.kind + "\n" + yamlOut(next) + "\n```");
  };
  return (
    <>
      {!["scale", "spell"].includes(block.kind) && <IdField d={d} set={set} kind={block.kind} />}
      {render(d, set)}
    </>
  );
}

/** The stable id: what [[links]], Foundry and Obsidian use to find this block. */
function IdField({ d, set, kind }: { d: Data; set: (k: string, v: unknown) => void; kind: string }) {
  const suggested = kind === "scene" ? "" : slugId(String(d.name ?? ""));
  const id = typeof d.id === "string" ? d.id : "";
  const [copied, setCopied] = React.useState(false);
  return (
    <Field label="ID">
      <div className="flex gap-1">
        <TextInput value={id} placeholder={suggested || "set on save"} onChange={(e) => set("id", e.target.value.toLowerCase().replace(/[^a-z0-9-]+/g, "-"))} className="font-mono text-[12px]" />
        <IconButton
          label={copied ? "Copied" : `Copy [[${id || "id"}]]`}
          disabled={!id}
          onClick={() => {
            navigator.clipboard?.writeText(`[[${id}]]`);
            setCopied(true);
            setTimeout(() => setCopied(false), 1200);
          }}
        >
          <Link2 />
        </IconButton>
      </div>
    </Field>
  );
}

function ItemForm({ d, set }: { d: Data; set: (k: string, v: unknown) => void }) {
  return (
    <>
      <Field label="Name"><TextInput value={str(d.name)} onChange={(e) => set("name", e.target.value)} /></Field>
      <div className="grid grid-cols-2 gap-2">
        <Field label="Type"><TextInput value={str(d.type)} placeholder="Wondrous item" onChange={(e) => set("type", e.target.value)} /></Field>
        <Field label="Rarity"><TextInput value={str(d.rarity)} placeholder="uncommon" onChange={(e) => set("rarity", e.target.value)} /></Field>
      </div>
      <Section>Players</Section>
      <Field label="Look"><TextArea value={str(d.look)} onChange={(e) => set("look", e.target.value)} /></Field>
      <Field label="What it does"><TextArea rows={4} value={str(d.text)} onChange={(e) => set("text", e.target.value)} /></Field>
      <Section>DM only</Section>
      <Field label="Secret"><TextArea value={str(d.secret)} onChange={(e) => set("secret", e.target.value)} /></Field>
    </>
  );
}

function SpellForm({ d, set }: { d: Data; set: (k: string, v: unknown) => void }) {
  return (
    <>
      <Field label="Name"><TextInput value={str(d.name)} onChange={(e) => set("name", e.target.value)} /></Field>
      <Field label="Level and school"><TextInput value={str(d.level)} placeholder="1st-level evocation" onChange={(e) => set("level", e.target.value)} /></Field>
      <div className="grid grid-cols-2 gap-2">
        <Field label="Casting time"><TextInput value={str(d.casting)} placeholder="1 action" onChange={(e) => set("casting", e.target.value)} /></Field>
        <Field label="Range"><TextInput value={str(d.range)} placeholder="60 feet" onChange={(e) => set("range", e.target.value)} /></Field>
      </div>
      <Field label="Components"><TextInput value={str(d.components)} placeholder="V, S, M (a pinch of salt)" onChange={(e) => set("components", e.target.value)} /></Field>
      <Field label="Duration"><TextInput value={str(d.duration)} placeholder="Instantaneous" onChange={(e) => set("duration", e.target.value)} /></Field>
      <Field label="What it does"><TextArea rows={6} value={str(d.text)} onChange={(e) => set("text", e.target.value)} /></Field>
      <Field label="At higher levels"><TextArea rows={2} value={str(d.higher)} onChange={(e) => set("higher", e.target.value)} /></Field>
    </>
  );
}

function MapForm({ d, set }: { d: Data; set: (k: string, v: unknown) => void }) {
  const areas = d.areas && typeof d.areas === "object" && !Array.isArray(d.areas) ? (d.areas as Record<string, unknown>) : {};
  return (
    <>
      <Field label="Name"><TextInput value={str(d.name)} onChange={(e) => set("name", e.target.value)} /></Field>
      <div className="grid grid-cols-3 gap-2">
        <Field label="Number"><TextInput value={str(d.number)} onChange={(e) => set("number", e.target.value ? Number(e.target.value) || e.target.value : "")} /></Field>
        <Field label="Size"><TextInput value={str(d.size)} placeholder="A2" onChange={(e) => set("size", e.target.value)} /></Field>
        <Field label="Squares"><TextInput value={str(d.squares)} placeholder="24 × 16" onChange={(e) => set("squares", e.target.value)} /></Field>
      </div>
      <Field label="Image"><TextInput value={str(d.file)} placeholder="/manual-images/map-1.jpg" onChange={(e) => set("file", e.target.value)} /></Field>
      <ListEditor
        label="Areas"
        items={Object.values(areas).map(str)}
        onChange={(v) => set("areas", Object.fromEntries(v.map((x, i) => [String.fromCharCode(65 + i), x])))}
        placeholder="What is in this area"
      />
    </>
  );
}

/** A small group heading inside a form. */
function Section({ children }: { children: React.ReactNode }) {
  return <p className="border-t border-border pt-3 text-[12px] font-medium text-muted-foreground first:border-t-0 first:pt-0">{children}</p>;
}

const str = (v: unknown) => (v === undefined || v === null ? "" : String(v));

function NpcForm({ d, set, creatures }: { d: Data; set: (k: string, v: unknown) => void; creatures: string[] }) {
  const stats = str(d.stats);
  const known = stats === "" || stats === "none" || creatures.includes(stats);
  const extra = Object.keys(d).filter((k) => !["name", "role", "look", "stats", "portrait", "wants", "voice", "secret"].includes(k));
  return (
    <>
      <Section>Players</Section>
      <Field label="Name">
        <TextInput value={str(d.name)} onChange={(e) => set("name", e.target.value)} />
      </Field>
      <Field label="Role">
        <TextInput value={str(d.role)} onChange={(e) => set("role", e.target.value)} placeholder="Who they are in one line" />
      </Field>
      <Field label="Look">
        <TextArea rows={2} value={str(d.look)} onChange={(e) => set("look", e.target.value)} />
      </Field>
      <Section>DM only</Section>
      <Field label="Stats">
        <Select
          value={known ? stats : "__custom"}
          onChange={(e) => set("stats", e.target.value === "__custom" ? stats || "Custom" : e.target.value)}
          options={[{ value: "", label: "None shown" }, { value: "none", label: "None (no fighting)" }, ...creatures.map((c) => ({ value: c, label: c })), { value: "__custom", label: "Other…" }]}
        />
        {!known && <TextInput className="mt-1.5" value={stats} onChange={(e) => set("stats", e.target.value)} />}
      </Field>
      <Field label="Wants">
        <TextArea rows={2} value={str(d.wants)} onChange={(e) => set("wants", e.target.value)} />
      </Field>
      <Field label="Voice">
        <TextInput value={str(d.voice)} onChange={(e) => set("voice", e.target.value)} placeholder="How to play them" />
      </Field>
      <Field label="Secret">
        <TextArea rows={2} value={str(d.secret)} onChange={(e) => set("secret", e.target.value)} />
      </Field>
      <Field label="Portrait">
        <TextInput value={str(d.portrait)} onChange={(e) => set("portrait", e.target.value)} placeholder="/manual-images/…" />
      </Field>
      {extra.map((k) => (
        <Field key={k} label={k}>
          <TextArea rows={2} value={str(d[k])} onChange={(e) => set(k, e.target.value)} />
        </Field>
      ))}
    </>
  );
}

function SceneForm({ d, set, maps }: { d: Data; set: (k: string, v: unknown) => void; maps: string[] }) {
  return (
    <>
      <div className="grid grid-cols-2 gap-2">
        <Field label="Time">
          <TextInput value={str(d.time)} onChange={(e) => set("time", e.target.value)} placeholder="30 min" list="mb-times" />
        </Field>
        <Field label="Type">
          <Select value={str(d.type)} onChange={(e) => set("type", e.target.value)} options={[{ value: "", label: "—" }, ...SCENE_TYPES.map((t) => ({ value: t, label: t }))]} />
        </Field>
      </div>
      <datalist id="mb-times">{["10 min", "15 min", "20 min", "30 min", "35 min", "40 min", "45 min", "50 min", "60 min"].map((t) => <option key={t} value={t} />)}</datalist>
      <Field label="Map">
        <TextInput value={str(d.map)} onChange={(e) => set("map", e.target.value)} list="mb-maps" placeholder="Map 1 · Name" />
      </Field>
      <Field label="Pocket Bard scene">
        <TextInput value={str(d.soundtrack)} onChange={(e) => set("soundtrack", e.target.value)} list="mb-sound" />
      </Field>
      <div className="grid grid-cols-[1fr_auto] gap-2">
        <Field label="Scene art">
          <TextInput value={str(d.art)} onChange={(e) => set("art", e.target.value)} placeholder="/manual-assets/art/scene.jpg" />
        </Field>
        <Field label="Place">
          <Select value={str(d["art-at"]) || "top"} onChange={(e) => set("art-at", e.target.value === "top" ? "" : e.target.value)} options={[{ value: "top", label: "Top" }, { value: "bottom", label: "Bottom" }]} />
        </Field>
      </div>
      <datalist id="mb-maps">{maps.map((m) => <option key={m} value={m} />)}</datalist>
      <datalist id="mb-sound">{SOUNDTRACKS.map((m) => <option key={m} value={m} />)}</datalist>
    </>
  );
}

function LocationForm({ d, set, maps }: { d: Data; set: (k: string, v: unknown) => void; maps: string[] }) {
  const facts = Array.isArray(d.facts) ? d.facts.map((f) => (typeof f === "object" && f ? Object.entries(f).map(([k, v]) => `${k}: ${v}`).join(" ") : String(f))) : [];
  return (
    <>
      <Field label="Name">
        <TextInput value={str(d.name)} onChange={(e) => set("name", e.target.value)} />
      </Field>
      <Field label="Map label">
        <TextInput value={str(d.map)} onChange={(e) => set("map", e.target.value)} list="mb-maps2" placeholder="Map 1 · A" />
        <datalist id="mb-maps2">{maps.map((m) => <option key={m} value={m} />)}</datalist>
      </Field>
      <Field label="Read out">
        <TextArea rows={2} value={str(d.read)} onChange={(e) => set("read", e.target.value)} />
      </Field>
      <ListEditor label="DM facts" items={facts} onChange={(v) => set("facts", v)} placeholder="A hazard, a use…" />
    </>
  );
}

function ScaleForm({ d, set }: { d: Data; set: (k: string, v: unknown) => void }) {
  const keys = Object.keys(d).length ? Object.keys(d) : ["3", "4", "5-6"];
  return (
    <>
      {keys.map((k) => (
        <Field key={k} label={`${k.replace("-", "–")} players`}>
          <TextArea rows={2} value={str(d[k])} onChange={(e) => set(k, e.target.value)} />
        </Field>
      ))}
    </>
  );
}

function ListEditor({ label, items, onChange, placeholder }: { label: string; items: string[]; onChange: (v: string[]) => void; placeholder?: string }) {
  return (
    <div>
      <span className="mb-1.5 block text-[12.5px] font-medium">{label}</span>
      <div className="space-y-1.5">
        {items.map((f, i) => (
          <div key={i} className="flex gap-1">
            <TextArea rows={2} value={f} placeholder={placeholder} onChange={(e) => onChange(items.map((x, j) => (j === i ? e.target.value : x)))} />
            <IconButton label="Remove" onClick={() => onChange(items.filter((_, j) => j !== i))}>
              <Trash2 />
            </IconButton>
          </div>
        ))}
        <Button variant="ghost" onClick={() => onChange([...items, ""])} className="-ml-2 px-2 text-muted-foreground">
          <Plus /> Add
        </Button>
      </div>
    </div>
  );
}

/* ---------- quick stats (line format, not YAML) ---------- */

type QsRow = { name: string; count: string; as: string; key: string; rest: string };
function parseQs(body: string): QsRow[] {
  return body
    .split("\n")
    .filter((l) => /^\s*-\s*\S/.test(l)) // only "- Creature | …" rows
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
function writeQs(rows: QsRow[]) {
  const lines = rows.map((r) => {
    const parts = [`${r.name}${r.count && r.count !== "1" ? ` ×${r.count}` : ""}`];
    if (r.as) parts.push(`as: ${r.as}`);
    if (r.key) parts.push(`key: ${r.key}`);
    if (r.rest) parts.push(r.rest);
    return "- " + parts.join(" | ");
  });
  return "```quickstats\n" + lines.join("\n") + "\n```";
}

function QuickStatsForm({ block, creatures, onReplace }: { block: BlockAt; creatures: string[]; onReplace: (t: string) => void }) {
  const rows = parseQs(block.body);
  const update = (next: QsRow[]) => onReplace(writeQs(next));
  return (
    <>
      {rows.map((r, i) => {
        const named = r.as || creatures.includes(r.name);
        return (
          <div key={i} className="space-y-1.5 border-b border-border pb-3">
            <div className="flex items-end gap-1.5">
              <Field label={`Creature ${i + 1}`} className="min-w-0 flex-1">
                <TextInput value={r.name} list="mb-creatures" onChange={(e) => update(rows.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} />
              </Field>
              <Field label="Count" className="w-16">
                <TextInput inputMode="numeric" value={r.count || "1"} onChange={(e) => update(rows.map((x, j) => (j === i ? { ...x, count: e.target.value.replace(/\D/g, "") } : x)))} />
              </Field>
              <IconButton label="Remove" onClick={() => update(rows.filter((_, j) => j !== i))}>
                <Trash2 />
              </IconButton>
            </div>
            {(!named || r.as) && (
              <Field label="Uses the stats of">
                <Select
                  value={r.as}
                  onChange={(e) => update(rows.map((x, j) => (j === i ? { ...x, as: e.target.value } : x)))}
                  options={[{ value: "", label: "Pick a creature…" }, ...creatures.map((c) => ({ value: c, label: c }))]}
                />
              </Field>
            )}
            <Field label="Watch for">
              <TextInput value={r.key} placeholder="The one thing to remember mid-fight" onChange={(e) => update(rows.map((x, j) => (j === i ? { ...x, key: e.target.value } : x)))} />
            </Field>
          </div>
        );
      })}
      <datalist id="mb-creatures">{creatures.map((c) => <option key={c} value={c} />)}</datalist>
      <Button variant="ghost" onClick={() => update([...rows, { name: creatures[0] ?? "Wolf", count: "", as: "", key: "", rest: "" }])} className="-ml-2 px-2 text-muted-foreground">
        <Plus /> Add creature
      </Button>
    </>
  );
}

function StatBlockForm({ block }: { block: BlockAt }) {
  let name = "";
  try {
    name = String((load(block.body) as Data)?.name ?? "");
  } catch {}
  return (
    <>
      <p className="text-[13px] font-medium">{name || "Unnamed creature"}</p>
      <p className="text-[12.5px] text-muted-foreground">Edit the stats in the text, or start from an SRD creature above.</p>
    </>
  );
}

/* ---------- ::: containers ---------- */

function ContainerForm({ block, onReplace }: { block: BlockAt; onReplace: (t: string) => void }) {
  const write = (kind: string, arg: string, body: string) => onReplace(`:::${kind}${arg ? " " + arg : ""}\n${body}\n:::`);
  const hasTitle = block.kind !== "read-aloud";
  return (
    <>
      <Field label="Type">
        <Select value={block.kind} onChange={(e) => write(e.target.value, block.arg, block.body)} options={CONTAINER_TYPES.map((k) => ({ value: k, label: META[k].title }))} />
      </Field>
      {hasTitle && (
        <Field label={block.kind === "cue" ? "Pocket Bard scene" : "Title"}>
          <TextInput value={block.arg} placeholder={block.kind === "tip" ? "DM tip" : undefined} onChange={(e) => write(block.kind, e.target.value, block.body)} list={block.kind === "cue" ? "mb-sound2" : undefined} />
          <datalist id="mb-sound2">{SOUNDTRACKS.map((m) => <option key={m} value={m} />)}</datalist>
        </Field>
      )}
      <Field label="Text">
        <TextArea rows={8} value={block.body} onChange={(e) => write(block.kind, block.arg, e.target.value)} />
      </Field>
    </>
  );
}

/* ---------- the block's icon ---------- */

const ICON_IDS = Object.keys(ICON_PATHS);
const iconLabel = (id: string) => id.replace(/-/g, " ").replace(/^./, (c) => c.toUpperCase());
function GameIconSvg({ id, className }: { id: string; className?: string }) {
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
 * The game icon on a creature, item or spell: Automatic (picked from the name and type), None, or any of the
 * 4,000+ game-icons. Search and the groups work on the names; the drawings load a letter at a time as they show.
 */
function IconField({ block, kind, onReplace }: { block: BlockAt; kind: IconKind; onReplace: (t: string) => void }) {
  const [open, setOpen] = React.useState(false);
  const [q, setQ] = React.useState("");
  const [group, setGroup] = React.useState("srd");
  const [count, setCount] = React.useState(PAGE);
  const [names, setNames] = React.useState<string[]>([]);
  const [, setLoaded] = React.useState(0);
  let d: Data = {};
  let bad = false;
  try {
    d = (load(block.body) as Data) ?? {};
  } catch {
    bad = true;
  }
  const words = q.trim().toLowerCase().replace(/\s+/g, "-");
  const g = GROUPS.find((x) => x.id === group)!;
  const pool = words || group !== "srd" ? names : ICON_IDS;
  const list = React.useMemo(
    () => pool.filter((id) => (words ? id.includes(words) : g.re ? g.re.test(id) : true)),
    [pool, words, g],
  );
  const shownIds = list.slice(0, count);
  const key = shownIds.join(",");
  React.useEffect(() => {
    if (open && !names.length) loadIconIndex().then(setNames);
  }, [open, names.length]);
  React.useEffect(() => {
    if (open && key) loadIcons(key.split(",")).then(() => setLoaded((n) => n + 1));
  }, [open, key]);
  if (bad) return null;
  const own = typeof d.icon === "string" ? d.icon : d.icon === false ? "none" : "";
  const auto = pickIcon(kind, String(d.name ?? ""), String((kind === "spell" ? d.level : d.type) ?? ""));
  const shown = own === "none" ? "" : own || auto;
  const set = (v: string) => {
    const next: Data = { ...d };
    if (v) next.icon = v;
    else delete next.icon;
    onReplace("```" + block.kind + "\n" + yamlOut(next) + "\n```");
  };
  return (
    <div className="border-b border-border pb-3">
      <span className="mb-1.5 block text-[12.5px] font-medium">Icon</span>
      <div className="flex items-center gap-2">
        <span className="flex size-8 items-center justify-center rounded-md border border-border text-primary">
          {shown ? <GameIconSvg id={shown} className="size-6" /> : <X className="size-4 text-muted-foreground" />}
        </span>
        <span className="min-w-0 flex-1 truncate text-[13px]">{own === "none" ? "None" : own ? iconLabel(own) : `Automatic · ${iconLabel(auto)}`}</span>
        <Button onClick={() => setOpen((o) => !o)}>{open ? "Done" : "Change"}</Button>
      </div>
      {open && (
        <div className="mt-2 space-y-2">
          <div className="flex gap-1.5">
            <Button className={`flex-1 ${!own ? "bg-muted" : ""}`} aria-pressed={!own} onClick={() => set("")}>Automatic</Button>
            <Button className={`flex-1 ${own === "none" ? "bg-muted" : ""}`} aria-pressed={own === "none"} onClick={() => set("none")}>None</Button>
          </div>
          <TextInput value={q} onChange={(e) => (setQ(e.target.value), setCount(PAGE))} placeholder={`Search ${names.length ? names.length.toLocaleString("en") : "4,000+"} icons`} />
          {!words && (
            <Select value={group} onChange={(e) => (setGroup(e.target.value), setCount(PAGE))} options={GROUPS.map((x) => ({ value: x.id, label: x.label }))} />
          )}
          <div className="grid max-h-64 grid-cols-6 gap-1 overflow-y-auto">
            {shownIds.map((id) => (
              <button
                key={id}
                type="button"
                title={iconLabel(id)}
                aria-label={iconLabel(id)}
                onClick={() => set(id)}
                className={`flex aspect-square items-center justify-center rounded-md hover:bg-muted ${shown === id ? "bg-muted text-primary ring-1 ring-primary" : "text-foreground"}`}
              >
                <GameIconSvg id={id} className="size-5" />
              </button>
            ))}
            {!list.length && <p className="col-span-6 py-2 text-[12.5px] text-muted-foreground">{names.length || !words ? "No icon called that." : "Loading…"}</p>}
            {list.length > count && (
              <Button className="col-span-6" onClick={() => setCount((c) => c + PAGE)}>
                Show more ({(list.length - count).toLocaleString("en")})
              </Button>
            )}
          </div>
          <p className="text-[12px] text-muted-foreground">Icons from game-icons.net. The credit goes on the last page.</p>
        </div>
      )}
    </div>
  );
}
