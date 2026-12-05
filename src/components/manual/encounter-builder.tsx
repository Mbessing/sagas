"use client";

import * as React from "react";
import { Minus, Plus, Swords, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button, Dialog, Field, IconButton, Select } from "./ui";
import { crXp, encounterBlock, rate, setEncounter, useEncounter, type EncCreature } from "@/lib/manual/encounter";
import type { SrdEntry } from "./srd-library";

const s = (v: unknown) => (v == null ? "" : String(v));
const first = (v: unknown) => s(v).split(/\s/)[0];

/** Adds one of this creature to the encounter (or one more, when it is already in). */
export function addToEncounter(e: SrdEntry) {
  const d = e.data;
  const { cr, xp } = crXp(s(d.cr));
  const dex = Number(d.dex);
  const mod = Number.isFinite(dex) ? Math.floor((dex - 10) / 2) : NaN;
  const c: EncCreature = {
    id: e.id,
    name: e.name,
    cr,
    xp,
    ac: first(d.ac) || "—",
    hp: first(d.hp) || "—",
    init: Number.isFinite(mod) ? (mod >= 0 ? `+${mod}` : `−${Math.abs(mod)}`) : "—",
    n: 1,
  };
  setEncounter((en) => ({
    ...en,
    creatures: en.creatures.some((x) => x.id === c.id) ? en.creatures.map((x) => (x.id === c.id ? { ...x, n: x.n + 1 } : x)) : [...en.creatures, c],
  }));
}

const count = (n: number) => n.toLocaleString("en-US");

/** A − n + stepper. */
function Stepper({ value, min, max, onChange, label }: { value: number; min: number; max: number; onChange: (n: number) => void; label: string }) {
  return (
    <span className="inline-flex h-8 items-center rounded-md border border-border">
      <button type="button" aria-label={`Fewer ${label}`} disabled={value <= min} onClick={() => onChange(value - 1)} className="grid h-full w-7 place-items-center text-muted-foreground hover:text-foreground disabled:opacity-35">
        <Minus className="size-3.5" />
      </button>
      <span className="w-6 text-center text-[13.5px] tabular-nums">{value}</span>
      <button type="button" aria-label={`More ${label}`} disabled={value >= max} onClick={() => onChange(value + 1)} className="grid h-full w-7 place-items-center text-muted-foreground hover:text-foreground disabled:opacity-35">
        <Plus className="size-3.5" />
      </button>
    </span>
  );
}

/** The bar at the foot of the creature list: what is in the encounter and how hard it is. */
export function EncounterBar({ version, onOpen }: { version: "2014" | "2024"; onOpen: () => void }) {
  const en = useEncounter();
  if (!en.creatures.length) return null;
  const r = rate(en, version);
  const n = en.creatures.reduce((t, c) => t + c.n, 0);
  return (
    <button type="button" onClick={onOpen} className="flex shrink-0 items-center gap-2.5 border-t border-border bg-muted/40 px-3.5 py-2.5 text-left hover:bg-muted">
      <Swords className="size-4 shrink-0 text-primary" />
      <span className="flex-1 text-[13px] font-medium">
        Encounter <span className="font-normal text-muted-foreground">· {n} {n === 1 ? "creature" : "creatures"}</span>
      </span>
      <Difficulty label={r.band >= 0 ? r.levels[r.band].label : "Trivial"} band={r.band} of={r.levels.length} />
    </button>
  );
}

function Difficulty({ label, band, of }: { label: string; band: number; of: number }) {
  const top = band === of - 1;
  return <span className={cn("rounded px-1.5 py-px text-[12px] font-medium", top ? "bg-primary text-primary-foreground" : band >= 0 ? "bg-foreground/10 text-foreground" : "bg-muted text-muted-foreground")}>{label}</span>;
}

/**
 * Build an encounter from Library creatures: how many of each, the party, and how hard it is by the
 * chosen rules (2014: Easy to Deadly with the group multiplier; 2024: Low to High budget).
 */
