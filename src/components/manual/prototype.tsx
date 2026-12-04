"use client";

/**
 * UX prototype: one manual, five modes (Write, Story, World, Book, Play) sharing one focus.
 * Reads a real manual; nothing here saves. World places are prototype data until places exist in the model.
 */
import * as React from "react";
import {
  ArrowRight, BookOpen, Check, ChevronLeft, Clock, Command, Download, Flag, Map as MapIcon, Maximize2, Minus, PenLine, Play, Plus,
  Search, Skull, SquareCheck, Swords, Users, Workflow, X,
} from "lucide-react";
import { RavenMark } from "@/components/raven-mark";
import { cn } from "@/lib/utils";
import { formatMinutes, layoutFlow, type Flow, type FlowScene } from "@/lib/manual/scene-flow";

export type ProtoScene = FlowScene & {
  summary: string;
  readAloud: string[];
  sections: string[];
  foes: { name: string; ac?: string; hp?: string; key?: string }[];
  npcs: { name: string; role: string; wants: string }[];
  items: string[];
};

type Mode = "write" | "story" | "world" | "book" | "play";
const MODES: { id: Mode; label: string; icon: React.ComponentType<{ className?: string }>; key: string }[] = [
  { id: "write", label: "Write", icon: PenLine, key: "1" },
  { id: "story", label: "Story", icon: Workflow, key: "2" },
  { id: "world", label: "World", icon: MapIcon, key: "3" },
  { id: "book", label: "Book", icon: BookOpen, key: "4" },
];

/* Prototype places for Day Zero (positions on the world map sketch, 0–1000 × 0–700). */
const PLACES: { id: string; name: string; x: number; y: number; region: string; scenes: string[] }[] = [
  { id: "norreport", name: "Nørreport", x: 420, y: 380, region: "indre-by", scenes: ["scene-the-last-train", "scene-norreport", "scene-the-choice"] },
  { id: "bridge", name: "Dronning Louise's Bridge", x: 300, y: 330, region: "norrebro", scenes: ["scene-the-bridge"] },
  { id: "panum", name: "Panum Institute", x: 150, y: 250, region: "norrebro", scenes: ["scene-panum"] },
  { id: "checkpoint", name: "Gothersgade checkpoint", x: 560, y: 330, region: "indre-by", scenes: ["scene-the-checkpoint"] },
  { id: "kastellet", name: "Kastellet", x: 720, y: 170, region: "kastellet", scenes: ["scene-kastellet", "scene-the-bastion"] },
];
const REGIONS = [
  { id: "norrebro", name: "Nørrebro", state: "Overrun", tone: "danger", d: "M40 90 L250 130 L270 420 L60 450Z", lx: 80, ly: 150 },
  { id: "indre-by", name: "Indre By", state: "Closed off", tone: "muted", d: "M300 360 L650 300 L700 620 L330 660Z", lx: 430, ly: 610 },
  { id: "kastellet", name: "Kastellet", state: "Army", tone: "safe", d: "M650 100 L780 90 L810 230 L670 250Z", lx: 680, ly: 285 },
];
const placeOf = (sceneId: string) => PLACES.find((p) => p.scenes.includes(sceneId));

const label = "font-display uppercase tracking-[0.1em] text-[11px] font-semibold";

export function Prototype({ title, flow, scenes }: { title: string; flow: Flow; scenes: ProtoScene[] }) {
  const [mode, setMode] = React.useState<Mode>("story");
  const [focus, setFocus] = React.useState<string>(scenes[0]?.id ?? "");
  const [palette, setPalette] = React.useState(false);
  const byId = React.useMemo(() => new Map(scenes.map((s) => [s.id, s])), [scenes]);
  const [ready, setReady] = React.useState(false);

  // The address bar carries mode and scene, so a reload or a shared link opens the same place.
  React.useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const m = q.get("mode") as Mode | null;
    const s = q.get("scene");
    if (m) setMode(m); // eslint-disable-line react-hooks/set-state-in-effect
    if (s && byId.has(`scene-${s}`)) setFocus(`scene-${s}`);
    setReady(true);
  }, [byId]);
  React.useEffect(() => {
    if (!ready) return;
    const q = new URLSearchParams({ mode, scene: focus.replace(/^scene-/, "") });
    window.history.replaceState(null, "", `?${q}`);
  }, [mode, focus, ready]);
  React.useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPalette((p) => !p);
      }
      if (e.key === "Escape") setPalette(false);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);

  const go = (m: Mode, id?: string) => {
    if (id) setFocus(id);
    setMode(m);
  };
  const scene = byId.get(focus) ?? scenes[0];

  if (mode === "play") return <PlayMode title={title} flow={flow} scenes={scenes} start={focus} onExit={(id) => go("story", id)} />;

  return (
    <div className="flex h-dvh flex-col bg-background text-foreground">
      <header className="relative z-20 flex h-14 shrink-0 items-center gap-3 border-b border-border px-4">
        <RavenMark className="size-6 text-primary" />
        <div className="min-w-0">
          <p className={cn(label, "leading-none text-muted-foreground")}>Sagas manual</p>
          <p className="font-display text-[19px] font-bold uppercase leading-tight tracking-[0.02em]">{title}</p>
        </div>
        <nav className="absolute left-1/2 flex h-full -translate-x-1/2 items-stretch" aria-label="Modes">
          {MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setMode(m.id)}
              title={`${m.label} · ⌘${m.key}`}
              className={cn(
                "relative flex items-center gap-2 px-4 font-display text-[14px] font-semibold uppercase tracking-[0.08em] transition-colors",
                mode === m.id ? "text-foreground" : "text-muted-foreground hover:text-foreground",
              )}
            >
              <m.icon className="size-4" />
              {m.label}
              <span className={cn("absolute inset-x-3 bottom-0 h-[3px] bg-primary transition-opacity", mode === m.id ? "opacity-100" : "opacity-0")} />
            </button>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <button type="button" onClick={() => setPalette(true)} className="flex h-9 w-56 items-center gap-2 rounded-[2px] border border-border bg-muted px-3 text-[13px] text-muted-foreground hover:border-foreground/30">
            <Search className="size-4" /> Jump to…
            <span className="ml-auto inline-flex items-center gap-0.5 text-[11px]"><Command className="size-3" />K</span>
          </button>
          <button type="button" className="flex h-9 items-center gap-2 rounded-[2px] border border-border px-3 text-[13px] font-medium hover:border-foreground/30">
            <Download className="size-4" /> Export
          </button>
          <button
            type="button"
            onClick={() => setMode("play")}
            className="flex h-9 items-center gap-2 rounded-[2px] bg-primary px-4 font-display text-[14px] font-semibold uppercase tracking-[0.08em] text-primary-foreground hover:brightness-110"
          >
            <Play className="size-4 fill-current" /> Play
          </button>
        </div>
      </header>

      <div key={mode} className="flex min-h-0 flex-1 animate-[proto-in_160ms_ease-out]">
        {mode === "write" && <WriteMode scenes={scenes} focus={scene} onFocus={setFocus} />}
        {mode === "story" && <StoryMode flow={flow} scenes={scenes} focus={scene} onFocus={setFocus} onGo={go} />}
        {mode === "world" && <WorldMode scenes={scenes} focus={scene} onFocus={setFocus} onGo={go} />}
        {mode === "book" && <BookMode flow={flow} scenes={scenes} focus={scene} onFocus={setFocus} />}
      </div>

      <style>{`@keyframes proto-in { from { opacity: 0 } to { opacity: 1 } }`}</style>
      {palette && <Palette scenes={scenes} onPick={(id) => (setFocus(id), setPalette(false))} onClose={() => setPalette(false)} />}
    </div>
  );
}

