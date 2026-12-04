"use client";

import * as React from "react";
import { BookOpen, ChevronDown, ChevronUp, Minus, MoveHorizontal, Plus, RectangleVertical } from "lucide-react";
import type { PreviewHandle } from "./page-preview";
import { IconButton, MenuItem, MenuLabel, Popover, Segmented, Tip } from "./ui";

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
  preview,
  children,
}: {
  zoom: number;
  onZoom: (z: number) => void;
  spread: boolean;
  onSpread: (s: boolean) => void;
  onFit: () => void;
  /** The pages, to show the page number and jump around in them. */
  preview?: React.RefObject<PreviewHandle | null>;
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
      {preview && (
        <>
          <span className="mx-0.5 h-5 w-px bg-border" />
          <PageNav preview={preview} />
        </>
      )}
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

/**
 * Moving around the pages, like a PDF viewer: previous and next page, and the page number, which opens
 * the manual's own outline (cover, contents, each chapter) to jump to.
 */
export function PageNav({ preview }: { preview: React.RefObject<PreviewHandle | null> }) {
  const [at, setAt] = React.useState({ page: 0, pages: 0 });
  React.useEffect(() => {
    const t = setInterval(() => {
      const w = preview.current?.where?.();
      if (w) setAt((a) => (a.page === w.page && a.pages === w.pages ? a : w));
    }, 300);
    return () => clearInterval(t);
  }, [preview]);
  const [outline, setOutline] = React.useState<{ label: string; page: number }[]>([]);
  const go = (n: number) => preview.current?.goToPage?.(Math.min(Math.max(n, 1), at.pages));
  const here = outline.filter((o) => o.page <= at.page).at(-1);
  return (
    <>
      <IconButton label="Previous page" side="top" disabled={at.page <= 1} onClick={() => go(at.page - 1)}>
        <ChevronUp />
      </IconButton>
      <Popover
        side="top"
        align="start"
        width={300}
        trigger={({ open: o, toggle }) => (
          <button
            type="button"
            aria-expanded={o}
            onClick={() => (setOutline(preview.current?.outline?.() ?? []), toggle())}
            className="inline-flex h-8 shrink-0 items-center whitespace-nowrap rounded-lg px-2 text-[13px] tabular-nums hover:bg-muted aria-expanded:bg-muted"
            title="Go to a chapter"
          >
            {at.pages ? `${at.page} / ${at.pages}` : "–"}
          </button>
        )}
      >
        {(close) => (
          <div className="max-h-[60vh] overflow-y-auto">
            <MenuLabel>Go to</MenuLabel>
            {outline.map((o) => (
              <MenuItem key={o.page} label={o.label} suffix={String(o.page)} check={o === here} onClick={() => (go(o.page), close())} />
            ))}
          </div>
        )}
      </Popover>
      <IconButton label="Next page" side="top" disabled={!at.pages || at.page >= at.pages} onClick={() => go(at.page + 1)}>
        <ChevronDown />
      </IconButton>
    </>
  );
}
