"use client";

import * as React from "react";
import { AlertTriangle, Maximize, Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { buildModel } from "@/lib/manual/model";
import { formatMinutes, layoutFlow, sceneFlow, type Flow, type FlowLink, type FlowScene } from "@/lib/manual/scene-flow";
import type { ManualSource } from "@/lib/manual/types";
import { IconButton, Tip } from "./ui";

const W = 232;
const H = 86;
const GX = 56;
const GY = 64;
const PAD = 48;

/** The scenes as cards, with arrows for where play goes next. Click a card to open it. */
export function SceneMap({ source, onOpen }: { source: ManualSource; onOpen: (file: string, line: number) => void }) {
  const flow = React.useMemo(() => sceneFlow(buildModel(source).entities), [source]);
  const { placed, width, height } = React.useMemo(() => layoutFlow(flow, W, H, GX, GY), [flow]);
  const [hover, setHover] = React.useState<string | null>(null);
  const [zoom, setZoom] = React.useState(1);
  const box = React.useRef<HTMLDivElement>(null);
  const floating = flow.scenes.filter((s) => s.floating);
  const byId = new Map(flow.scenes.map((s) => [s.id, s]));
  const warn = new Map<string, string[]>();
  for (const w of flow.warnings) warn.set(w.scene, [...(warn.get(w.scene) ?? []), w.message]);

  const floatW = floating.length ? W + GX : 0;
  const canvasW = width + floatW + PAD * 2;
  const canvasH = Math.max(height, floating.length * (H + 16) + 28) + PAD * 2 + 40;

  const fit = React.useCallback(() => {
    const el = box.current;
    if (!el) return;
    setZoom(Math.max(0.8, Math.min(1, (el.clientWidth - 16) / canvasW, (el.clientHeight - 16) / canvasH)));
  }, [canvasW, canvasH]);
  React.useEffect(fit, [fit]);

  const near = (l: FlowLink) => hover !== null && (l.from === hover || l.to === hover);
  const times = flow.routes.map((r) => r.minutes).filter((m) => m > 0);
  const lo = Math.min(...times);
  const hi = Math.max(...times);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex h-10 shrink-0 items-center gap-0.5 border-b border-border bg-muted/40 px-2">
        <IconButton label="Zoom out" onClick={() => setZoom((z) => Math.max(0.4, +(z - 0.1).toFixed(2)))}>
          <Minus />
        </IconButton>
        <span className="w-10 text-center text-[12.5px] tabular-nums text-muted-foreground">{Math.round(zoom * 100)}%</span>
        <IconButton label="Zoom in" onClick={() => setZoom((z) => Math.min(1.5, +(z + 0.1).toFixed(2)))}>
          <Plus />
        </IconButton>
        <IconButton label="Fit to screen" onClick={fit}>
          <Maximize />
        </IconButton>
        <div className="ml-auto flex items-center gap-3 pr-1 text-[12.5px] text-muted-foreground">
          {flow.warnings.length > 0 && (
            <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400">
              <AlertTriangle className="size-3.5" /> {flow.warnings.length} to check
            </span>
          )}
          <span>
            {flow.scenes.length} scenes · {flow.routes.length} {flow.routes.length === 1 ? "route" : "routes"}
            {times.length > 0 && ` · ${lo === hi ? formatMinutes(lo) : `${formatMinutes(lo)} – ${formatMinutes(hi)}`}`}
          </span>
        </div>
      </div>

      <div ref={box} className="min-h-0 flex-1 overflow-auto bg-muted/30 [background-image:radial-gradient(var(--border)_1px,transparent_1px)] [background-size:20px_20px]">
        <div className="relative mx-auto" style={{ width: canvasW * zoom, height: canvasH * zoom }}>
          <div className="absolute left-0 top-0 origin-top-left" style={{ width: canvasW, height: canvasH, transform: `scale(${zoom})` }}>
            <svg className="pointer-events-none absolute inset-0" width={canvasW} height={canvasH}>
              <defs>
                <marker id="sm-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                  <path d="M0 1 L9 5 L0 9 z" fill="var(--muted-foreground)" />
                </marker>
                <marker id="sm-arrow-on" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                  <path d="M0 1 L9 5 L0 9 z" fill="var(--primary)" />
                </marker>
              </defs>
              {flow.links.map((l) => (
                <Edge key={`${l.from}>${l.to}`} link={l} flow={flow} placed={placed} on={near(l)} />
              ))}
            </svg>
            {flow.links
              .filter((l) => l.label)
              .map((l) => {
                const p = edgeMid(l, flow, placed);
                return (
                  p && (
                    <span
                      key={`lbl-${l.from}>${l.to}`}
                      className={cn(
                        "absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full border bg-background px-2 py-0.5 text-[11.5px] font-medium shadow-sm",
                        near(l) ? "border-primary text-primary" : "border-border text-foreground/80",
                      )}
                      style={{ left: p.x, top: p.y }}
                    >
                      {l.label}
                    </span>
                  )
                );
              })}
            {[...placed.values()].map((p) => {
              const s = byId.get(p.id)!;
              const end = !flow.links.some((l) => l.from === s.id);
              return (
                <React.Fragment key={s.id}>
                  <Card scene={s} x={PAD + p.x - W / 2} y={PAD + p.y} warnings={warn.get(s.id)} active={hover === s.id} onHover={setHover} onOpen={onOpen} />
                  {end && (
                    <span className="absolute -translate-x-1/2 text-[11px] font-medium uppercase tracking-wider text-muted-foreground" style={{ left: PAD + p.x, top: PAD + p.y + H + 10 }}>
                      End
                    </span>
                  )}
                </React.Fragment>
              );
            })}
            {floating.length > 0 && (
              <div className="absolute" style={{ left: PAD + width + GX, top: PAD }}>
                <p className="mb-2 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Any time</p>
                <div className="flex flex-col gap-4">
                  {floating.map((s) => (
                    <Card key={s.id} scene={s} warnings={warn.get(s.id)} active={hover === s.id} onHover={setHover} onOpen={onOpen} dashed />
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function Card({
  scene: s,
  x,
  y,
  warnings,
  active,
  dashed,
  onHover,
  onOpen,
}: {
  scene: FlowScene;
  x?: number;
  y?: number;
  warnings?: string[];
  active: boolean;
  dashed?: boolean;
  onHover: (id: string | null) => void;
  onOpen: (file: string, line: number) => void;
}) {
  const meta = [s.type, s.time, s.map].filter(Boolean).join(" · ");
  return (
    <button
      type="button"
      onClick={() => onOpen(s.file, s.line)}
      onMouseEnter={() => onHover(s.id)}
      onMouseLeave={() => onHover(null)}
      onFocus={() => onHover(s.id)}
      onBlur={() => onHover(null)}
      className={cn(
        "flex flex-col items-start rounded-lg border bg-background px-3 py-2.5 text-left shadow-[0_1px_2px_rgb(0_0_0/0.06)] transition-[border-color,box-shadow] outline-none",
        x !== undefined && "absolute",
        dashed && "border-dashed",
        active ? "border-primary shadow-[0_2px_10px_-2px_rgb(0_0_0/0.18)]" : "border-border hover:border-foreground/30",
      )}
      style={{ left: x, top: y, width: W, height: H }}
    >
      <span className="flex w-full items-center gap-1 text-[11.5px] text-muted-foreground">
        Scene {s.number}
        {warnings && (
          <Tip label={warnings.join(" ")}>
            <AlertTriangle className="ml-auto size-3.5 text-amber-600 dark:text-amber-400" />
          </Tip>
        )}
      </span>
      <span className="mt-0.5 line-clamp-1 text-[14.5px] font-semibold leading-snug text-foreground">{s.name}</span>
      {meta && <span className="mt-auto line-clamp-1 text-[12px] text-muted-foreground">{meta}</span>}
    </button>
  );
}

type PlacedMap = ReturnType<typeof layoutFlow>["placed"];

/** Where a link leaves its card and enters the next: spread along the edge when there are several. */
function ends(l: FlowLink, flow: Flow, placed: PlacedMap) {
  const a = placed.get(l.from);
  const b = placed.get(l.to);
  if (!a || !b) return null;
  const outs = flow.links.filter((k) => k.from === l.from).sort((p, q) => (placed.get(p.to)?.x ?? 0) - (placed.get(q.to)?.x ?? 0));
  const ins = flow.links.filter((k) => k.to === l.to).sort((p, q) => (placed.get(p.from)?.x ?? 0) - (placed.get(q.from)?.x ?? 0));
  const spread = (i: number, n: number) => (n > 1 ? (i - (n - 1) / 2) * Math.min(40, (W - 40) / (n - 1)) : 0);
  const x1 = PAD + a.x + spread(outs.indexOf(l), outs.length);
  const x2 = PAD + b.x + spread(ins.indexOf(l), ins.length);
  const up = b.y <= a.y;
  return { x1, y1: PAD + a.y + H, x2, y2: up ? PAD + b.y + H : PAD + b.y, up };
}

function edgeMid(l: FlowLink, flow: Flow, placed: PlacedMap) {
  const e = ends(l, flow, placed);
  if (!e) return null;
  return { x: (e.x1 + e.x2) / 2, y: e.up ? e.y1 + 28 : (e.y1 + e.y2) / 2 };
}

function Edge({ link, flow, placed, on }: { link: FlowLink; flow: Flow; placed: PlacedMap; on: boolean }) {
  const e = ends(link, flow, placed);
  if (!e) return null;
  const { x1, y1, x2, y2, up } = e;
  // Forward: a smooth S down to the next card. Back up the book (a loop): out the bottom, round the side, in from below.
  const d = up
    ? `M${x1} ${y1} C${x1} ${y1 + 60}, ${Math.max(x1, x2) + W * 0.8} ${y1 + 40}, ${Math.max(x1, x2) + W * 0.8} ${(y1 + y2) / 2} S${x2} ${y2 + 60}, ${x2} ${y2 + 2}`
    : `M${x1} ${y1} C${x1} ${y1 + (y2 - y1) * 0.5}, ${x2} ${y2 - (y2 - y1) * 0.5}, ${x2} ${y2 - 2}`;
  return (
    <path
      d={d}
      fill="none"
      stroke={on ? "var(--primary)" : "var(--muted-foreground)"}
      strokeOpacity={on ? 1 : link.implicit ? 0.45 : 0.7}
      strokeWidth={on ? 2 : 1.5}
      strokeDasharray={link.implicit ? "5 4" : undefined}
      markerEnd={`url(#${on ? "sm-arrow-on" : "sm-arrow"})`}
    />
  );
}
