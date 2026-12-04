"use client";

import * as React from "react";
import Link from "next/link";
import { EyeOff, ImagePlus, Loader2, MapPin, Maximize, Minus, PenLine, Play, Plus, Shapes, Trash2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { SETTINGS_FILE, type ManualSource } from "@/lib/manual/types";
import { writeSceneField, type Flow, type FlowScene } from "@/lib/manual/scene-flow";
import { freshId, readWorld, writeWorld, type Point, type World, type WorldPlace, type WorldRegion } from "@/lib/manual/world";
import { uploadImage } from "./block-forms";
import { IconButton, Select, Switch, TextInput } from "./ui";

type Tool = "select" | "place" | "region";
type Sel = { kind: "place" | "region"; id: string } | null;

const label = "font-display text-[11px] font-semibold uppercase tracking-[0.1em] text-muted-foreground";
const STATES = ["Quiet", "Closed off", "Overrun", "Held by the army", "Burning", "Safe"];

/** Is the point inside the outline (ray casting)? */
function inside([x, y]: Point, poly: Point[]) {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}

/**
 * World: the Saga's map picture with its places and regions drawn on top. Everything is kept in manual.yml
 * (world:) and each scene's `place:` field, so the text stays the one source of truth.
 */
export function WorldView({
  slug,
  source,
  flow,
  focus,
  onFocus,
  readOnly,
  onOpen,
  onEdit,
}: {
  slug: string;
  source: ManualSource;
  flow: Flow;
  focus: string | null;
  onFocus: (id: string) => void;
  readOnly: boolean;
  onOpen: (file: string, line: number) => void;
  onEdit: (file: string, text: string) => void;
}) {
  const world = React.useMemo(() => readWorld(source.settings), [source.settings]);
  const save = (w: World) => onEdit(SETTINGS_FILE, writeWorld(source.settings, w));
  const [tool, setTool] = React.useState<Tool>("select");
  const [sel, setSel] = React.useState<Sel>(null);
  const [draft, setDraft] = React.useState<Point[]>([]);
  const [zoom, setZoom] = React.useState(1);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");
  const [natural, setNatural] = React.useState<{ w: number; h: number } | null>(null);
  const [boxSize, setBoxSize] = React.useState({ w: 800, h: 600 });
  const [drag, setDrag] = React.useState<{ id: string; at: Point } | null>(null);
  const box = React.useRef<HTMLDivElement>(null);
  const stage = React.useRef<HTMLDivElement>(null);
  const file = React.useRef<HTMLInputElement>(null);

  const scenesAt = (placeId: string) => flow.scenes.filter((s) => s.place === placeId);
  const focusScene = flow.scenes.find((s) => s.id === focus);

  // Coming here from another mode: select the place of the scene you are on.
  React.useEffect(() => {
    if (focusScene?.place && world.places.some((p) => p.id === focusScene.place)) setSel({ kind: "place", id: focusScene.place }); // eslint-disable-line react-hooks/set-state-in-effect
  }, [focus]); // eslint-disable-line react-hooks/exhaustive-deps

  React.useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setBoxSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, [world.map]);

  // The picture, fitted into the view and then zoomed.
  const ratio = natural ? natural.w / natural.h : 1.4;
  const fitW = Math.max(200, Math.min(boxSize.w - 48, (boxSize.h - 48) * ratio));
  const W = fitW * zoom;
  const H = W / ratio;

  const toPoint = (e: { clientX: number; clientY: number }): Point => {
    const r = stage.current!.getBoundingClientRect();
    return [Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), Math.min(1, Math.max(0, (e.clientY - r.top) / r.height))];
  };

  const upload = async (f?: File) => {
    if (!f) return;
    setBusy(true);
    setError("");
    try {
      const url = await uploadImage(slug, f, "world-map", 2400);
      save({ ...world, map: url });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const addPlace = (at: Point) => {
    const id = freshId("New place", new Set(world.places.map((p) => p.id)));
    const region = world.regions.find((r) => r.outline.length >= 3 && inside(at, r.outline))?.id;
    save({ ...world, places: [...world.places, { id, name: "New place", at, region }] });
    setSel({ kind: "place", id });
    setTool("select");
  };
  const closeRegion = () => {
    if (draft.length < 3) return;
    const id = freshId("New region", new Set(world.regions.map((r) => r.id)));
    const outline = draft;
    save({
      ...world,
      regions: [...world.regions, { id, name: "New region", outline }],
      places: world.places.map((p) => (p.region ? p : inside(p.at, outline) ? { ...p, region: id } : p)),
    });
    setDraft([]);
    setSel({ kind: "region", id });
    setTool("select");
  };
  React.useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest("input,textarea,select")) return;
      if (e.key === "Escape") {
        if (draft.length) setDraft([]);
        else {
          setTool("select");
          setSel(null);
        }
      }
      if (e.key === "Enter" && draft.length >= 3) closeRegion();
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });

  const onStageClick = (e: React.MouseEvent) => {
    if (tool === "place") return addPlace(toPoint(e));
    if (tool === "region") {
      const p = toPoint(e);
      const first = draft[0];
      // Clicking the first point again closes the outline.
      if (first && draft.length >= 3 && Math.hypot((p[0] - first[0]) * W, (p[1] - first[1]) * H) < 12) return closeRegion();
      return setDraft((d) => [...d, p]);
    }
    if (e.target === e.currentTarget) setSel(null);
  };

  const updatePlace = (id: string, patch: Partial<WorldPlace>) => save({ ...world, places: world.places.map((p) => (p.id === id ? { ...p, ...patch } : p)) });
  const updateRegion = (id: string, patch: Partial<WorldRegion>) => save({ ...world, regions: world.regions.map((r) => (r.id === id ? { ...r, ...patch } : r)) });
  const removePlace = (id: string) => {
    save({ ...world, places: world.places.filter((p) => p.id !== id) });
    for (const s of scenesAt(id)) setScenePlace(s, undefined);
    setSel(null);
  };
  const removeRegion = (id: string) => {
    save({ ...world, regions: world.regions.filter((r) => r.id !== id), places: world.places.map((p) => (p.region === id ? { ...p, region: undefined } : p)) });
    setSel(null);
  };
  const setScenePlace = (s: FlowScene, place: string | undefined) => {
    const ch = source.chapters.find((c) => c.name === s.file);
    if (ch) onEdit(s.file, writeSceneField(ch.source, "place", place));
  };

  const startDrag = (p: WorldPlace, e: React.PointerEvent) => {
    if (tool !== "select" || readOnly) return;
    e.preventDefault();
    e.stopPropagation();
    setSel({ kind: "place", id: p.id });
    let at = p.at;
    let moved = false;
    const move = (ev: PointerEvent) => {
      moved = true;
      at = toPoint(ev);
      setDrag({ id: p.id, at });
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      setDrag(null);
      if (moved) updatePlace(p.id, { at });
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  const selPlace = sel?.kind === "place" ? world.places.find((p) => p.id === sel.id) : undefined;
  const selRegion = sel?.kind === "region" ? world.regions.find((r) => r.id === sel.id) : undefined;
  const homeless = flow.scenes.filter((s) => !s.place || !world.places.some((p) => p.id === s.place));
  const focusPlace = focusScene?.place;

  if (!world.map) {
    return (
      <div className="flex min-h-0 flex-1 items-center justify-center bg-muted/30 p-8">
        <input ref={file} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={(e) => (upload(e.target.files?.[0]), (e.target.value = ""))} />
        <div className="max-w-[420px] text-center">
          <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-full bg-background text-primary shadow-sm">
            <ImagePlus className="size-6" />
          </div>
          <h2 className="font-display text-[24px] font-bold uppercase">Add your world map</h2>
          <p className="mt-2 text-[14px] leading-relaxed text-muted-foreground">
            Upload a picture of the map: a finished map, a scan or a photo of a drawing. Then put places and regions on it and tie each scene to where it happens.
          </p>
          <button
            type="button"
            disabled={busy || readOnly}
            onClick={() => file.current?.click()}
            className="mt-5 inline-flex h-10 items-center gap-2 rounded-[2px] bg-primary px-5 font-display text-[14px] font-bold uppercase tracking-[0.08em] text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
          >
            {busy ? <Loader2 className="size-4 animate-spin" /> : <ImagePlus className="size-4" />} Upload a map picture
          </button>
          {readOnly && <p className="mt-3 text-[12.5px] text-muted-foreground">Saving is off here, so pictures can&apos;t be uploaded.</p>}
          {error && <p className="mt-3 text-[12.5px] text-destructive">{error}</p>}
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <input ref={file} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={(e) => (upload(e.target.files?.[0]), (e.target.value = ""))} />
      <div className="flex h-10 shrink-0 items-center gap-1 border-b border-border bg-muted/40 px-2">
        {(
          [
            ["select", "Select and move", null],
            ["place", "Add a place", MapPin],
            ["region", "Draw a region", Shapes],
          ] as const
        ).map(([t, l, Icon]) =>
          Icon ? (
            <button
              key={t}
              type="button"
              disabled={readOnly}
              onClick={() => (setTool(tool === t ? "select" : t), setDraft([]))}
              className={cn(
                "flex h-7 items-center gap-1.5 rounded-[2px] px-2.5 text-[12.5px] font-medium disabled:opacity-50",
                tool === t ? "bg-foreground text-background" : "text-foreground hover:bg-foreground/10",
              )}
            >
              <Icon className="size-3.5" /> {l}
            </button>
          ) : null,
        )}
        <span className="mx-1 h-5 w-px bg-border" />
        <IconButton label="Zoom out" onClick={() => setZoom((z) => Math.max(0.5, +(z - 0.25).toFixed(2)))}>
          <Minus />
        </IconButton>
        <span className="w-10 text-center text-[12.5px] tabular-nums text-muted-foreground">{Math.round(zoom * 100)}%</span>
        <IconButton label="Zoom in" onClick={() => setZoom((z) => Math.min(4, +(z + 0.25).toFixed(2)))}>
          <Plus />
        </IconButton>
        <IconButton label="Fit to screen" onClick={() => setZoom(1)}>
          <Maximize />
        </IconButton>
        <p className="ml-3 truncate text-[12.5px] text-muted-foreground">
          {tool === "place"
            ? "Click on the map to put a place there."
            : tool === "region"
              ? draft.length
                ? draft.length >= 3
                  ? "Click the first point, or press Enter, to finish. Esc cancels."
                  : "Keep clicking to draw the outline."
                : "Click around the region to draw its outline."
              : `${world.places.length} places · ${world.regions.length} regions`}
        </p>
        <button type="button" disabled={busy || readOnly} onClick={() => file.current?.click()} className="ml-auto flex h-7 items-center gap-1.5 rounded-[2px] px-2.5 text-[12.5px] text-muted-foreground hover:bg-foreground/10 hover:text-foreground disabled:opacity-50">
          {busy ? <Loader2 className="size-3.5 animate-spin" /> : <ImagePlus className="size-3.5" />} Change picture
        </button>
      </div>
      {error && <p className="border-b border-border bg-destructive/10 px-3 py-1.5 text-[12.5px] text-destructive">{error}</p>}

      <div className="flex min-h-0 flex-1">
        {/* Places and regions */}
        <aside className="hidden w-[240px] shrink-0 flex-col overflow-auto border-r border-border bg-background p-3 lg:flex">
          <p className={cn(label, "px-2 pb-1")}>Regions</p>
          {world.regions.length ? (
            world.regions.map((r) => (
              <button key={r.id} type="button" onClick={() => setSel({ kind: "region", id: r.id })} className={cn("flex w-full items-baseline justify-between gap-2 rounded-[2px] px-2 py-1.5 text-left text-[13.5px] hover:bg-muted", selRegion?.id === r.id && "bg-muted font-semibold")}>
                <span className="truncate">{r.name}</span>
                {r.state && <span className="shrink-0 text-[11.5px] text-muted-foreground">{r.state}</span>}
              </button>
            ))
          ) : (
            <p className="px-2 text-[12.5px] text-muted-foreground">Draw an outline on the map.</p>
          )}
          <p className={cn(label, "px-2 pb-1 pt-4")}>Places</p>
          {world.places.length ? (
            world.places.map((p) => (
              <button key={p.id} type="button" onClick={() => setSel({ kind: "place", id: p.id })} className={cn("flex w-full items-center gap-2 rounded-[2px] px-2 py-1.5 text-left text-[13.5px] hover:bg-muted", selPlace?.id === p.id && "bg-muted font-semibold")}>
                <MapPin className={cn("size-3.5 shrink-0", p.id === focusPlace ? "text-primary" : "text-muted-foreground")} />
                <span className="min-w-0 flex-1 truncate">{p.name}</span>
                {p.hidden && <EyeOff className="size-3 shrink-0 text-muted-foreground" />}
                <span className="shrink-0 text-[11.5px] tabular-nums text-muted-foreground">{scenesAt(p.id).map((s) => s.number).join(", ")}</span>
              </button>
            ))
          ) : (
            <p className="px-2 text-[12.5px] text-muted-foreground">Add a place, then tie scenes to it.</p>
          )}
          {homeless.length > 0 && (
            <>
              <p className={cn(label, "px-2 pb-1 pt-4")}>Scenes without a place</p>
              {homeless.map((s) => (
                <button key={s.id} type="button" onClick={() => onFocus(s.id)} className={cn("flex w-full items-center gap-2 rounded-[2px] px-2 py-1 text-left text-[13px] text-muted-foreground hover:bg-muted hover:text-foreground", focus === s.id && "text-foreground")}>
                  <span className="w-4 shrink-0 text-right tabular-nums">{s.number}</span>
                  <span className="truncate">{s.name}</span>
                </button>
              ))}
            </>
          )}
        </aside>

        {/* The map */}
        <div ref={box} className="min-h-0 min-w-0 flex-1 overflow-auto bg-muted/30">
          <div className="flex min-h-full min-w-full items-center justify-center p-6" style={{ width: W + 48, height: H + 48 }}>
            <div
              ref={stage}
              onClick={onStageClick}
              className={cn("relative shrink-0 select-none overflow-hidden rounded-[2px] shadow-[0_2px_18px_-6px_rgb(0_0_0/0.35)]", tool !== "select" && "cursor-crosshair")}
              style={{ width: W, height: H }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={world.map} alt="World map" draggable={false} onLoad={(e) => setNatural({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })} className="pointer-events-none absolute inset-0 size-full" />
              <svg className="absolute inset-0 size-full" viewBox="0 0 1 1" preserveAspectRatio="none" style={{ pointerEvents: tool === "select" ? "auto" : "none" }} onClick={(e) => e.target === e.currentTarget && setSel(null)}>
                {world.regions.map((r) => {
                  const on = selRegion?.id === r.id;
                  return (
                    <polygon
                      key={r.id}
                      points={r.outline.map((p) => p.join(",")).join(" ")}
                      onClick={(e) => (e.stopPropagation(), setSel({ kind: "region", id: r.id }))}
                      className="cursor-pointer"
                      fill={on ? "var(--primary)" : "currentColor"}
                      fillOpacity={on ? 0.14 : 0.06}
                      stroke={on ? "var(--primary)" : "currentColor"}
                      strokeOpacity={on ? 1 : 0.55}
                      strokeWidth={on ? 2 : 1.5}
                      strokeDasharray="6 4"
                      vectorEffect="non-scaling-stroke"
                    />
                  );
                })}
                {draft.length > 0 && (
                  <polyline points={draft.map((p) => p.join(",")).join(" ")} fill="var(--primary)" fillOpacity={0.08} stroke="var(--primary)" strokeWidth={2} vectorEffect="non-scaling-stroke" />
                )}
              </svg>
              {draft.map((p, i) => (
                <span key={i} className={cn("pointer-events-none absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-primary bg-background", i === 0 && draft.length >= 3 && "size-3.5")} style={{ left: `${p[0] * 100}%`, top: `${p[1] * 100}%` }} />
              ))}
              {world.regions.map((r) => {
                if (r.outline.length < 3) return null;
                const cx = r.outline.reduce((a, p) => a + p[0], 0) / r.outline.length;
                const bottom = Math.max(...r.outline.map((p) => p[1]));
                return (
                  <span key={r.id} className="pointer-events-none absolute -translate-x-1/2 -translate-y-full text-center" style={{ left: `${cx * 100}%`, top: `calc(${bottom * 100}% - 8px)` }}>
                    <span className="block font-display text-[14px] font-bold uppercase tracking-[0.1em] text-foreground [text-shadow:0_0_4px_var(--background),0_0_8px_var(--background)]">{r.name}</span>
                    {r.state && <span className="block text-[11.5px] font-semibold text-primary [text-shadow:0_0_4px_var(--background)]">{r.state}</span>}
                  </span>
                );
              })}
              {world.places.map((p) => {
                const at = drag?.id === p.id ? drag.at : p.at;
                const on = selPlace?.id === p.id;
                const here = p.id === focusPlace;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onPointerDown={(e) => startDrag(p, e)}
                    onClick={(e) => (e.stopPropagation(), setSel({ kind: "place", id: p.id }))}
                    className={cn("group absolute flex -translate-x-[7px] -translate-y-1/2 items-center gap-1.5 whitespace-nowrap", tool === "select" ? "cursor-grab active:cursor-grabbing" : "pointer-events-none")}
                    style={{ left: `${at[0] * 100}%`, top: `${at[1] * 100}%` }}
                  >
                    <span className={cn("size-3.5 shrink-0 rounded-full border-[2.5px] border-background shadow", on || here ? "bg-primary" : "bg-foreground", (on || here) && "ring-4 ring-primary/25")} />
                    <span className={cn("text-[13px] font-semibold [text-shadow:0_0_3px_var(--background),0_0_6px_var(--background),0_0_10px_var(--background)]", on || here ? "text-primary" : "text-foreground", p.hidden && "italic opacity-70")}>{p.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Details */}
        {(selPlace || selRegion) && (
          <aside className="flex w-[300px] shrink-0 flex-col overflow-auto border-l border-border bg-background">
            <div className="flex items-center justify-between border-b border-border px-4 py-3">
              <p className={label}>{selPlace ? "Place" : "Region"}</p>
              <IconButton label="Close" onClick={() => setSel(null)}>
                <X />
              </IconButton>
            </div>
            {selPlace && (
              <PlacePanel
                key={selPlace.id}
                place={selPlace}
                world={world}
                scenes={scenesAt(selPlace.id)}
                all={flow.scenes}
                focus={focus}
                readOnly={readOnly}
                onChange={(patch) => updatePlace(selPlace.id, patch)}
                onAddScene={(s) => setScenePlace(s, selPlace.id)}
                onRemoveScene={(s) => setScenePlace(s, undefined)}
                onFocus={onFocus}
                onOpen={onOpen}
                playHref={(id) => `/manual/${slug}/play?scene=${encodeURIComponent(id)}`}
                onDelete={() => removePlace(selPlace.id)}
              />
            )}
            {selRegion && (
              <RegionPanel
                key={selRegion.id}
                region={selRegion}
                places={world.places.filter((p) => p.region === selRegion.id)}
                readOnly={readOnly}
                onChange={(patch) => updateRegion(selRegion.id, patch)}
                onPlace={(id) => setSel({ kind: "place", id })}
                onDelete={() => removeRegion(selRegion.id)}
              />
            )}
          </aside>
        )}
      </div>
    </div>
  );
}

/** A text field that writes when you pause typing, so the file isn't rewritten on every key. */
function NameField({ value, onChange, disabled, list }: { value: string; onChange: (v: string) => void; disabled?: boolean; list?: string }) {
  const [text, setText] = React.useState(value);
  React.useEffect(() => {
    if (text === value) return;
    const t = setTimeout(() => onChange(text), 350);
    return () => clearTimeout(t);
  }, [text]); // eslint-disable-line react-hooks/exhaustive-deps
  return <TextInput value={text} list={list} disabled={disabled} onChange={(e) => setText(e.target.value)} onFocus={(e) => e.currentTarget.select()} />;
}

function PlacePanel({
  place,
  world,
  scenes,
  all,
  focus,
  readOnly,
  onChange,
  onAddScene,
  onRemoveScene,
  onFocus,
  onOpen,
  playHref,
  onDelete,
}: {
  place: WorldPlace;
  world: World;
  scenes: FlowScene[];
  all: FlowScene[];
  focus: string | null;
  readOnly: boolean;
  onChange: (patch: Partial<WorldPlace>) => void;
  onAddScene: (s: FlowScene) => void;
  onRemoveScene: (s: FlowScene) => void;
  onFocus: (id: string) => void;
  onOpen: (file: string, line: number) => void;
  playHref: (id: string) => string;
  onDelete: () => void;
}) {
  const others = all.filter((s) => s.place !== place.id);
  return (
    <div className="space-y-5 p-4">
      <div className="space-y-1.5">
        <p className={label}>Name</p>
        <NameField value={place.name} disabled={readOnly} onChange={(name) => onChange({ name: name || "Place" })} />
      </div>
      <div className="space-y-1.5">
        <p className={label}>Region</p>
        <Select
          value={place.region ?? ""}
          disabled={readOnly}
          onChange={(e) => onChange({ region: e.target.value || undefined })}
          options={[{ value: "", label: "None" }, ...world.regions.map((r) => ({ value: r.id, label: r.name }))]}
          className="w-full"
        />
      </div>
      <label className="flex items-start justify-between gap-3 text-[13px] leading-snug">
        <span>
          Hidden from players
          <span className="block text-[11.5px] text-muted-foreground">They see it once they get there.</span>
        </span>
        <Switch checked={!!place.hidden} disabled={readOnly} onChange={(v) => onChange({ hidden: v || undefined })} label="Hidden from players" />
      </label>
      <div>
        <p className={cn(label, "pb-1.5")}>Scenes here</p>
        {scenes.length ? (
          <ul className="-mx-2">
            {scenes.map((s) => (
              <li key={s.id} className={cn("group flex items-center gap-2 rounded-[2px] px-2 py-1 hover:bg-muted", focus === s.id && "bg-muted")}>
                <button type="button" onClick={() => onFocus(s.id)} className="flex min-w-0 flex-1 items-center gap-2 text-left">
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full border border-border font-display text-[12px] font-bold">{s.number}</span>
                  <span className="truncate text-[13.5px]">{s.name}</span>
                </button>
                <button type="button" title="Open in Write" onClick={() => onOpen(s.file, s.line)} className="hidden size-6 items-center justify-center rounded-[2px] text-muted-foreground hover:bg-foreground/10 hover:text-foreground group-hover:flex">
                  <PenLine className="size-3.5" />
                </button>
                <Link href={playHref(s.id)} title="Play from here" className="hidden size-6 items-center justify-center rounded-[2px] text-muted-foreground hover:bg-foreground/10 hover:text-primary group-hover:flex">
                  <Play className="size-3.5" />
                </Link>
                {!readOnly && (
                  <button type="button" title="Not here" onClick={() => onRemoveScene(s)} className="hidden size-6 items-center justify-center rounded-[2px] text-muted-foreground hover:bg-foreground/10 hover:text-foreground group-hover:flex">
                    <X className="size-3.5" />
                  </button>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-[12.5px] text-muted-foreground">No scene happens here yet.</p>
        )}
        {!readOnly && others.length > 0 && (
          <Select
            value=""
            onChange={(e) => {
              const s = all.find((x) => x.id === e.target.value);
              if (s) onAddScene(s);
            }}
            options={[{ value: "", label: "Add a scene…" }, ...others.map((s) => ({ value: s.id, label: `${s.number}. ${s.name}` }))]}
            className="mt-2 w-full"
          />
        )}
      </div>
      {!readOnly && (
        <button type="button" onClick={onDelete} className="flex items-center gap-1.5 text-[12.5px] text-muted-foreground hover:text-destructive">
          <Trash2 className="size-3.5" /> Delete place
        </button>
      )}
    </div>
  );
}

function RegionPanel({
  region,
  places,
  readOnly,
  onChange,
  onPlace,
  onDelete,
}: {
  region: WorldRegion;
  places: WorldPlace[];
  readOnly: boolean;
  onChange: (patch: Partial<WorldRegion>) => void;
  onPlace: (id: string) => void;
  onDelete: () => void;
}) {
  return (
    <div className="space-y-5 p-4">
      <div className="space-y-1.5">
        <p className={label}>Name</p>
        <NameField value={region.name} disabled={readOnly} onChange={(name) => onChange({ name: name || "Region" })} />
      </div>
      <div className="space-y-1.5">
        <p className={label}>State at the start</p>
        <NameField value={region.state ?? ""} list="world-states" disabled={readOnly} onChange={(state) => onChange({ state: state || undefined })} />
        <datalist id="world-states">
          {STATES.map((s) => (
            <option key={s} value={s} />
          ))}
        </datalist>
        <p className="text-[11.5px] text-muted-foreground">For example Quiet, Closed off or Overrun.</p>
      </div>
      <div>
        <p className={cn(label, "pb-1.5")}>Places in it</p>
        {places.length ? (
          places.map((p) => (
            <button key={p.id} type="button" onClick={() => onPlace(p.id)} className="-mx-2 flex w-[calc(100%+1rem)] items-center gap-2 rounded-[2px] px-2 py-1 text-left text-[13.5px] hover:bg-muted">
              <MapPin className="size-3.5 text-muted-foreground" /> {p.name}
            </button>
          ))
        ) : (
          <p className="text-[12.5px] text-muted-foreground">None yet.</p>
        )}
      </div>
      {!readOnly && (
        <button type="button" onClick={onDelete} className="flex items-center gap-1.5 text-[12.5px] text-muted-foreground hover:text-destructive">
          <Trash2 className="size-3.5" /> Delete region
        </button>
      )}
    </div>
  );
}