/* ---------- shared pieces ---------- */

function Facts({ s, className }: { s: FlowScene; className?: string }) {
  const place = placeOf(s.id);
  const rows = [
    ["Time", s.time],
    ["Type", s.type],
    ["Map", s.map],
    ["Place", place?.name],
  ].filter(([, v]) => v);
  return (
    <dl className={cn("grid grid-cols-2 gap-x-4 gap-y-2.5", className)}>
      {rows.map(([k, v]) => (
        <div key={k}>
          <dt className={cn(label, "text-muted-foreground")}>{k}</dt>
          <dd className="text-[13.5px]">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

function SceneTitle({ s, size = "md" }: { s: FlowScene; size?: "md" | "lg" }) {
  return (
    <div>
      <p className={cn(label, "text-primary")}>Scene {s.number}</p>
      <h2 className={cn("font-display font-bold uppercase leading-[0.95] tracking-[0.01em]", size === "lg" ? "text-[40px]" : "text-[26px]")}>{s.name}</h2>
    </div>
  );
}

function Inspector({ s, flow, byId, onFocus, onGo }: { s: ProtoScene; flow: Flow; byId: Map<string, ProtoScene>; onFocus: (id: string) => void; onGo: (m: Mode, id?: string) => void }) {
  const next = flow.links.filter((l) => l.from === s.id);
  const prev = flow.links.filter((l) => l.to === s.id);
  return (
    <aside className="flex w-[340px] shrink-0 flex-col border-l border-border bg-background">
      <div className="flex-1 space-y-6 overflow-auto p-5">
        <SceneTitle s={s} />
        <p className="text-[14px] leading-relaxed text-foreground/85">{s.summary}</p>
        <Facts s={s} />
        <section>
          <p className={cn(label, "mb-2 text-muted-foreground")}>Leads to</p>
          {next.length ? (
            <ul className="space-y-1.5">
              {next.map((l) => (
                <li key={l.to}>
                  <button type="button" onClick={() => onFocus(l.to)} className="group flex w-full items-center gap-3 rounded-[2px] border border-border px-3 py-2 text-left hover:border-foreground/40">
                    <span className="min-w-0 flex-1">
                      {l.label && <span className="block text-[12px] font-semibold text-primary">{l.label}</span>}
                      <span className="block truncate text-[13.5px]">
                        {byId.get(l.to)?.number}. {byId.get(l.to)?.name}
                      </span>
                    </span>
                    <ArrowRight className="size-4 text-muted-foreground group-hover:text-foreground" />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="flex items-center gap-2 text-[13.5px] text-muted-foreground"><Flag className="size-4" /> Ending</p>
          )}
          {prev.length > 0 && (
            <p className="mt-2 text-[12.5px] text-muted-foreground">
              From {prev.map((l) => byId.get(l.from)?.name).join(" or ")}
            </p>
          )}
        </section>
        {(s.npcs.length > 0 || s.foes.length > 0) && (
          <section>
            <p className={cn(label, "mb-2 text-muted-foreground")}>In this scene</p>
            <ul className="space-y-1 text-[13.5px]">
              {s.npcs.map((n) => (
                <li key={n.name} className="flex items-center gap-2"><Users className="size-3.5 text-muted-foreground" /> {n.name}</li>
              ))}
              {s.foes.map((f) => (
                <li key={f.name} className="flex items-center gap-2"><Skull className="size-3.5 text-muted-foreground" /> {f.name}</li>
              ))}
            </ul>
          </section>
        )}
      </div>
      <div className="flex gap-2 border-t border-border p-4">
        <button type="button" onClick={() => onGo("write")} className="flex h-9 flex-1 items-center justify-center gap-2 rounded-[2px] border border-border text-[13px] font-medium hover:border-foreground/40">
          <PenLine className="size-4" /> Edit
        </button>
        <button type="button" onClick={() => onGo("book")} className="flex h-9 flex-1 items-center justify-center gap-2 rounded-[2px] border border-border text-[13px] font-medium hover:border-foreground/40">
          <BookOpen className="size-4" /> Page
        </button>
        <button type="button" onClick={() => onGo("play")} className="flex h-9 flex-1 items-center justify-center gap-2 rounded-[2px] bg-foreground text-[13px] font-medium text-background hover:opacity-90">
          <Play className="size-3.5 fill-current" /> Play here
        </button>
      </div>
    </aside>
  );
}

/* ---------- Story ---------- */

const CW = 272;
const CH = 96;

function StoryMode({ flow, scenes, focus, onFocus, onGo }: { flow: Flow; scenes: ProtoScene[]; focus: ProtoScene; onFocus: (id: string) => void; onGo: (m: Mode, id?: string) => void }) {
  const { placed, width, height } = React.useMemo(() => layoutFlow(flow, CW, CH, 72, 72), [flow]);
  const byId = React.useMemo(() => new Map(scenes.map((s) => [s.id, s])), [scenes]);
  const [zoom, setZoom] = React.useState(0.85);
  const P = 64;
  const times = flow.routes.map((r) => r.minutes);
  const at = (id: string) => placed.get(id)!;
  return (
    <>
      <div className="relative min-w-0 flex-1 overflow-auto bg-muted [background-image:radial-gradient(color-mix(in_oklab,var(--foreground)_14%,transparent)_1px,transparent_1px)] [background-size:24px_24px]">
        <div className="pointer-events-none sticky left-0 top-0 z-10 flex gap-2 p-4">
          <span className="pointer-events-auto rounded-[2px] border border-border bg-background px-3 py-1.5 text-[12.5px] shadow-sm">
            <b className="font-semibold">{scenes.length}</b> scenes · <b className="font-semibold">{flow.routes.length}</b> routes · {formatMinutes(Math.min(...times))}–{formatMinutes(Math.max(...times))}
          </span>
          {flow.warnings.length === 0 && <span className="pointer-events-auto inline-flex items-center gap-1.5 rounded-[2px] border border-border bg-background px-3 py-1.5 text-[12.5px] text-muted-foreground shadow-sm"><Check className="size-3.5 text-emerald-600" /> Every scene reachable</span>}
        </div>
        <div className="relative mx-auto -mt-12" style={{ width: (width + P * 2) * zoom, height: (height + P * 2) * zoom }}>
          <div className="absolute left-0 top-0 origin-top-left" style={{ width: width + P * 2, height: height + P * 2, transform: `scale(${zoom})` }}>
            <svg className="absolute inset-0" width={width + P * 2} height={height + P * 2}>
              <defs>
                <marker id="st-a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 1L9 5L0 9z" fill="color-mix(in oklab, var(--foreground) 45%, transparent)" /></marker>
                <marker id="st-on" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 1L9 5L0 9z" fill="var(--primary)" /></marker>
              </defs>
              {flow.links.map((l) => {
                const a = at(l.from), b = at(l.to);
                const outs = flow.links.filter((k) => k.from === l.from).sort((p, q) => at(p.to).x - at(q.to).x);
                const ins = flow.links.filter((k) => k.to === l.to).sort((p, q) => at(p.from).x - at(q.from).x);
                const sp = (i: number, n: number) => (n > 1 ? (i - (n - 1) / 2) * 48 : 0);
                const x1 = P + a.x + sp(outs.indexOf(l), outs.length), y1 = P + a.y + CH;
                const x2 = P + b.x + sp(ins.indexOf(l), ins.length), y2 = P + b.y - 3;
                const on = l.from === focus.id || l.to === focus.id;
                return (
                  <g key={`${l.from}>${l.to}`}>
                    <path d={`M${x1} ${y1} C${x1} ${(y1 + y2) / 2}, ${x2} ${(y1 + y2) / 2}, ${x2} ${y2}`} fill="none" stroke={on ? "var(--primary)" : "color-mix(in oklab, var(--foreground) 35%, transparent)"} strokeWidth={on ? 2 : 1.5} markerEnd={`url(#${on ? "st-on" : "st-a"})`} />
                    {l.label && (
                      <foreignObject x={(x1 + x2) / 2 - 60} y={(y1 + y2) / 2 - 13} width="120" height="26">
                        <div className="flex h-full items-center justify-center">
                          <span className={cn("rounded-[2px] px-2 py-0.5 font-display text-[12px] font-semibold uppercase tracking-[0.08em]", on ? "bg-primary text-primary-foreground" : "bg-foreground text-background")}>{l.label}</span>
                        </div>
                      </foreignObject>
                    )}
                  </g>
                );
              })}
            </svg>
            {scenes.filter((s) => placed.has(s.id)).map((s) => {
              const p = at(s.id);
              const on = s.id === focus.id;
              const end = !flow.links.some((l) => l.from === s.id);
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => onFocus(s.id)}
                  onDoubleClick={() => onGo("write", s.id)}
                  className={cn(
                    "absolute flex items-stretch overflow-hidden rounded-[2px] border bg-background text-left transition-[box-shadow,border-color]",
                    on ? "border-primary shadow-[0_0_0_1px_var(--primary),0_12px_28px_-12px_rgb(0_0_0/0.35)]" : "border-border shadow-[0_1px_2px_rgb(0_0_0/0.06)] hover:border-foreground/40",
                  )}
                  style={{ left: P + p.x - CW / 2, top: P + p.y, width: CW, height: CH }}
                >
                  <span className={cn("flex w-12 shrink-0 items-center justify-center font-display text-[30px] font-bold", on ? "bg-primary text-primary-foreground" : "bg-muted text-foreground/70")}>
                    {String(s.number).padStart(2, "0")}
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col justify-center px-3.5">
                    <span className="truncate font-display text-[19px] font-bold uppercase leading-none tracking-[0.01em]">{s.name}</span>
                    <span className="mt-2 flex items-center gap-2.5 whitespace-nowrap text-[12px] text-muted-foreground">
                      <span className="inline-flex items-center gap-1"><Clock className="size-3" />{s.time}</span>
                      {s.type && <span className="inline-flex items-center gap-1 truncate"><Swords className="size-3" />{s.type}</span>}
                    </span>
                    {end && <span className={cn(label, "mt-1.5 text-primary")}>Ending</span>}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
        <div className="sticky bottom-4 left-4 z-10 ml-4 inline-flex items-center rounded-[2px] border border-border bg-background shadow-sm">
          <button type="button" aria-label="Zoom out" onClick={() => setZoom((z) => Math.max(0.5, z - 0.1))} className="flex size-9 items-center justify-center hover:bg-muted"><Minus className="size-4" /></button>
          <span className="w-12 text-center text-[12px] tabular-nums">{Math.round(zoom * 100)}%</span>
          <button type="button" aria-label="Zoom in" onClick={() => setZoom((z) => Math.min(1.4, z + 0.1))} className="flex size-9 items-center justify-center hover:bg-muted"><Plus className="size-4" /></button>
          <span className="h-5 w-px bg-border" />
          <button type="button" aria-label="Fit" onClick={() => setZoom(0.85)} className="flex size-9 items-center justify-center hover:bg-muted"><Maximize2 className="size-4" /></button>
        </div>
      </div>
      <Inspector s={focus} flow={flow} byId={byId} onFocus={onFocus} onGo={onGo} />
    </>
  );
}

/* ---------- World ---------- */

function WorldMap({ route = [], current, focusPlace, onPlace, dark }: { route?: string[]; current?: string; focusPlace?: string; onPlace: (id: string) => void; dark?: boolean }) {
  const pts = route.map((id) => placeOf(id)).filter((p, i, a) => p && p !== a[i - 1]) as typeof PLACES;
  return (
    <svg viewBox="0 0 1000 700" preserveAspectRatio="xMidYMid meet" className="size-full" role="img" aria-label="World map">
      <defs>
        <pattern id="hatch" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="10" stroke="var(--primary)" strokeWidth="2.5" opacity=".28" /></pattern>
      </defs>
      <rect x="-500" y="-300" width="2000" height="1300" fill={dark ? "#1b1a18" : "#efe9dd"} />
      <path d="M760 -300 L760 0 C780 140 800 280 860 380 C920 480 960 600 1000 1000 L1500 1000 L1500 -300Z" fill={dark ? "#20272b" : "#cfdad9"} />
      <path d="M262 110 C254 230 258 360 276 500 L302 505 C286 360 282 230 290 110Z" fill={dark ? "#20272b" : "#cfdad9"} />
      {REGIONS.map((r) => (
        <g key={r.id}>
          <path d={r.d} fill={r.tone === "danger" ? "url(#hatch)" : r.tone === "safe" ? "rgb(21 128 61 / .1)" : "rgb(0 0 0 / .04)"} stroke={r.tone === "danger" ? "var(--primary)" : r.tone === "safe" ? "#15803d" : "currentColor"} strokeOpacity={r.tone === "muted" ? 0.35 : 0.9} strokeWidth="1.5" strokeDasharray={r.tone === "safe" ? undefined : "6 5"} />
          <text x={r.lx} y={r.ly} className="font-display" fontSize="20" fontWeight="700" letterSpacing="1.5" fill="currentColor">{r.name.toUpperCase()}</text>
          <text x={r.lx} y={r.ly + 20} fontSize="13" fontWeight="600" fill={r.tone === "danger" ? "var(--primary)" : r.tone === "safe" ? "#15803d" : "currentColor"} opacity={r.tone === "muted" ? 0.6 : 1}>{r.state}</text>
        </g>
      ))}
      {pts.length > 1 && <polyline points={pts.map((p) => `${p.x},${p.y}`).join(" ")} fill="none" stroke="var(--primary)" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" />}
      {PLACES.map((p) => {
        const here = current && p.scenes.includes(current);
        const sel = focusPlace === p.id;
        return (
          <g key={p.id} onClick={() => onPlace(p.id)} className="cursor-pointer" style={{ paintOrder: "stroke" }}>
            {here && <circle cx={p.x} cy={p.y} r="22" fill="var(--primary)" opacity=".18" />}
            <circle cx={p.x} cy={p.y} r={here || sel ? 11 : 8} fill={here || sel ? "var(--primary)" : dark ? "#f1eee8" : "#111"} stroke={sel ? "var(--primary)" : dark ? "#1b1a18" : "#efe9dd"} strokeWidth="3" />
            <text x={p.x + 16} y={p.y + 5} fontSize="15" fontWeight={here || sel ? 700 : 600} fill={here || sel ? "var(--primary)" : "currentColor"} stroke={dark ? "#1b1a18" : "#efe9dd"} strokeWidth="4" strokeLinejoin="round">{p.name}</text>
          </g>
        );
      })}
    </svg>
  );
}

function WorldMode({ scenes, focus, onFocus, onGo }: { scenes: ProtoScene[]; focus: ProtoScene; onFocus: (id: string) => void; onGo: (m: Mode, id?: string) => void }) {
  const place = placeOf(focus.id) ?? PLACES[0];
  const byId = new Map(scenes.map((s) => [s.id, s]));
  return (
    <>
      <aside className="w-[260px] shrink-0 overflow-auto border-r border-border p-4">
        {REGIONS.map((r) => (
          <div key={r.id} className="mb-5">
            <p className={cn(label, "mb-1.5 flex justify-between text-muted-foreground")}>{r.name}<span className={r.tone === "danger" ? "text-primary" : ""}>{r.state}</span></p>
            {PLACES.filter((p) => p.region === r.id).map((p) => (
              <button key={p.id} type="button" onClick={() => onFocus(p.scenes[0])} className={cn("flex w-full items-center justify-between rounded-[2px] px-2 py-1.5 text-left text-[13.5px]", p.id === place.id ? "bg-foreground text-background" : "hover:bg-muted")}>
                {p.name}
                <span className="text-[11.5px] opacity-60">{p.scenes.map((id) => byId.get(id)?.number).join(", ")}</span>
              </button>
            ))}
          </div>
        ))}
        <p className="text-[12px] leading-relaxed text-muted-foreground">Drag a pin to move a place. Drop a scene on a pin to set where it happens.</p>
      </aside>
      <div className="min-w-0 flex-1 bg-muted p-6">
        <div className="size-full overflow-hidden rounded-[2px] border border-border bg-[#efe9dd] shadow-sm">
          <WorldMap focusPlace={place.id} onPlace={(id) => onFocus(PLACES.find((p) => p.id === id)!.scenes[0])} />
        </div>
      </div>
      <aside className="flex w-[340px] shrink-0 flex-col border-l border-border">
        <div className="flex-1 space-y-5 overflow-auto p-5">
          <div>
            <p className={cn(label, "text-primary")}>Place</p>
            <h2 className="font-display text-[26px] font-bold uppercase leading-[0.95]">{place.name}</h2>
            <p className="mt-1 text-[13px] text-muted-foreground">{REGIONS.find((r) => r.id === place.region)?.name}</p>
          </div>
          <section>
            <p className={cn(label, "mb-2 text-muted-foreground")}>Scenes here</p>
            <ul className="space-y-1.5">
              {place.scenes.map((id) => {
                const s = byId.get(id);
                if (!s) return null;
                return (
                  <li key={id}>
                    <button type="button" onClick={() => onFocus(id)} className={cn("flex w-full items-center gap-3 rounded-[2px] border px-3 py-2 text-left", id === focus.id ? "border-primary" : "border-border hover:border-foreground/40")}>
                      <span className="font-display text-[20px] font-bold text-muted-foreground">{String(s.number).padStart(2, "0")}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13.5px] font-medium">{s.name}</span>
                        <span className="block text-[12px] text-muted-foreground">{s.time} · {s.type}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
          {focus.npcs.length > 0 && (
            <section>
              <p className={cn(label, "mb-2 text-muted-foreground")}>People here</p>
              {focus.npcs.map((n) => (
                <p key={n.name} className="text-[13.5px]"><b className="font-semibold">{n.name}</b> <span className="text-muted-foreground">{n.role}</span></p>
              ))}
            </section>
          )}
        </div>
        <div className="flex gap-2 border-t border-border p-4">
          <button type="button" onClick={() => onGo("story")} className="flex h-9 flex-1 items-center justify-center gap-2 rounded-[2px] border border-border text-[13px] font-medium hover:border-foreground/40"><Workflow className="size-4" /> In the story</button>
          <button type="button" onClick={() => onGo("play")} className="flex h-9 flex-1 items-center justify-center gap-2 rounded-[2px] bg-foreground text-[13px] font-medium text-background"><Play className="size-3.5 fill-current" /> Play here</button>
        </div>
      </aside>
    </>
  );
}

/* ---------- Write (how focus lands in the existing editor) ---------- */

function WriteMode({ scenes, focus, onFocus }: { scenes: ProtoScene[]; focus: ProtoScene; onFocus: (id: string) => void }) {
  return (
    <>
      <aside className="w-[260px] shrink-0 overflow-auto border-r border-border bg-muted/50 p-3">
        <p className={cn(label, "px-2 pb-2 text-muted-foreground")}>Scenes</p>
        {scenes.map((s) => (
          <div key={s.id}>
            <button type="button" onClick={() => onFocus(s.id)} className={cn("flex w-full items-center gap-2 rounded-[2px] px-2 py-1.5 text-left text-[13.5px]", s.id === focus.id ? "bg-background font-medium shadow-[0_0_0_1px_var(--border)]" : "hover:bg-background/70")}>
              <span className="w-5 text-right text-muted-foreground">{s.number}</span> {s.name}
            </button>
            {s.id === focus.id && (
              <ul className="mb-1 ml-9 border-l border-border pl-3">
                {s.sections.map((h) => <li key={h} className="py-0.5 text-[12.5px] text-muted-foreground">{h}</li>)}
              </ul>
            )}
          </div>
        ))}
      </aside>
      <div className="min-w-0 flex-1 overflow-auto">
        <div className="mx-auto max-w-[720px] px-10 py-10">
          <SceneTitle s={focus} size="lg" />
          <div className="mt-6 rounded-[2px] border border-border p-5">
            <p className={cn(label, "mb-3 text-muted-foreground")}>Scene facts</p>
            <Facts s={focus} className="grid-cols-4" />
          </div>
          <p className="mt-6 text-[16px] leading-relaxed">{focus.summary}</p>
          {focus.readAloud[0] && <div className="mt-5 border-l-[3px] border-primary bg-primary/5 px-5 py-4 italic leading-relaxed">{focus.readAloud[0]}</div>}
          {focus.sections.map((h) => <h3 key={h} className="mt-8 font-display text-[22px] font-bold uppercase">{h}</h3>)}
        </div>
      </div>
    </>
  );
}

/* ---------- Book ---------- */

function BookMode({ flow, scenes, focus, onFocus }: { flow: Flow; scenes: ProtoScene[]; focus: ProtoScene; onFocus: (id: string) => void }) {
  const page = (s: FlowScene) => 8 + s.number * 3;
  const byId = new Map(scenes.map((s) => [s.id, s]));
  const next = flow.links.filter((l) => l.from === focus.id);
  return (
    <div className="flex min-w-0 flex-1 items-start justify-center gap-0 overflow-auto bg-[#e9e6e1] p-10">
      <div className="flex shadow-[0_20px_50px_-20px_rgb(0_0_0/0.45)]">
        {/* Left page: the flowchart, printed from the same links */}
        <div className="relative h-[760px] w-[537px] bg-[#fbf8f1] px-12 py-12 font-serif text-[#1f1b16]">
          <p className="font-display text-[13px] font-semibold uppercase tracking-[0.12em] text-primary">How the night can go</p>
          <h2 className="font-display text-[34px] font-bold uppercase leading-none">Scene flow</h2>
          <ol className="mt-8 space-y-0">
            {scenes.map((s) => {
              const outs = flow.links.filter((l) => l.from === s.id);
              return (
                <li key={s.id}>
                  <button type="button" onClick={() => onFocus(s.id)} className={cn("flex w-full items-baseline gap-3 border-b border-[#d8cfbf] py-2 text-left", s.id === focus.id && "text-primary")}>
                    <span className="w-7 font-display text-[20px] font-bold">{s.number}</span>
                    <span className="flex-1 text-[15px] font-semibold">{s.name}</span>
                    <span className="text-[12px] text-[#6b6257]">{outs.length > 1 ? outs.map((o) => `${o.label} → ${byId.get(o.to)?.number}`).join(" · ") : s.time}</span>
                    <span className="w-8 text-right text-[12px]">p. {page(s)}</span>
                  </button>
                </li>
              );
            })}
          </ol>
          <p className="absolute bottom-8 left-12 text-[11px] text-[#6b6257]">6</p>
        </div>
        {/* Right page: the focused scene's last column, with Where next */}
        <div className="relative h-[760px] w-[537px] border-l border-[#e5dccb] bg-[#fbf8f1] font-serif text-[#1f1b16]">
          <div className="h-[150px] bg-[linear-gradient(180deg,#2c3136,#5a6066_60%,#7d6f62)]" />
          <div className="px-12 pt-6">
            <p className="font-display text-[13px] font-semibold uppercase tracking-[0.12em] text-primary">Scene {focus.number}</p>
            <h2 className="font-display text-[38px] font-bold uppercase leading-none">{focus.name}</h2>
            <p className="mt-4 text-[14.5px] leading-relaxed">{focus.summary}</p>
            <div className="absolute inset-x-12 bottom-16 border-t-2 border-[#1f1b16] pt-3">
              <p className="font-display text-[13px] font-semibold uppercase tracking-[0.12em]">Where next</p>
              {next.length ? (
                next.map((l) => (
                  <p key={l.to} className="mt-1.5 flex items-baseline gap-2 text-[14.5px]">
                    {l.label && <b>{l.label}:</b>}
                    <span className="flex-1">Scene {byId.get(l.to)?.number}, {byId.get(l.to)?.name}</span>
                    <span className="font-display text-[15px] font-bold">p. {page(byId.get(l.to)!)}</span>
                  </p>
                ))
              ) : (
                <p className="mt-1.5 text-[14.5px]">The end. Turn to the epilogue, p. 30.</p>
              )}
            </div>
          </div>
          <p className="absolute bottom-8 right-12 text-[11px] text-[#6b6257]">{page(focus)}</p>
        </div>
      </div>
    </div>
  );
}

/* ---------- Play ---------- */

function PlayMode({ title, flow, scenes, start, onExit }: { title: string; flow: Flow; scenes: ProtoScene[]; start: string; onExit: (id: string) => void }) {
  const byId = React.useMemo(() => new Map(scenes.map((s) => [s.id, s])), [scenes]);
  const [route, setRoute] = React.useState<string[]>(() => {
    // Starting mid-story: assume the way here went through the first branch at each choice.
    const path: string[] = [];
    let at = scenes[0]?.id;
    while (at && at !== start && path.length < 20) {
      path.push(at);
      const outs = flow.links.filter((l) => l.from === at);
      at = (outs.find((l) => reaches(flow, l.to, start)) ?? outs[0])?.to;
    }
    return [...path, start];
  });
  const [view, setView] = React.useState<"scene" | "world">("scene");
  const [tab, setTab] = React.useState<"people" | "foes" | "notes">("foes");
  const [noise, setNoise] = React.useState(3);
  const [read, setRead] = React.useState<string | null>(null);
  const [started] = React.useState(() => Date.now() - 80 * 60000);
  const current = byId.get(route.at(-1)!)!;
  const next = flow.links.filter((l) => l.from === current.id);
  const taken = new Set(route);
  const played = route.slice(0, -1).reduce((t, id) => t + (byId.get(id)?.minutes ?? 0), 0);
  void started;

  const advance = (to: string) => setRoute((r) => [...r, to]);
  React.useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const n = Number(e.key);
      if (n >= 1 && n <= next.length) advance(next[n - 1].to);
      if (e.key === "Escape") setRead(null);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });

  return (
    <div data-style="vanguardnight" className="flex h-dvh flex-col bg-background text-foreground">
      <header className="flex h-14 shrink-0 items-center gap-4 border-b border-border px-4">
        <button type="button" onClick={() => onExit(current.id)} className="flex h-9 items-center gap-1.5 rounded-[2px] px-2 text-[13px] text-muted-foreground hover:bg-secondary hover:text-foreground">
          <ChevronLeft className="size-4" /> Back to writing
        </button>
        <span className="h-6 w-px bg-border" />
        <RavenMark className="size-5 text-primary" />
        <p className="font-display text-[18px] font-bold uppercase tracking-[0.04em]">{title}</p>
        <span className={cn(label, "rounded-[2px] bg-primary px-2 py-1 text-primary-foreground")}>Live</span>
        <div className="ml-auto flex items-center gap-5 text-[13px] text-muted-foreground">
          <span className="inline-flex items-center gap-1.5"><Clock className="size-4" /> <b className="font-semibold text-foreground">{formatMinutes(played || 0)}</b> of ~{formatMinutes(Math.max(...flow.routes.map((r) => r.minutes)))}</span>
          <div className="flex rounded-[2px] bg-secondary p-0.5">
            {(["scene", "world"] as const).map((v) => (
              <button key={v} type="button" onClick={() => setView(v)} className={cn("flex h-8 items-center gap-1.5 rounded-[2px] px-3 font-display text-[13px] font-semibold uppercase tracking-[0.08em]", view === v ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground")}>
                {v === "scene" ? <BookOpen className="size-4" /> : <MapIcon className="size-4" />}
                {v}
              </button>
            ))}
          </div>
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        {/* Route */}
        <aside className="w-[248px] shrink-0 overflow-auto border-r border-border p-4">
          <p className={cn(label, "mb-3 text-muted-foreground")}>Tonight</p>
          <ol className="relative space-y-1 before:absolute before:bottom-3 before:left-[15px] before:top-3 before:w-px before:bg-border">
            {scenes.map((s) => {
              const done = taken.has(s.id) && s.id !== current.id;
              const now = s.id === current.id;
              const gone = !taken.has(s.id) && !canStillReach(flow, current.id, s.id);
              const choice = flow.links.find((l) => l.to === s.id && l.label && taken.has(l.from) && taken.has(s.id));
              return (
                <li key={s.id} className={cn("relative flex items-start gap-3 py-1.5", gone && "opacity-30")}>
                  <span className={cn("relative z-10 mt-0.5 flex size-[31px] shrink-0 items-center justify-center rounded-full border font-display text-[15px] font-bold", now ? "border-primary bg-primary text-primary-foreground" : done ? "border-foreground/40 bg-background text-foreground" : "border-border bg-background text-muted-foreground")}>
                    {done ? <Check className="size-4" /> : s.number}
                  </span>
                  <span className="min-w-0 pt-1">
                    {choice && <span className="block text-[11.5px] font-semibold text-primary">{choice.label}</span>}
                    <span className={cn("block truncate text-[14px]", now ? "font-semibold" : done ? "text-foreground/80" : "text-muted-foreground", gone && "line-through")}>{s.name}</span>
                    <span className="block text-[11.5px] text-muted-foreground">{s.time}</span>
                  </span>
                </li>
              );
            })}
          </ol>
        </aside>

        {/* The scene, or the world */}
        <main className="relative min-w-0 flex-1 overflow-auto">
          {view === "scene" ? (
            <article className="mx-auto max-w-[720px] px-10 pb-40 pt-10">
              <SceneTitle s={current} size="lg" />
              <div className="mt-4 flex flex-wrap gap-x-6 gap-y-1 border-y border-border py-2.5 text-[13px] text-muted-foreground">
                <span><b className="font-semibold text-foreground">{current.time}</b> planned</span>
                {current.type && <span>{current.type}</span>}
                {current.map && <span>{current.map}</span>}
                {placeOf(current.id) && <span>{placeOf(current.id)!.name}</span>}
                <span className="ml-auto">Book p. {8 + current.number * 3}</span>
              </div>
              <p className="mt-6 font-serif text-[19px] leading-[1.6] text-foreground/90">{current.summary}</p>
              {current.readAloud.map((r, i) => (
                <button key={i} type="button" onClick={() => setRead(r)} className="group mt-6 block w-full border-l-[3px] border-primary bg-secondary px-6 py-5 text-left">
                  <span className={cn(label, "mb-2 flex items-center justify-between text-primary")}>Read aloud <span className="text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100">Tap to read full screen</span></span>
                  <span className="block font-serif text-[19px] italic leading-[1.6]">{r}</span>
                </button>
              ))}
              {current.sections.length > 0 && (
                <div className="mt-8">
                  <p className={cn(label, "mb-2 text-muted-foreground")}>In this scene</p>
                  <div className="flex flex-wrap gap-2">
                    {current.sections.map((h) => <span key={h} className="rounded-[2px] border border-border px-3 py-1.5 text-[13.5px]">{h}</span>)}
                  </div>
                </div>
              )}
            </article>
          ) : (
            <div className="size-full p-6"><div className="size-full overflow-hidden rounded-[2px] border border-border bg-[#1b1a18]"><WorldMap dark route={route} current={current.id} onPlace={() => {}} /></div></div>
          )}

          {/* Where next: always at hand */}
          <div className="sticky bottom-0 border-t border-border bg-background/95 px-10 py-4 backdrop-blur">
            <div className="mx-auto flex max-w-[720px] items-center gap-3">
              <p className={cn(label, "w-24 shrink-0 text-muted-foreground")}>Where next</p>
              {next.length ? (
                next.map((l, i) => {
                  const s = byId.get(l.to)!;
                  return (
                    <button key={l.to} type="button" onClick={() => advance(l.to)} className="group flex h-14 flex-1 items-center gap-3 rounded-[2px] border border-border px-4 text-left hover:border-primary hover:bg-primary hover:text-primary-foreground">
                      <span className="flex size-6 items-center justify-center rounded-[2px] border border-current text-[12px] font-semibold opacity-60">{i + 1}</span>
                      <span className="min-w-0 flex-1">
                        {l.label && <span className="block text-[12px] font-semibold text-primary group-hover:text-primary-foreground">{l.label}</span>}
                        <span className="block truncate font-display text-[17px] font-bold uppercase leading-tight">{s.name}</span>
                      </span>
                      <ArrowRight className="size-5" />
                    </button>
                  );
                })
              ) : (
                <button type="button" onClick={() => onExit(current.id)} className="flex h-14 flex-1 items-center justify-center gap-2 rounded-[2px] bg-primary font-display text-[17px] font-bold uppercase text-primary-foreground"><Flag className="size-5" /> End the session</button>
              )}
            </div>
          </div>
        </main>

        {/* At hand */}
        <aside className="flex w-[320px] shrink-0 flex-col border-l border-border">
          <div className="flex border-b border-border">
            {([["foes", "Foes", Skull], ["people", "People", Users], ["notes", "Clues", SquareCheck]] as const).map(([id, l, Icon]) => (
              <button key={id} type="button" onClick={() => setTab(id)} className={cn("relative flex h-11 flex-1 items-center justify-center gap-1.5 font-display text-[13px] font-semibold uppercase tracking-[0.08em]", tab === id ? "text-foreground" : "text-muted-foreground hover:text-foreground")}>
                <Icon className="size-4" /> {l}
                {tab === id && <span className="absolute inset-x-3 bottom-0 h-[2px] bg-primary" />}
              </button>
            ))}
          </div>
          <div className="flex-1 space-y-2 overflow-auto p-4">
            {tab === "foes" && (current.foes.length ? current.foes.map((f) => (
              <div key={f.name} className="rounded-[2px] border border-border bg-card p-3">
                <div className="flex items-baseline justify-between"><p className="font-display text-[17px] font-bold uppercase">{f.name}</p><p className="text-[12px] text-muted-foreground">{f.ac && `AC ${f.ac}`}{f.hp && ` · HP ${f.hp}`}</p></div>
                {f.key && <p className="mt-1 text-[13px] leading-snug text-foreground/80">{f.key}</p>}
              </div>
            )) : <p className="text-[13px] text-muted-foreground">No fights planned in this scene.</p>)}
            {tab === "people" && (current.npcs.length ? current.npcs.map((n) => (
              <div key={n.name} className="rounded-[2px] border border-border bg-card p-3">
                <p className="font-display text-[17px] font-bold uppercase">{n.name}</p>
                <p className="text-[12.5px] text-muted-foreground">{n.role}</p>
                {n.wants && <p className="mt-1.5 text-[13px]"><b className="font-semibold">Wants:</b> {n.wants}</p>}
              </div>
            )) : <p className="text-[13px] text-muted-foreground">Nobody new here.</p>)}
            {tab === "notes" && (
              <>
                {["The samples buy a seat on the helicopter", "Signe's lab handled patient zero", "Ella is bitten"].map((c, i) => (
                  <label key={c} className="flex cursor-pointer items-start gap-2.5 rounded-[2px] px-1 py-1.5 text-[13.5px]">
                    <input type="checkbox" defaultChecked={i !== 1} className="mt-0.5 size-4 accent-[var(--primary)]" /> {c}
                  </label>
                ))}
                <p className="pt-1 text-[11.5px] text-muted-foreground">Prototype clues. Real ones come from clue blocks.</p>
              </>
            )}
          </div>
          <div className="border-t border-border p-4">
            <p className={cn(label, "mb-2 flex justify-between text-muted-foreground")}>Noise <span className="text-foreground">{noise} / 10</span></p>
            <div className="flex gap-1">
              {Array.from({ length: 10 }, (_, i) => (
                <button key={i} type="button" aria-label={`Noise ${i + 1}`} onClick={() => setNoise(i + 1 === noise ? i : i + 1)} className={cn("h-7 flex-1 rounded-[2px]", i < noise ? (i >= 6 ? "bg-primary" : "bg-foreground") : "bg-secondary", (i === 3 || i === 6 || i === 9) && "ring-1 ring-inset ring-primary/60")} />
              ))}
            </div>
          </div>
        </aside>
      </div>

      {read && (
        <button type="button" onClick={() => setRead(null)} className="fixed inset-0 z-50 flex items-center justify-center bg-background/97 p-16 text-left">
          <span className="max-w-[900px]">
            <span className={cn(label, "mb-6 block text-primary")}>Read aloud · {current.name}</span>
            <span className="block font-serif text-[34px] italic leading-[1.5]">{read}</span>
            <span className="mt-10 flex items-center gap-2 text-[13px] text-muted-foreground"><X className="size-4" /> Tap or press Esc to close</span>
          </span>
        </button>
      )}
    </div>
  );
}

function reaches(flow: Flow, from: string, to: string, seen = new Set<string>()): boolean {
  if (from === to) return true;
  if (seen.has(from)) return false;
  seen.add(from);
  return flow.links.filter((l) => l.from === from).some((l) => reaches(flow, l.to, to, seen));
}
const canStillReach = (flow: Flow, from: string, to: string) => reaches(flow, from, to);

/* ---------- Jump to (⌘K) ---------- */

function Palette({ scenes, onPick, onClose }: { scenes: ProtoScene[]; onPick: (id: string) => void; onClose: () => void }) {
  const [q, setQ] = React.useState("");
  const items = [
    ...scenes.map((s) => ({ id: s.id, kind: "Scene", name: s.name, hint: `Scene ${s.number}`, to: s.id })),
    ...scenes.flatMap((s) => s.npcs.map((n) => ({ id: `${s.id}:${n.name}`, kind: "NPC", name: n.name, hint: s.name, to: s.id }))),
    ...PLACES.map((p) => ({ id: p.id, kind: "Place", name: p.name, hint: REGIONS.find((r) => r.id === p.region)?.name ?? "", to: p.scenes[0] })),
  ].filter((i) => i.name.toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-foreground/20 pt-[14vh]" onClick={onClose}>
      <div className="w-[560px] overflow-hidden rounded-[2px] border border-border bg-background shadow-[0_30px_60px_-20px_rgb(0_0_0/0.45)]" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-2 border-b border-border px-4">
          <Search className="size-4 text-muted-foreground" />
          <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Jump to a scene, person or place" className="h-12 flex-1 bg-transparent text-[15px] outline-none" />
        </div>
        <ul className="max-h-[360px] overflow-auto p-1.5">
          {items.slice(0, 12).map((i) => (
            <li key={i.id}>
              <button type="button" onClick={() => onPick(i.to)} className="flex w-full items-center gap-3 rounded-[2px] px-3 py-2 text-left hover:bg-muted">
                <span className={cn(label, "w-12 text-muted-foreground")}>{i.kind}</span>
                <span className="flex-1 text-[14px]">{i.name}</span>
                <span className="text-[12px] text-muted-foreground">{i.hint}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

