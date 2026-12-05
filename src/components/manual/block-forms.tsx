"use client";

import { VALUE_GUIDE, rarityOf } from "@/lib/manual/library-facets";
import * as React from "react";
import { ArrowDown, ArrowUp, ImagePlus, Loader2, MoveVertical, Plus, Search, Trash2, X } from "lucide-react";
import { loadSrd } from "./srd-library";
import { Button, Combo, Field, IconButton, MenuItem, MultiSelect, Popover, Segmented, Select, TextArea, TextInput } from "./ui";
import { ICON_PATHS } from "@/lib/manual/srd-icons";
import { pickIcon, type IconKind } from "@/lib/manual/icon-rules";
import { iconPath, loadIconIndex, loadIcons } from "@/lib/manual/game-icons";
import { cn } from "@/lib/utils";
import { parseLeadsTo } from "@/lib/manual/scene-flow";

/**
 * The forms inside the block cards of the Visual editor. Each form gets the block's fields (`d`) and a
 * setter; the card turns every change back into the block's text, so the text stays the truth.
 */

export type Data = Record<string, unknown>;
/** Set one field, or several at once by passing an object. */
export type Set = (k: string | Data, v?: unknown) => void;

export const str = (v: unknown) => (v === undefined || v === null ? "" : String(v));

const SCENE_TYPES = ["Social", "Combat", "Exploration", "Chase", "Choice", "Puzzle", "Travel", "Ending"];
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

/* ---------- shared bits ---------- */

