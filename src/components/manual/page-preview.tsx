"use client";

import type { TermBind } from "./term-popover";
import * as React from "react";
import { LoaderCircle } from "lucide-react";

export type PreviewHandle = {
  scrollToFile: (file: string, headingId?: string) => void;
  /** Outline the block that holds this line of the text; scroll if it is off screen. */
  highlight: (file: string, line: number, scroll: boolean) => void;
  /** Themes page: mark every element matching this selector (null clears). */
  spot: (selector: string | null) => void;
  /** Scroll so the page holding the first match of this selector is at the top. */
  jump: (selector: string) => void;
  /** How many elements match the selector; with an index, also scrolls that one to the middle of the view. */
  find?: (selector: string, index?: number) => number;
  /** The cover, contents, each chapter and the back page, with the page each starts on (from 1). */
  outline?: () => { label: string; page: number }[];
  /** The page at the middle of the view (from 1), and how many there are. */
  where?: () => { page: number; pages: number };
  goToPage?: (page: number) => void;
  /** Stop laying out a newer version (typing resumed); the pages in view stay. */
  cancel?: () => void;
};

/**
 * Live A4 pages. Two iframes take turns: the next version lays out behind the one you see, then swaps
 * in at the same scroll position, so typing never makes the preview flash or jump.
 *
 * The back frame stays "visible" (just stacked underneath). Browsers pause animation frames in hidden
 * frames, and Paged.js lays out on animation frames, so a hidden back frame could stall until
 * something (like a scroll) woke it up.
 */
export const PagePreview = React.forwardRef<
  PreviewHandle,
  {
    html: string;
    zoom: number;
    spread: boolean;
    onPages: (n: number) => void;
    onSourceClick?: (file: string, line: number) => void;
    /** Themes page: a click on the pages names the theme setting that styles what was clicked. */
    onPick?: (field: string) => void;
    /** Themes page: the pointer is over a part of the pages styled by this field (null: over none). */
    onHover?: (field: string | null) => void;
    /** A pinch (or ctrl/cmd + scroll) on the pages zooms them, like the + and − buttons, not the whole browser page. */
    onZoom?: (zoom: number) => void;
    /** Links rules terms in the pages (see term-popover); screen only, never in print. */
    bindTerms?: TermBind;
  }