export function EncounterDialog({ open, onClose, version, onAddToManual }: { open: boolean; onClose: () => void; version: "2014" | "2024"; onAddToManual: (block: string) => void }) {
  const en = useEncounter();
  const r = rate(en, version);
  const max = Math.max(r.adjusted, r.levels[r.levels.length - 1].xp) * 1.08 || 1;
  const setN = (id: string, n: number) => setEncounter((e) => ({ ...e, creatures: n ? e.creatures.map((c) => (c.id === id ? { ...c, n } : c)) : e.creatures.filter((c) => c.id !== id) }));
  return (
    <Dialog
      open={open}
      title="Encounter"
      subtitle={version === "2024" ? "2024 rules" : "2014 rules"}
      onClose={onClose}
      width={560}
      footer={
        <>
          <Button variant="ghost" className="mr-auto" disabled={!en.creatures.length} onClick={() => setEncounter((e) => ({ ...e, creatures: [] }))}>
            Clear
          </Button>
          <Button disabled={!en.creatures.length} onClick={() => onAddToManual(encounterBlock(en))}>
            Add to manual
          </Button>
          <Button variant="primary" onClick={onClose}>
            Done
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        <div className="flex items-end gap-4">
          <Field label="Characters" group>
            <Stepper value={en.size} min={1} max={8} label="characters" onChange={(size) => setEncounter((e) => ({ ...e, size }))} />
          </Field>
          <Field label="Level">
            <Select value={String(en.level)} onChange={(ev) => setEncounter((e) => ({ ...e, level: Number(ev.target.value) }))} options={Array.from({ length: 20 }, (_, i) => ({ value: String(i + 1), label: String(i + 1) }))} />
          </Field>
        </div>

        {en.creatures.length ? (
          <ul className="divide-y divide-border rounded-md border border-border">
            {en.creatures.map((c) => (
              <li key={c.id} className="flex items-center gap-3 px-3 py-2">
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-[14px] font-medium">{c.name}</span>
                  <span className="text-[12px] text-muted-foreground">
                    CR {c.cr || "—"} · {count(c.xp)} XP
                  </span>
                </span>
                <Stepper value={c.n} min={1} max={99} label={c.name} onChange={(n) => setN(c.id, n)} />
                <IconButton label="Remove" onClick={() => setN(c.id, 0)}>
                  <X />
                </IconButton>
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-md border border-dashed border-border px-3 py-6 text-center text-[13px] text-muted-foreground">Add creatures from their cards.</p>
        )}

        <div className="space-y-2">
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-[13px] text-muted-foreground">
              {count(r.total)} XP
              {version === "2014" && r.multiplier !== 1 && (
                <>
                  {" "}
                  × {r.multiplier} = <span className="text-foreground">{count(r.adjusted)}</span>
                </>
              )}
            </span>
            <Difficulty label={r.band >= 0 ? r.levels[r.band].label : "Trivial"} band={r.band} of={r.levels.length} />
          </div>
          {/* The thresholds for this party, with the encounter's XP marked. */}
          <div className="relative h-2 rounded-full bg-muted">
            <div className="absolute inset-y-0 left-0 rounded-full bg-primary/70" style={{ width: `${Math.min(100, (r.adjusted / max) * 100)}%` }} />
            {r.levels.map((l) => (
              <span key={l.label} className="absolute inset-y-[-3px] w-px bg-foreground/40" style={{ left: `${(l.xp / max) * 100}%` }} />
            ))}
          </div>
          <div className="relative h-8 text-[11.5px] text-muted-foreground">
            {r.levels.map((l, i) => (
              <span key={l.label} className={cn("absolute -translate-x-1/2 text-center leading-tight", i === r.band && "font-medium text-foreground")} style={{ left: `${(l.xp / max) * 100}%` }}>
                {l.label}
                <br />
                {count(l.xp)}
              </span>
            ))}
          </div>
        </div>
      </div>
    </Dialog>
  );
}