/** A text field that starts one line tall and grows with what's typed (works in every browser). */
export function AutoText({ value, onChange, placeholder, className }: { value: string; onChange: (v: string) => void; placeholder?: string; className?: string }) {
  const ref = React.useRef<HTMLTextAreaElement>(null);
  React.useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight + 2}px`;
  }, [value]);
  return (
    <TextArea
      ref={ref}
      rows={1}
      value={value}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
      className={cn("min-h-8 overflow-hidden", className)}
    />
  );
}

/** Pick a stat block: the ones in this manual first, then every SRD monster. Free text works too. */
export function StatsPicker({ value, onChange, creatures }: { value: string; onChange: (v: string) => void; creatures: string[] }) {
  const [open, setOpen] = React.useState(false);
  const [q, setQ] = React.useState("");
  const [srd, setSrd] = React.useState<{ name: string; meta: string }[] | null>(null);
  const [sel, setSel] = React.useState(0);
  const box = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    if (!open) return;
    const off = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", off);
    return () => document.removeEventListener("mousedown", off);
  }, [open]);
  const start = () => {
    setOpen(true);
    setQ("");
    setSel(0);
    if (!srd) loadSrd("monsters").then((rows) => setSrd(rows.map((r) => ({ name: r.name, meta: r.meta }))));
  };
  const t = q.trim().toLowerCase();
  const match = (n: string) => !t || n.toLowerCase().includes(t);
  const rank = (a: string, b: string) => Number(!a.toLowerCase().startsWith(t)) - Number(!b.toLowerCase().startsWith(t)) || a.localeCompare(b);
  const here = creatures.filter(match).sort(rank);
  const fromSrd = (srd ?? []).filter((e) => match(e.name) && !creatures.includes(e.name)).sort((a, b) => rank(a.name, b.name)).slice(0, t ? 30 : 12);
  const options: { value: string; label: string; meta?: string; group?: string }[] = [
    ...(!t || "none".includes(t) || "no fighting".includes(t) ? [{ value: "none", label: "None", meta: "They don't fight" }] : []),
    ...here.map((c, i) => ({ value: c, label: c, group: i === 0 ? "In this manual" : undefined })),
    ...fromSrd.map((e, i) => ({ value: e.name, label: e.name, meta: e.meta, group: i === 0 ? "SRD monsters" : undefined })),
  ];
  const pick = (v: string) => {
    onChange(v);
    setOpen(false);
  };
  const shown = value === "none" ? "None" : value;
  return (
    <div ref={box} className="relative">
      <div className="relative">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
        <TextInput
          value={open ? q : shown}
          placeholder={open ? shown || "Search creatures" : "Not shown"}
          onFocus={start}
          onChange={(e) => {
            setQ(e.target.value);
            setSel(0);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setSel((i) => Math.min(i + 1, options.length - 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setSel((i) => Math.max(i - 1, 0));
            } else if (e.key === "Enter") {
              e.preventDefault();
              const o = options[sel];
              pick(o ? o.value : q.trim());
              (e.target as HTMLInputElement).blur();
            } else if (e.key === "Escape") {
              setOpen(false);
              (e.target as HTMLInputElement).blur();
            }
          }}
          className="pl-8 pr-8"
        />
        {value && !open && (
          <button type="button" aria-label="Clear" onClick={() => onChange("")} className="absolute right-1.5 top-1/2 grid size-5 -translate-y-1/2 place-items-center rounded text-muted-foreground hover:bg-muted hover:text-foreground">
            <X className="size-3.5" />
          </button>
        )}
      </div>
      {open && (
        <ul className="absolute inset-x-0 top-9 z-20 max-h-72 overflow-y-auto rounded-md border border-border bg-popover p-1 shadow-lg">
          {options.map((o, i) => (
            <li key={`${o.group ?? ""}${o.value}`}>
              {o.group && <p className="px-2 pb-0.5 pt-1.5 text-[11px] font-medium uppercase tracking-[.06em] text-muted-foreground">{o.group}</p>}
              <button
                type="button"
                onMouseEnter={() => setSel(i)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => pick(o.value)}
                className={cn("flex w-full items-baseline justify-between gap-3 rounded px-2 py-1 text-left", i === sel && "bg-muted", o.value === value && "font-medium")}
              >
                <span className="truncate text-[13px]">{o.label}</span>
                {o.meta && <span className="shrink-0 truncate text-[11.5px] text-muted-foreground">{o.meta}</span>}
              </button>
            </li>
          ))}
          {srd === null && <li className="px-2 py-1.5 text-[12.5px] text-muted-foreground">Loading SRD monsters…</li>}
          {t && !options.length && srd !== null && (
            <li>
              <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => pick(q.trim())} className="w-full rounded bg-muted px-2 py-1 text-left text-[13px]">
                Use “{q.trim()}”
              </button>
            </li>
          )}
        </ul>
      )}
    </div>
  );
}

/** Make an image small enough for the manual (longest side `max` px) and save it with the manual. */
export async function uploadImage(slug: string, file: File, base: string, max = 800): Promise<string> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob>((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error("Couldn't read that image."))), "image/jpeg", 0.86));
  const name = `${(base.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "image").slice(0, 40)}-${Date.now().toString(36)}.jpg`;
  const form = new FormData();
  form.append("file", blob, name);
  form.append("name", name);
  const res = await fetch(`/api/manual/${slug}/images`, { method: "POST", body: form });
  const d = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(d.error ?? "The image couldn't be saved.");
  return d.url as string;
}

/** A round image button: shows the picture (or the first letter), click to choose a new one. */
export function PortraitButton({ value, onChange, name, slug }: { value: string; onChange: (v: string) => void; name: string; slug: string }) {
  const file = React.useRef<HTMLInputElement>(null);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");
  const initial = name.replace(/^the\s+/i, "").charAt(0).toUpperCase() || "?";
  const choose = async (f?: File) => {
    if (!f) return;
    setBusy(true);
    setError("");
    try {
      onChange(await uploadImage(slug, f, name || "portrait", 600));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const button = (onClick: () => void) => (
    <button
      type="button"
      aria-label={value ? "Portrait" : "Add a portrait"}
      onClick={onClick}
      className="group relative grid size-[52px] shrink-0 place-items-center overflow-hidden rounded-full border border-border bg-muted text-[18px] font-semibold text-muted-foreground hover:border-foreground/40"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {value ? <img src={value} alt="" className="size-full object-cover" /> : initial}
      <span className={cn("absolute inset-0 grid place-items-center bg-black/45 text-white opacity-0 transition-opacity group-hover:opacity-100", busy && "opacity-100")}>
        {busy ? <Loader2 className="size-4 animate-spin" /> : <ImagePlus className="size-4" />}
      </span>
    </button>
  );
  return (
    <div className="flex flex-col items-center gap-1 pt-[22px]">
      <input ref={file} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={(e) => (choose(e.target.files?.[0]), (e.target.value = ""))} />
      {value ? (
        <Popover trigger={({ toggle }) => button(toggle)} align="start" width={180}>
          {(close) => (
            <>
              <MenuItem icon={<ImagePlus />} label="Change image" onClick={() => (close(), file.current?.click())} />
              <MenuItem icon={<Trash2 />} label="Remove" onClick={() => (close(), onChange(""))} />
            </>
          )}
        </Popover>
      ) : (
        button(() => file.current?.click())
      )}
      {error && <p className="max-w-24 text-center text-[11px] leading-tight text-destructive">{error}</p>}
    </div>
  );
}

/** An image field: an upload button, or a thumbnail with Change and Remove once there is an image. */
export function ImageField({ value, onChange, slug, name, max = 1600 }: { value: string; onChange: (v: string) => void; slug: string; name: string; max?: number }) {
  const file = React.useRef<HTMLInputElement>(null);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");
  const choose = async (f?: File) => {
    if (!f) return;
    setBusy(true);
    setError("");
    try {
      onChange(await uploadImage(slug, f, name || "image", max));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div>
      <input ref={file} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={(e) => (choose(e.target.files?.[0]), (e.target.value = ""))} />
      {value ? (
        <div className="flex h-8 items-center gap-2 rounded-md border border-border pl-1 pr-1">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={value} alt="" className="h-6 w-9 shrink-0 rounded-sm object-cover" />
          <span className="min-w-0 flex-1 truncate text-[12.5px] text-muted-foreground">{value.split("/").pop()}</span>
          <IconButton label="Change image" onClick={() => file.current?.click()}>{busy ? <Loader2 className="animate-spin" /> : <ImagePlus />}</IconButton>
          <IconButton label="Remove image" onClick={() => onChange("")}><X /></IconButton>
        </div>
      ) : (
        <Button className="w-full justify-start" onClick={() => file.current?.click()} disabled={busy}>
          {busy ? <Loader2 className="animate-spin" /> : <ImagePlus />} {busy ? "Uploading…" : "Upload image"}
        </Button>
      )}
      {error && <p className="mt-1 text-[11.5px] text-destructive">{error}</p>}
    </div>
  );
}

/* ---------- NPC ---------- */

export function NpcForm({ d, set, creatures, slug }: { d: Data; set: Set; creatures: string[]; slug: string }) {
  const extra = Object.keys(d).filter((k) => !["id", "name", "role", "look", "stats", "portrait", "wants", "voice", "secret", "icon"].includes(k));
  return (
    <>
      <Group>Players see</Group>
      <div className="flex gap-3">
        <PortraitButton value={str(d.portrait)} onChange={(v) => set("portrait", v)} name={str(d.name)} slug={slug} />
        <div className="grid min-w-0 flex-1 grid-cols-2 gap-3">
          <Field label="Name"><TextInput value={str(d.name)} onChange={(e) => set("name", e.target.value)} /></Field>
          <Field label="Role"><TextInput value={str(d.role)} onChange={(e) => set("role", e.target.value)} placeholder="Who they are in one line" /></Field>
        </div>
      </div>
      <Field label="Look"><AutoText value={str(d.look)} onChange={(v) => set("look", v)} placeholder="What the players notice first" /></Field>
      <Group>DM only</Group>
      <Field label="Stats"><StatsPicker value={str(d.stats)} onChange={(v) => set("stats", v)} creatures={creatures} /></Field>
      <Field label="Wants"><AutoText value={str(d.wants)} onChange={(v) => set("wants", v)} placeholder="What drives them" /></Field>
      <Field label="Voice"><AutoText value={str(d.voice)} onChange={(v) => set("voice", v)} placeholder="How to play them" /></Field>
      <Field label="Secret"><AutoText value={str(d.secret)} onChange={(v) => set("secret", v)} placeholder="What only the DM knows" /></Field>
      {extra.map((k) => (
        <Field key={k} label={k.charAt(0).toUpperCase() + k.slice(1)}>
          <AutoText value={str(d[k])} onChange={(v) => set(k, v)} />
        </Field>
      ))}
    </>
  );
}

/** Named art-y values (older files) as percentages. */
const ART_Y_NAMED: Record<string, number> = { top: 0, upper: 25, center: 50, middle: 50, lower: 75, bottom: 100 };
const artYPercent = (v: string) => (v in ART_Y_NAMED ? ART_Y_NAMED[v] : /^\d{1,3}%?$/.test(v) ? Math.min(100, parseInt(v)) : 50);

/** The scene art: a preview in the band's proportions. Drag the image up or down to choose the part that shows
 *  (like a cover image in Notion), and drop or pick a file to replace it. */
function SceneArt({ d, set, slug }: { d: Data; set: Set; slug: string }) {
  const file = React.useRef<HTMLInputElement>(null);
  const box = React.useRef<HTMLDivElement>(null);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");
  const [over, setOver] = React.useState(false);
  const src = str(d.art);
  const saved = artYPercent(str(d["art-y"]).toLowerCase() || "center");
  const [live, setLive] = React.useState<number | null>(null);
  const pos = live ?? saved;
  // The image's own proportions, to turn a drag in pixels into a percentage.
  const [ratio, setRatio] = React.useState(0);
  React.useEffect(() => {
    if (!src) return;
    const img = new Image();
    img.onload = () => setRatio(img.naturalHeight / img.naturalWidth);
    img.src = src;
  }, [src]);
  const commit = (p: number) => set("art-y", Math.round(p) === 50 ? "" : `${Math.round(p)}%`);

  const choose = async (f?: File) => {
    if (!f) return;
    setBusy(true);
    setError("");
    try {
      set("art", await uploadImage(slug, f, "scene-art", 2600));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const drop = {
    onDragOver: (e: React.DragEvent) => {
      if (!e.dataTransfer.types.includes("Files")) return;
      e.preventDefault();
      setOver(true);
    },
    onDragLeave: () => setOver(false),
    onDrop: (e: React.DragEvent) => {
      e.preventDefault();
      setOver(false);
      choose(e.dataTransfer.files?.[0]);
    },
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || (e.target as HTMLElement).closest("button")) return;
    const el = box.current;
    if (!el || !ratio) return;
    const r = el.getBoundingClientRect();
    const spare = r.width * ratio - r.height; // how far the image reaches past the frame
    if (spare <= 0) return;
    e.preventDefault();
    el.setPointerCapture(e.pointerId);
    const y0 = e.clientY, p0 = pos;
    let p = p0;
    const move = (ev: PointerEvent) => {
      p = Math.max(0, Math.min(100, p0 - ((ev.clientY - y0) / spare) * 100));
      setLive(p);
    };
    const up = () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      setLive(null);
      if (Math.round(p) !== Math.round(p0)) commit(p);
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
  };
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
    e.preventDefault();
    commit(Math.max(0, Math.min(100, saved + (e.key === "ArrowUp" ? -5 : 5))));
  };

  return (
    <div className="space-y-1.5">
      <input ref={file} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={(e) => (choose(e.target.files?.[0]), (e.target.value = ""))} />
      {src ? (
        <div
          ref={box}
          role="slider"
          tabIndex={0}
          aria-label="Part of the image that shows"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(pos)}
          onPointerDown={onPointerDown}
          onKeyDown={onKeyDown}
          {...drop}
          className={cn(
            "group relative aspect-[216/80] w-full touch-none select-none overflow-hidden rounded-lg bg-muted bg-cover outline-none ring-offset-2 focus-visible:ring-2 focus-visible:ring-foreground/30",
            ratio ? (live !== null ? "cursor-grabbing" : "cursor-grab") : "",
            over && "ring-2 ring-foreground/40",
          )}
          style={{ backgroundImage: `url('${src}')`, backgroundPosition: `50% ${pos}%` }}
        >
        </div>
      ) : (
        <button
          type="button"
          onClick={() => file.current?.click()}
          disabled={busy}
          {...drop}
          className={cn(
            "flex aspect-[216/80] w-full flex-col items-center justify-center gap-1 rounded-lg border border-dashed text-[12.5px] text-muted-foreground transition-colors hover:bg-muted/60",
            over ? "border-foreground/50 bg-muted/60" : "border-border",
          )}
        >
          {busy ? <Loader2 className="size-4 animate-spin" /> : <ImagePlus className="size-4" />}
          <span className="font-medium text-foreground">{busy ? "Uploading…" : "Upload image"}</span>
          {!busy && <span>or drop a file here · wide images work best</span>}
        </button>
      )}
      {src && (
        <div className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-1.5 text-[12px] text-muted-foreground">
            {ratio > 0 && (
              <>
                <MoveVertical className="size-3.5" /> Drag the picture to choose what shows
              </>
            )}
          </span>
          <span className="flex gap-1">
            <Button variant="ghost" className="h-7 px-2 text-[12.5px]" disabled={busy} onClick={() => file.current?.click()}>
              {busy ? <Loader2 className="animate-spin" /> : null}
              {busy ? "Uploading…" : "Replace"}
            </Button>
            <Button variant="ghost" className="h-7 px-2 text-[12.5px]" onClick={() => set("art", "")}>
              Remove
            </Button>
          </span>
        </div>
      )}
      {error && <p className="text-[12px] text-destructive">{error}</p>}
    </div>
  );
}

/* ---------- scene facts ---------- */

/** A titled group in a form: a small heading, and a control on the right (optional). */
export function FormGroup({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="space-y-2.5 [&+&]:border-t [&+&]:border-border [&+&]:pt-4">
      <div className="flex min-h-7 items-center justify-between gap-3">
        <h3 className="text-[13px] font-semibold text-foreground">{title}</h3>
        {action}
      </div>
      {children}
    </section>
  );
}

export function SceneForm({ d, set, maps, slug, scenes = [] }: { d: Data; set: Set; maps: string[]; slug: string; scenes?: { id: string; label: string }[] }) {
  // Scene art: none, or a band at the top or bottom of the scene ("art: none" turns it off, also the empty frame).
  const noArt = str(d.art) === "none";
  const place = noArt ? "none" : str(d["art-at"]) === "bottom" ? "bottom" : "top";
  const setPlace = (v: string) => {
    if (v === "none") set({ art: "none", "art-at": "" });
    else set({ ...(noArt ? { art: "" } : {}), "art-at": v === "bottom" ? "bottom" : "" });
  };
  return (
    <>
      <FormGroup title="At the table">
        <div className="grid grid-cols-[minmax(0,.8fr)_minmax(0,1fr)_minmax(0,1.1fr)_minmax(0,1fr)] gap-3">
          <Field label="Time"><Combo label="Time" value={str(d.time)} onChange={(v) => set("time", v)} options={TIMES} placeholder="30 min" /></Field>
          <Field label="Type"><MultiSelect value={str(d.type)} onChange={(v) => set("type", v)} options={SCENE_TYPES} placeholder="Choose" /></Field>
          <Field label="Map"><Combo label="Map" value={str(d.map)} onChange={(v) => set("map", v)} options={maps} placeholder="Map 1 · A" /></Field>
          <Field label="Music"><Combo label="Music" value={str(d.soundtrack)} onChange={(v) => set("soundtrack", v)} options={SOUNDTRACKS} placeholder="None" /></Field>
        </div>
      </FormGroup>
      <LeadsTo d={d} set={set} scenes={scenes} />
      <FormGroup
        title="Scene art"
        action={
          <Segmented
            size="xs"
            value={place as "top" | "bottom" | "none"}
            onChange={setPlace}
            options={[{ id: "top", label: "Above the title" }, { id: "bottom", label: "Under the text" }, { id: "none", label: "None" }]}
          />
        }
      >
        {!noArt && (
          <Field label="Size">
            <Segmented
              size="xs"
              value={(["tall", "big", "full"].includes(str(d["art-size"])) ? str(d["art-size"]) : "band") as "band" | "tall" | "big" | "full"}
              onChange={(v) => set("art-size", v === "band" ? "" : v)}
              options={[{ id: "band", label: "Band" }, { id: "tall", label: "Tall" }, { id: "big", label: "Big" }, { id: "full", label: "Full page" }]}
            />
          </Field>
        )}
        {!noArt && <SceneArt d={d} set={set} slug={slug} />}
      </FormGroup>
    </>
  );
}

/** Where play goes after this scene: the next scene in the book, one or more chosen scenes (a choice), or an ending. */
function LeadsTo({ d, set, scenes }: { d: Data; set: Set; scenes: { id: string; label: string }[] }) {
  const parsed = parseLeadsTo(d["leads-to"]);
  const rows = Array.isArray(parsed) ? parsed : [];
  const self = str(d.id);
  const others = scenes.filter((s) => s.id !== self);
  const here = scenes.findIndex((s) => s.id === self);
  const following = here >= 0 ? scenes[here + 1] : undefined;
  // One plain link to the scene right after this one reads as "Next scene".
  const plainNext = rows.length === 1 && !rows[0].label && rows[0].to === following?.id;
  const [picking, setPicking] = React.useState(false);
  const mode = parsed === "end" ? "end" : rows.length && (!plainNext || picking) ? "pick" : "next";
  const write = (r: { to: string; label?: string }[]) => {
    const clean = r.filter((x) => x.to);
    if (!clean.length) return set("leads-to", undefined);
    set("leads-to", clean.length === 1 && !clean[0].label ? clean[0].to : clean.map((x) => (x.label ? { [x.to]: x.label } : x.to)));
  };
  const setMode = (m: string) => {
    setPicking(m === "pick");
    if (m === "end") set("leads-to", "end");
    else if (m === "next") set("leads-to", undefined);
    else set("leads-to", following?.id ?? others[0]?.id ?? undefined);
  };
  const used = new Set(rows.map((r) => r.to));
  // A new row offers the first free scene after this one, then the ones before it.
  const ahead = here >= 0 ? [...scenes.slice(here + 1), ...scenes.slice(0, here)].filter((s) => s.id !== self) : others;
  const spare = ahead.find((s) => !used.has(s.id));
  const many = rows.length > 1;
  return (
    <FormGroup
      title="Leads to"
      action={
        <Segmented
          size="xs"
          value={mode as "next" | "pick" | "end"}
          onChange={setMode}
          options={[{ id: "next", label: "Next scene" }, { id: "pick", label: "Chosen scenes" }, { id: "end", label: "Ending" }]}
        />
      }
    >
      {mode === "next" && <p className="text-[12.5px] text-muted-foreground">{following ? `Play goes on to ${following.label}.` : "Play goes on to the next scene in the book."}</p>}
      {mode === "end" && <p className="text-[12.5px] text-muted-foreground">The adventure ends with this scene.</p>}
      {mode === "pick" && (
        <div className="space-y-1.5">
          <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_2rem] gap-2 text-[12px] text-muted-foreground">
            <span>Scene</span>
            <span>{many ? "The players' choice" : "The players' choice (if any)"}</span>
          </div>
          {rows.map((r, i) => (
            <div key={i} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_2rem] items-center gap-2">
              <Select
                aria-label="Scene"
                value={r.to}
                onChange={(e) => write(rows.map((x, j) => (j === i ? { ...x, to: e.target.value } : x)))}
                options={[...(others.some((s) => s.id === r.to) ? [] : [{ value: r.to, label: r.to }]), ...others.filter((s) => s.id === r.to || !used.has(s.id)).map((s) => ({ value: s.id, label: s.label }))]}
              />
              <TextInput
                aria-label="The players' choice"
                value={r.label ?? ""}
                placeholder={i === 0 ? "e.g. Help Signe" : "e.g. Leave her"}
                onChange={(e) => write(rows.map((x, j) => (j === i ? { ...x, label: e.target.value || undefined } : x)))}
              />
              <IconButton label="Remove" onClick={() => write(rows.filter((_, j) => j !== i))}>
                <Trash2 />
              </IconButton>
            </div>
          ))}
          {spare && (
            <Button variant="ghost" className="-ml-2 text-muted-foreground hover:text-foreground" onClick={() => write([...rows, { to: spare.id }])}>
              <Plus /> Add scene
            </Button>
          )}
        </div>
      )}
    </FormGroup>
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

/* ---------- library entries: pre-made characters, factions, traps ---------- */

/** Ability scores as six small number fields (empty = not set). */
export function AbilityFields({ d, set }: { d: Data; set: Set }) {
  return (
    <div className="grid grid-cols-6 gap-2 rounded-lg bg-muted/60 p-2">
      {ABILITIES.map((a) => (
        <label key={a} className="flex flex-col items-center gap-1">
          <span className="text-[11.5px] font-semibold tracking-[.06em] text-muted-foreground">{a.toUpperCase()}</span>
          <TextInput
            inputMode="numeric"
            value={str(d[a])}
            onChange={(e) => {
              const t = e.target.value.replace(/[^\d]/g, "").slice(0, 2);
              set(a, t === "" ? "" : Number(t));
            }}
            className="h-8 text-center tabular-nums"
          />
        </label>
      ))}
    </div>
  );
}

/** A pre-made character for the players: who they are, their numbers, and how to play them. */
export function CharacterForm({ d, set }: { d: Data; set: Set }) {
  const t = (k: string, label: string, placeholder?: string) => (
    <Field label={label}><TextInput value={str(d[k])} placeholder={placeholder} onChange={(e) => set(k, e.target.value)} /></Field>
  );
  return (
    <>
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] gap-3">
        {t("name", "Name")}
        {t("summary", "Who they are", "Level 3 human fighter (soldier)")}
      </div>
      <Field label="Look"><AutoText value={str(d.look)} onChange={(v) => set("look", v)} placeholder="What the players notice first" /></Field>
      <div className="grid grid-cols-3 gap-3">
        {t("ac", "Armor class", "16 (chain mail)")}
        {t("hp", "Hit points", "28")}
        {t("speed", "Speed", "30 ft.")}
      </div>
      <AbilityFields d={d} set={set} />
      <div className="grid grid-cols-2 gap-3">
        {t("saves", "Saving throws", "Str +5, Con +4")}
        {t("skills", "Skills", "Athletics +5, Perception +3")}
        {t("senses", "Senses", "passive Perception 13")}
        {t("languages", "Languages", "Common, Dwarvish")}
      </div>
      <Field label="Equipment"><AutoText value={str(d.equipment)} onChange={(v) => set("equipment", v)} placeholder="Longsword, shield, explorer's pack, 10 gp" /></Field>
      <NamedList label="Features" one="feature" items={Array.isArray(d.features) ? (d.features as Named[]) : []} onChange={(v) => set("features", v)} />
      <Group>Roleplaying</Group>
      <div className="grid grid-cols-2 gap-3">
        {t("personality", "Personality")}
        {t("ideal", "Ideal")}
        {t("bond", "Bond")}
        {t("flaw", "Flaw")}
      </div>
      <Field label="Backstory"><AutoText value={str(d.backstory)} onChange={(v) => set("backstory", v)} placeholder="A short paragraph the player reads first" /></Field>
    </>
  );
}

/** A faction or organization: what it wants, who leads it, where it sits. */
export function FactionForm({ d, set }: { d: Data; set: Set }) {
  const t = (k: string, label: string, placeholder?: string) => (
    <Field label={label}><TextInput value={str(d[k])} placeholder={placeholder} onChange={(e) => set(k, e.target.value)} /></Field>
  );
  return (
    <>
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] gap-3">
        {t("name", "Name")}
        {t("type", "What it is", "Thieves' guild")}
      </div>
      <Field label="Look"><AutoText value={str(d.look)} onChange={(v) => set("look", v)} placeholder="How people see them" /></Field>
      <Field label="Goal"><AutoText value={str(d.goal)} onChange={(v) => set("goal", v)} placeholder="What they want" /></Field>
      <div className="grid grid-cols-2 gap-3">
        {t("leader", "Leader")}
        {t("members", "Members", "About 40 cutpurses and fences")}
        {t("base", "Base", "The old tannery")}
        {t("symbol", "Symbol", "A black key")}
        {t("allies", "Allies")}
        {t("enemies", "Enemies")}
      </div>
      <Group>DM only</Group>
      <Field label="Secret"><AutoText value={str(d.secret)} onChange={(v) => set("secret", v)} placeholder="What only the DM knows" /></Field>
    </>
  );
}

/** A trap or hazard, in the order the DM needs it at the table: what sets it off, what it does, how to beat it. */
export function TrapForm({ d, set }: { d: Data; set: Set }) {
  const t = (k: string, label: string, placeholder?: string) => (
    <Field label={label}><TextInput value={str(d[k])} placeholder={placeholder} onChange={(e) => set(k, e.target.value)} /></Field>
  );
  const a = (k: string, label: string, placeholder?: string) => (
    <Field label={label}><AutoText value={str(d[k])} onChange={(v) => set(k, v)} placeholder={placeholder} /></Field>
  );
  return (
    <>
      <div className="grid grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,0.8fr)] gap-3">
        {t("name", "Name")}
        <Field label="Kind">
          <Select value={str(d.type)} onChange={(e) => set("type", e.target.value)} options={[{ value: "", label: "—" }, ...["Mechanical trap", "Magic trap", "Hazard", "Environmental hazard"].map((x) => ({ value: x, label: x }))]} />
        </Field>
        <Field label="Severity">
          <Select value={str(d.severity)} onChange={(e) => set("severity", e.target.value)} options={[{ value: "", label: "—" }, ...["nuisance", "setback", "dangerous", "deadly"].map((x) => ({ value: x, label: x.charAt(0).toUpperCase() + x.slice(1) }))]} />
        </Field>
        {t("levels", "Levels", "1–4")}
      </div>
      {a("look", "What the players see", "A loose flagstone in a dusty hall")}
      {a("trigger", "Trigger", "A creature steps on the plate")}
      {a("effect", "Effect", "Darts: DC 13 Dex save, 2d6 piercing on a failure")}
      <div className="grid grid-cols-2 gap-3">
        {a("detect", "Detect", "DC 15 Wisdom (Perception)")}
        {a("disarm", "Disarm", "DC 13 Dexterity (thieves' tools)")}
      </div>
      {a("avoid", "Avoid", "Step over it, or wedge the plate")}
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
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)]">
        <Field label="Name"><TextInput value={str(d.name)} onChange={(e) => set("name", e.target.value)} /></Field>
        <Field label="Type"><TextInput value={str(d.type)} placeholder="Wondrous item" onChange={(e) => set("type", e.target.value)} /></Field>
        <Field label="Rarity">
          <Select
            value={str(d.rarity)}
            onChange={(e) => set("rarity", e.target.value)}
            options={[{ value: "", label: "—" }, ...["common", "uncommon", "rare", "very rare", "legendary", "artifact"].map((r) => ({ value: r, label: r.charAt(0).toUpperCase() + r.slice(1) })), ...(d.rarity && !["common", "uncommon", "rare", "very rare", "legendary", "artifact"].includes(str(d.rarity)) ? [{ value: str(d.rarity), label: str(d.rarity) }] : [])]}
          />
        </Field>
        <Field label="Cost"><TextInput value={str(d.value)} placeholder={VALUE_GUIDE[rarityOf({ name: "", meta: "", data: d }) ?? ""] ?? "50 gp"} onChange={(e) => set("value", e.target.value)} /></Field>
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

export function MapForm({ d, set, slug }: { d: Data; set: Set; slug: string }) {
  const areas = d.areas && typeof d.areas === "object" && !Array.isArray(d.areas) ? (d.areas as Record<string, unknown>) : {};
  return (
    <>
      <div className="grid grid-cols-[minmax(0,2.5fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.2fr)] gap-3">
        <Field label="Name"><TextInput value={str(d.name)} onChange={(e) => set("name", e.target.value)} /></Field>
        <Field label="Number"><TextInput inputMode="numeric" value={str(d.number)} onChange={(e) => set("number", e.target.value ? Number(e.target.value) || e.target.value : "")} /></Field>
        <Field label="Size"><TextInput value={str(d.size)} placeholder="A2" onChange={(e) => set("size", e.target.value)} /></Field>
        <Field label="Squares"><TextInput value={str(d.squares)} placeholder="24 × 16" onChange={(e) => set("squares", e.target.value)} /></Field>
      </div>
      <Field label="Image"><ImageField value={str(d.file)} onChange={(v) => set("file", v)} slug={slug} name={str(d.name) || "map"} max={3000} /></Field>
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
export function NamedList({ label, one, items, onChange }: { label: string; one: string; items: Named[]; onChange: (v: Named[]) => void }) {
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