>(function PagePreview({ html, zoom, spread, onPages, onSourceClick, onPick, onHover, onZoom, bindTerms }, ref) {
  const frames = [React.useRef<HTMLIFrameElement>(null), React.useRef<HTMLIFrameElement>(null)];
  const [front, setFront] = React.useState(0);
  const frontRef = React.useRef(0);
  const pending = React.useRef<number | null>(null);
  const gen = React.useRef(0);
  const [busy, setBusy] = React.useState(false);
  const [shown, setShown] = React.useState(0);
  const lastHl = React.useRef<{ file: string; line: number; scroll: boolean } | null>(null);
  const clickRef = React.useRef(onSourceClick);
  clickRef.current = onSourceClick;
  const pickRef = React.useRef(onPick);
  pickRef.current = onPick;
  const hoverRef = React.useRef(onHover);
  hoverRef.current = onHover;
  const lastSpot = React.useRef<string | null>(null);
  const zoomRef = React.useRef({ zoom, spread });
  zoomRef.current = { zoom, spread };
  const onZoomRef = React.useRef(onZoom);
  onZoomRef.current = onZoom;

  /**
   * Zoom with a transform, never with CSS zoom: Safari re-wraps text under CSS zoom, so the columns came out
   * different at every zoom level. A transform only scales the pages that were laid out at 100%.
   * The pages sit in a holder sized to their scaled size, so the scroll area matches what you see.
   */
  const applyView = React.useCallback((f: HTMLIFrameElement | null, z = zoomRef.current.zoom) => {
    const doc = f?.contentDocument;
    if (!doc?.documentElement) return;
    doc.documentElement.dataset.spread = zoomRef.current.spread ? "1" : "0";
    const pages = doc.querySelector<HTMLElement>(".pagedjs_pages");
    const first = doc.querySelector<HTMLElement>(".pagedjs_page");
    if (!pages || !first) return;
    let holder = pages.parentElement as HTMLElement;
    if (!holder.classList.contains("zoom-holder")) {
      holder = doc.createElement("div");
      holder.className = "zoom-holder";
      pages.before(holder);
      holder.appendChild(pages);
      // The iframe resizes when the divider is dragged: size the holder again.
      doc.defaultView?.addEventListener("resize", () => applyView(f));
      if (f) pinchZoom(f);
    }
    const pw = first.offsetWidth;
    pages.style.width = (zoomRef.current.spread ? pw * 2 : pw) + "px";
    pages.style.transform = `scale(${z})`;
    const w = pages.offsetWidth, h = pages.offsetHeight;
    holder.style.width = w * z + "px";
    holder.style.height = h * z + "px";
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /**
   * Pinch to zoom the pages, around the pointer. Chrome and Firefox send a trackpad pinch (and ctrl/cmd + scroll)
   * as a wheel event with ctrlKey; Safari sends gesture events. Both are stopped from zooming the browser page.
   * A plain two-finger scroll still scrolls.
   */
  const pinchZoom = React.useCallback((f: HTMLIFrameElement) => {
    const doc = f.contentDocument, w = f.contentWindow;
    if (!doc || !w || !onZoomRef.current) return;
    const to = (nz: number, x: number, y: number) => {
      const z = zoomRef.current.zoom;
      nz = Math.min(1.5, Math.max(0.2, nz));
      if (Math.abs(nz - z) < 0.001) return;
      // The point under the pointer stays under the pointer.
      const px = (w.scrollX + x) / z, py = (w.scrollY + y) / z;
      zoomRef.current = { ...zoomRef.current, zoom: nz };
      applyView(f, nz);
      w.scrollTo(px * nz - x, py * nz - y);
      onZoomRef.current?.(+nz.toFixed(3));
    };
    let gesture: { z: number } | null = null;
    doc.addEventListener("wheel", (e) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      if (gesture) return;
      // A trackpad pinch sends many small steps; a mouse wheel notch one big one, capped to about a quarter.
      const d = Math.max(-25, Math.min(25, e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY));
      to(zoomRef.current.zoom * Math.exp(-d * 0.01), e.clientX, e.clientY);
    }, { passive: false });
    type Gesture = Event & { scale: number; clientX: number; clientY: number };
    doc.addEventListener("gesturestart", (e) => { e.preventDefault(); gesture = { z: zoomRef.current.zoom }; });
    doc.addEventListener("gesturechange", (e) => {
      e.preventDefault();
      const g = e as Gesture;
      if (gesture) to(gesture.z * g.scale, g.clientX ?? w.innerWidth / 2, g.clientY ?? w.innerHeight / 2);
    });
    doc.addEventListener("gestureend", (e) => { e.preventDefault(); gesture = null; });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  React.useEffect(() => {
    const f = frames[frontRef.current].current;
    const w = f?.contentWindow;
    const root = f?.contentDocument?.documentElement;
    const ratio = w && root && root.scrollHeight > 0 ? (w.scrollY + w.innerHeight / 2) / root.scrollHeight : null;
    applyView(f);
    if (w && root && ratio !== null) w.scrollTo(w.scrollX, ratio * root.scrollHeight - w.innerHeight / 2);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zoom, spread, applyView]);

  // Render the new version into the back frame.
  React.useEffect(() => {
    const back = 1 - frontRef.current;
    const f = frames[back].current;
    if (!f) return;
    pending.current = back;
    setBusy(true);
    // Tag each version so a late message from an older version can never swap in stale pages.
    const n = ++gen.current;
    f.srcdoc = html.replace("<head>", `<head><script>window.__manualGen=${n}</script>`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [html]);

  const onPagesRef = React.useRef(onPages);
  onPagesRef.current = onPages;
  /** Show the back frame once its pages are laid out (only the newest version, never an older one). */
  const swap = React.useCallback(
    (idx: number, pages: number) => {
      if (idx !== pending.current) return;
      const prev = frames[frontRef.current].current;
      const next = frames[idx].current;
      const ratioTop = prev?.contentWindow ? prev.contentWindow.scrollY : 0;
      applyView(next);
      next?.contentWindow?.scrollTo(0, ratioTop);
      frontRef.current = idx;
      pending.current = null;
      setFront(idx);
      setBusy(false);
      // Safari leaves a frame that was hidden unpainted (grey) until it scrolls, so nudge it once it is shown.
      // Safari also may not let it scroll until the zoom changes, so give it a hair's breadth of zoom and back.
      requestAnimationFrame(() => requestAnimationFrame(() => {
        const w = next?.contentWindow;
        const root = next?.contentDocument?.documentElement;
        if (!w || !root) return;
        applyView(next, zoomRef.current.zoom * 1.0001);
        requestAnimationFrame(() => {
          applyView(next);
          w.scrollTo(0, ratioTop + 1);
          w.scrollTo(0, ratioTop);
        });
      }));
      if (lastHl.current) next?.contentWindow?.postMessage({ type: "manual:highlight", ...lastHl.current }, "*");
      onPagesRef.current(pages || 0);
      setShown((n) => n + 1);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [applyView],
  );

  React.useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (e.data?.type === "manual:click") {
        if (frames[frontRef.current].current?.contentWindow === e.source) clickRef.current?.(String(e.data.file), Number(e.data.line));
        return;
      }
      if (e.data?.type === "manual:hover") {
        if (frames[frontRef.current].current?.contentWindow === e.source) hoverRef.current?.(e.data.field ? String(e.data.field) : null);
        return;
      }
      if (e.data?.type === "manual:pick") {
        if (frames[frontRef.current].current?.contentWindow === e.source) pickRef.current?.(String(e.data.field));
        return;
      }
      if (e.data?.type !== "manual:paged") return;
      const idx = frames.findIndex((r) => r.current?.contentWindow === e.source);
      if (idx < 0) return;
      if (e.data.gen !== undefined && Number(e.data.gen) !== gen.current) return;
      swap(idx, Number(e.data.pages));
    };
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [swap]);

  // Safety net: if the "done" message goes missing (some browsers drop it), look at the frame itself.
  React.useEffect(() => {
    if (!busy) return;
    const t = setInterval(() => {
      const idx = pending.current;
      if (idx === null) return;
      const w = frames[idx].current?.contentWindow as (Window & { __manualReady?: boolean; __manualGen?: number; __manualPages?: number }) | null | undefined;
      if (w?.__manualReady && w.__manualGen === gen.current) swap(idx, Number(w.__manualPages));
    }, 400);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [busy, swap]);

  // Rules terms, linked in the pages on show (each block of each page links a term once).
  React.useEffect(() => {
    const f = frames[front].current;
    const doc = f?.contentDocument;
    if (!bindTerms || !f || !doc?.body || !shown) return;
    const blocks = Array.from(doc.querySelectorAll(".ch-body > *"));
    return bindTerms(doc.body, (r) => {
      const fr = f.getBoundingClientRect();
      return { left: fr.left + r.left, top: fr.top + r.top, bottom: fr.top + r.bottom, width: r.width };
    }, blocks);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bindTerms, front, shown]);

  React.useImperativeHandle(ref, () => ({
    cancel() {
      if (pending.current === null) return;
      const f = frames[pending.current].current;
      pending.current = null;
      gen.current++;
      if (f) f.srcdoc = "<!doctype html><title></title>";
      setBusy(false);
    },
    highlight(file, line, scroll) {
      lastHl.current = { file, line, scroll };
      frames[frontRef.current].current?.contentWindow?.postMessage({ type: "manual:highlight", file, line, scroll }, "*");
    },
    spot(selector) {
      lastSpot.current = selector;
      frames[frontRef.current].current?.contentWindow?.postMessage({ type: "manual:spot", selector }, "*");
    },
    find(selector, index) {
      const doc = frames[frontRef.current].current?.contentDocument;
      if (!doc) return 0;
      let all: Element[] = [];
      try {
        // A block split over two pages counts once.
        all = [...doc.querySelectorAll(selector)].filter((el) => !el.hasAttribute("data-split-from"));
      } catch {
        return 0;
      }
      const el = index === undefined ? null : all[Math.max(0, Math.min(index, all.length - 1))];
      if (el) {
        el.classList.remove("pick-spot");
        void (el as HTMLElement).offsetWidth;
        el.classList.add("pick-spot");
        window.setTimeout(() => el.classList.remove("pick-spot"), 1700);
        const win = doc.defaultView!;
        const r = el.getBoundingClientRect();
        win.scrollTo({ top: r.top + win.scrollY - win.innerHeight / 2 + Math.min(r.height, win.innerHeight * 0.6) / 2, behavior: "smooth" });
      }
      return all.length;
    },
    jump(selector) {
      const doc = frames[frontRef.current].current?.contentDocument;
      const el = doc?.querySelector(selector);
      const page = el?.closest(".pagedjs_page") ?? el;
      if (!doc || !page) return;
      const win = doc.defaultView!;
      win.scrollTo({ top: (page as HTMLElement).getBoundingClientRect().top + win.scrollY - 16, behavior: "smooth" });
    },
    outline() {
      const doc = frames[frontRef.current].current?.contentDocument;
      if (!doc) return [];
      const pages = [...doc.querySelectorAll(".pagedjs_page")];
      const at = (el: Element | null) => (el ? pages.indexOf(el.closest(".pagedjs_page")!) + 1 : 0);
      const out: { label: string; page: number }[] = [];
      if (pages.length) out.push({ label: "Cover", page: 1 });
      const toc = at(doc.querySelector(".toc-title"));
      if (toc) out.push({ label: "Contents", page: toc });
      doc.querySelectorAll(".ch-head > h1.ch-title").forEach((h) => {
        const p = at(h);
        const label = (h.textContent ?? "").replace(/\s+/g, " ").trim();
        if (p && label && !out.some((o) => o.page === p)) out.push({ label, page: p });
      });
      if (pages.length > 1 && !out.some((o) => o.page === pages.length)) out.push({ label: "Back page", page: pages.length });
      return out.sort((a, b) => a.page - b.page);
    },
    where() {
      const doc = frames[frontRef.current].current?.contentDocument;
      const pages = doc ? [...doc.querySelectorAll<HTMLElement>(".pagedjs_page")] : [];
      const win = doc?.defaultView;
      if (!win || !pages.length) return { page: 0, pages: 0 };
      const mid = win.innerHeight / 2;
      const i = pages.findIndex((p) => p.getBoundingClientRect().bottom > mid);
      return { page: (i < 0 ? pages.length - 1 : i) + 1, pages: pages.length };
    },
    goToPage(n) {
      const doc = frames[frontRef.current].current?.contentDocument;
      const page = doc?.querySelectorAll<HTMLElement>(".pagedjs_page")[n - 1];
      const win = doc?.defaultView;
      if (page && win) win.scrollTo({ top: page.getBoundingClientRect().top + win.scrollY - 16, behavior: "smooth" });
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
          className="absolute inset-0 h-full w-full border-0 bg-muted"
          // The back frame is hidden, not just stacked under: Safari sometimes kept painting the old frame until the next zoom.
          style={{ zIndex: i === front ? 1 : 0, pointerEvents: i === front ? "auto" : "none", visibility: i === front ? "visible" : "hidden" }}
          aria-hidden={i !== front}
          tabIndex={i === front ? 0 : -1}
          sandbox="allow-scripts allow-same-origin allow-modals"
        />
      ))}
      <div
        role="status"
        className={`pointer-events-none absolute right-3 top-3 z-10 flex items-center gap-1.5 rounded-full border border-border bg-background/90 px-2.5 py-1 text-[12px] text-muted-foreground shadow-sm transition-opacity ${busy ? "opacity-100 delay-[1500ms]" : "opacity-0"}`}
      >
        <LoaderCircle className="size-3.5 animate-spin" /> Updating
      </div>
    </div>
  );
});
