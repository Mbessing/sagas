"use client";

import * as React from "react";

export type PreviewHandle = {
  scrollToFile: (file: string, headingId?: string) => void;
  /** Outline the block that holds this line of the text; scroll if it is off screen. */
  highlight: (file: string, line: number, scroll: boolean) => void;
};

/**
 * Live A4 pages. Two iframes take turns: the next version lays out hidden, then swaps in at the same
 * scroll position, so typing never makes the preview flash or jump.
 */
export const PagePreview = React.forwardRef<
  PreviewHandle,
  { html: string; zoom: number; spread: boolean; onPages: (n: number) => void; onSourceClick?: (file: string, line: number) => void }
>(function PagePreview({ html, zoom, spread, onPages, onSourceClick }, ref) {
  const frames = [React.useRef<HTMLIFrameElement>(null), React.useRef<HTMLIFrameElement>(null)];
  const [front, setFront] = React.useState(0);
  const frontRef = React.useRef(0);
  const pending = React.useRef<number | null>(null);
  const [busy, setBusy] = React.useState(false);
  const lastHl = React.useRef<{ file: string; line: number } | null>(null);
  const clickRef = React.useRef(onSourceClick);
  clickRef.current = onSourceClick;
  const zoomRef = React.useRef({ zoom, spread });
  zoomRef.current = { zoom, spread };

  const applyView = React.useCallback((f: HTMLIFrameElement | null) => {
    const doc = f?.contentDocument;
    if (!doc?.documentElement) return;
    doc.documentElement.style.setProperty("--preview-zoom", String(zoomRef.current.zoom));
    doc.documentElement.dataset.spread = zoomRef.current.spread ? "1" : "0";
  }, []);

  React.useEffect(() => {
    applyView(frames[frontRef.current].current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zoom, spread, applyView]);

  // Render the new version into the back frame.
  React.useEffect(() => {
    const back = 1 - frontRef.current;
    const f = frames[back].current;
    if (!f) return;
    pending.current = back;
    setBusy(true);
    f.srcdoc = html;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [html]);

  React.useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (e.data?.type === "manual:click") {
        if (frames[frontRef.current].current?.contentWindow === e.source) clickRef.current?.(String(e.data.file), Number(e.data.line));
        return;
      }
      if (e.data?.type !== "manual:paged") return;
      const idx = frames.findIndex((r) => r.current?.contentWindow === e.source);
      if (idx < 0 || idx !== pending.current) return;
      const prev = frames[frontRef.current].current;
      const next = frames[idx].current;
      const prevWin = prev?.contentWindow;
      const ratioTop = prevWin ? prevWin.scrollY : 0;
      applyView(next);
      next?.contentWindow?.scrollTo(0, ratioTop);
      frontRef.current = idx;
      pending.current = null;
      setFront(idx);
      setBusy(false);
      if (lastHl.current) next?.contentWindow?.postMessage({ type: "manual:highlight", ...lastHl.current, scroll: false }, "*");
      onPages(Number(e.data.pages) || 0);
    };
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [applyView, onPages]);

  React.useImperativeHandle(ref, () => ({
    highlight(file, line, scroll) {
      lastHl.current = { file, line };
      frames[frontRef.current].current?.contentWindow?.postMessage({ type: "manual:highlight", file, line, scroll }, "*");
    },
    scrollToFile(file, headingId) {
      const doc = frames[frontRef.current].current?.contentDocument;
      if (!doc) return;
      const el =
        (headingId && doc.getElementById(headingId)) ||
        doc.querySelector(`.pagedjs_page [data-file="${CSS.escape(file)}"]`);
      const page = el?.closest(".pagedjs_page") ?? el;
      const win = doc.defaultView!;
      if (!page) {
        if (file === "manual.yml") win.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      const top = (page as HTMLElement).getBoundingClientRect().top + win.scrollY;
      const target = headingId && el ? (el as HTMLElement).getBoundingClientRect().top + win.scrollY - 80 : top - 16;
      win.scrollTo({ top: target, behavior: "smooth" });
    },
  }));

  return (
    <div className="relative h-full w-full bg-muted">
      {frames.map((r, i) => (
        <iframe
          key={i}
          ref={r}
          title={i === front ? "Manual preview" : "Manual preview (updating)"}
          className="absolute inset-0 h-full w-full border-0"
          style={{ visibility: i === front ? "visible" : "hidden" }}
          sandbox="allow-scripts allow-same-origin allow-modals"
        />
      ))}
      <div
        className={`label pointer-events-none absolute right-3 top-3 bg-foreground px-2 py-1 text-[0.62rem] text-background transition-opacity ${busy ? "opacity-100" : "opacity-0"}`}
      >
        Updating pages
      </div>
    </div>
  );
});
