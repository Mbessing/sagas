"use client";

import * as React from "react";
import { BookOpen, Minus, MoveHorizontal, Plus, RectangleVertical } from "lucide-react";
import { IconButton, Segmented, Tip } from "./ui";

export const PAGE_PX = 793.7; // 210 mm at 96 dpi

/** Zoom that fits one page (or a spread) into a box this wide. */
export const fitZoom = (width: number, spread: boolean) => +Math.min(1.25, Math.max(0.25, (width - 56) / (PAGE_PX * (spread ? 2 : 1)))).toFixed(2);

/** The floating bar under the pages: single page or spread, zoom out, zoom (click to fit), zoom in, fit. */
export function PagesBar({
  zoom,
  onZoom,
  spread,
  onSpread,
  onFit,
  children,
}: {
  zoom: number;
  onZoom: (z: number) => void;
  spread: boolean;
  onSpread: (s: boolean) => void;
  onFit: () => void;
  /** Extra buttons, shown after the page toggle. */
  children?: React.ReactNode;
}) {
  return (
    <div className="absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2 items-center gap-0.5 rounded-lg border border-border bg-background p-1 shadow-[0_8px_24px_-10px_rgb(0_0_0/0.35)]">
      <Segmented
        size="xs"
        value={spread ? "spread" : "single"}
        onChange={(v) => onSpread(v === "spread")}
        options={[
          { id: "single", label: "", icon: <RectangleVertical />, tip: "Single page" },
          { id: "spread", label: "", icon: <BookOpen />, tip: "Two-page spread" },
        ]}
      />
      {children}
      <span className="mx-0.5 h-5 w-px bg-border" />
      <IconButton label="Zoom out" onClick={() => onZoom(Math.max(0.2, +(zoom - 0.1).toFixed(2)))}>
        <Minus />
      </IconButton>
      <Tip label="Fit">
        <button type="button" onClick={onFit} className="h-8 w-11 rounded-lg text-[12.5px] tabular-nums text-muted-foreground hover:bg-muted hover:text-foreground">
          {Math.round(zoom * 100)}%
        </button>
      </Tip>
      <IconButton label="Zoom in" onClick={() => onZoom(Math.min(1.5, +(zoom + 0.1).toFixed(2)))}>
        <Plus />
      </IconButton>
      <IconButton label="Fit to width" onClick={onFit}>
        <MoveHorizontal />
      </IconButton>
    </div>
  );
}
