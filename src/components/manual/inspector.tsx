"use client";

import * as React from "react";
import { dump, load } from "js-yaml";
import { BookOpen, Clapperboard, Code2, Link2, Map as MapIcon, ScrollText, Gem, MessageSquareQuote, KeyRound, Lightbulb, MapPin, Music, Plus, Skull, Sparkles, Star, Swords, Trash2, UserRound, Users, X } from "lucide-react";
import type { BlockAt } from "@/lib/manual/blocks";
import { CREATURES } from "@/lib/manual/snippets";
import { slugId } from "@/lib/manual/model";
import { Field, IconButton, Select, TextArea, TextInput } from "./ui";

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
      <div className="flex h-11 shrink-0 items-center gap-2 border-b border-border pl-3 pr-1">
        <Icon className="size-4 text-primary" />
        <span className="label truncate text-[0.68rem]">{meta.title}</span>
        <span className="text-[11px] tabular-nums text-muted-foreground">line {block.start}</span>
        <div className="ml-auto flex">
          <IconButton label="Show the text" onClick={onShowText}>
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
          <StatBlockForm block={block} onReplace={onReplace} />
        ) : block.kind === "item" ? (
          <YamlForm block={block} onReplace={onReplace} render={(d, set) => <ItemForm d={d} set={set} />} />
        ) : block.kind === "map" ? (
          <YamlForm block={block} onReplace={onReplace} render={(d, set) => <MapForm d={d} set={set} />} />
        ) : null}
      </div>
    </aside>
  );
}

/* ---------- YAML-backed forms ---------- */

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
  if (!data) return <p className="text-[13px] text-primary">This block has a typo, so the form can&apos;t read it: {error}. Fix it in the text.</p>;
  const d = data;
  const set = (k: string, v: unknown) => {
    const next: Data = { ...d };
    if (v === "" || v === undefined || (Array.isArray(v) && !v.length)) delete next[k];
    else next[k] = v;
    onReplace("```" + block.kind + "\n" + yamlOut(next) + "\n```");
  };
  return (
    <>
      {block.kind !== "scale" && <IdField d={d} set={set} kind={block.kind} />}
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
    <Field label="ID" hint={id ? "Link to it anywhere with [[" + id + "]]. Keep it the same once exported." : "Set when you save. Links and exports use it."}>
      <div className="flex gap-1">
        <TextInput value={id} placeholder={suggested || "set on save"} onChange={(e) => set("id", e.target.value.toLowerCase().replace(/[^a-z0-9-]+/g, "-"))} className="font-mono text-[12px]" />
        <IconButton
          label={copied ? "Copied" : "Copy link"}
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
      <Field label="Players see" hint="Printed in italics; goes on the item card."><TextArea value={str(d.look)} onChange={(e) => set("look", e.target.value)} /></Field>
      <Field label="What it does"><TextArea rows={4} value={str(d.text)} onChange={(e) => set("text", e.target.value)} /></Field>
      <Field label="DM only" hint="Never shown to players in any export."><TextArea value={str(d.secret)} onChange={(e) => set("secret", e.target.value)} /></Field>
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
      <Field label="Image file" hint="Used as the Foundry scene background."><TextInput value={str(d.file)} placeholder="/manual-images/map-1.jpg" onChange={(e) => set("file", e.target.value)} /></Field>
      <ListEditor
        label="Areas (A, B, C…)"
        items={Object.values(areas).map(str)}
        onChange={(v) => set("areas", Object.fromEntries(v.map((x, i) => [String.fromCharCode(65 + i), x])))}
        placeholder="What is in this area"
      />
    </>
  );
}

const str = (v: unknown) => (v === undefined || v === null ? "" : String(v));

function NpcForm({ d, set, creatures }: { d: Data; set: (k: string, v: unknown) => void; creatures: string[] }) {
  const stats = str(d.stats);
  const known = stats === "" || stats === "none" || creatures.includes(stats);
  const extra = Object.keys(d).filter((k) => !["name", "role", "look", "stats", "portrait", "wants", "voice", "secret"].includes(k));
  return (
    <>
      <Field label="Name">
        <TextInput value={str(d.name)} onChange={(e) => set("name", e.target.value)} />
      </Field>
      <Field label="Role">
        <TextInput value={str(d.role)} onChange={(e) => set("role", e.target.value)} placeholder="Who they are in one line" />
      </Field>
      <Field label="Look" hint="Printed in italics, to read out.">
        <TextArea rows={2} value={str(d.look)} onChange={(e) => set("look", e.target.value)} />
      </Field>
      <Field label="Stats to use" hint="Adds the page of the full stat block.">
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
      <Field label="Portrait" hint="An image in public/manual-images, e.g. /manual-images/thrym.jpg">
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
      <Field label="Opening art" hint="Image across the top of the scene, 2,550 × 700 px">
        <TextInput value={str(d.art)} onChange={(e) => set("art", e.target.value)} placeholder="/manual-assets/art/scene.jpg" />
      </Field>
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
      <Field label="Read out" hint="One line, in italics.">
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
      <span className="label mb-1 block text-[0.62rem] text-muted-foreground">{label}</span>
      <div className="space-y-1.5">
        {items.map((f, i) => (
          <div key={i} className="flex gap-1">
            <TextArea rows={2} value={f} placeholder={placeholder} onChange={(e) => onChange(items.map((x, j) => (j === i ? e.target.value : x)))} />
            <IconButton label="Remove" onClick={() => onChange(items.filter((_, j) => j !== i))}>
              <Trash2 />
            </IconButton>
          </div>
        ))}
        <button type="button" onClick={() => onChange([...items, ""])} className="label flex h-8 items-center gap-1.5 text-[0.65rem] text-primary hover:underline">
          <Plus className="size-3.5" /> Add
        </button>
      </div>
    </div>
  );
}

/* ---------- quick stats (line format, not YAML) ---------- */

type QsRow = { name: string; count: string; as: string; key: string; rest: string };
function parseQs(body: string): QsRow[] {
  return body
    .split("\n")
    .map((l) => l.replace(/^\s*-\s*/, "").trim())
    .filter(Boolean)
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
              <Field label="How many" className="w-16">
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
      <button type="button" onClick={() => update([...rows, { name: creatures[0] ?? "Wolf", count: "", as: "", key: "", rest: "" }])} className="label flex h-8 items-center gap-1.5 text-[0.65rem] text-primary hover:underline">
        <Plus className="size-3.5" /> Add creature
      </button>
      <p className="text-[11.5px] leading-snug text-muted-foreground">AC, HP and initiative come from the stat block. The page of the full block is added when it is in the manual.</p>
    </>
  );
}

function StatBlockForm({ block, onReplace }: { block: BlockAt; onReplace: (t: string) => void }) {
  let name = "";
  try {
    name = String((load(block.body) as Data)?.name ?? "");
  } catch {}
  const list = CREATURES.filter((c) => c.id !== "blank");
  return (
    <>
      <p className="text-[13px] leading-snug">
        <b>{name || "Unnamed creature"}</b>. Stat blocks have many fields, so edit them in the text. Ability modifiers are worked out for you.
      </p>
      <Field label="Replace with an SRD creature">
        <Select
          value=""
          onChange={(e) => {
            const c = list.find((x) => x.id === e.target.value);
            if (c) onReplace(c.text.trimEnd());
          }}
          options={[{ value: "", label: "Pick a creature…" }, ...list.map((c) => ({ value: c.id, label: `${c.label} · ${c.hint}` }))]}
        />
      </Field>
    </>
  );
}

/* ---------- ::: containers ---------- */

function ContainerForm({ block, onReplace }: { block: BlockAt; onReplace: (t: string) => void }) {
  const write = (kind: string, arg: string, body: string) => onReplace(`:::${kind}${arg ? " " + arg : ""}\n${body}\n:::`);
  const hasTitle = block.kind !== "read-aloud";
  return (
    <>
      <Field label="Block type" hint="Change the look without retyping the text.">
        <Select value={block.kind} onChange={(e) => write(e.target.value, block.arg, block.body)} options={CONTAINER_TYPES.map((k) => ({ value: k, label: META[k].title }))} />
      </Field>
      {hasTitle && (
        <Field label={block.kind === "cue" ? "Pocket Bard scene" : "Title"} hint={block.kind === "tip" ? 'Empty shows "DM tip".' : undefined}>
          <TextInput value={block.arg} onChange={(e) => write(block.kind, e.target.value, block.body)} list={block.kind === "cue" ? "mb-sound2" : undefined} />
          <datalist id="mb-sound2">{SOUNDTRACKS.map((m) => <option key={m} value={m} />)}</datalist>
        </Field>
      )}
      <Field label="Text">
        <TextArea rows={8} value={block.body} onChange={(e) => write(block.kind, block.arg, e.target.value)} />
      </Field>
    </>
  );
}
