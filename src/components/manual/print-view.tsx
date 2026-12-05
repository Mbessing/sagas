"use client";

import * as React from "react";
import { renderManual } from "@/lib/manual/render";
import { themeCss } from "@/lib/manual/theme-css";
import { resolveTheme, type Theme } from "@/lib/manual/themes";
import { iconPath, loadIcons } from "@/lib/manual/game-icons";
import { Copy, Download } from "lucide-react";
import { IconButton } from "./ui";
import { TERM_CSS } from "@/lib/manual/terms";
import type { TermBind } from "./term-popover";

/**
 * An entry as it prints in a manual: the manual's own block, drawn with a theme's fonts, colours and paper.
 * Short entries sit in one column, as they would in a two-column page; long ones (stat blocks, classes)
 * flow over both columns of a page.
 */

const THEME_KEY = "sagas-library-theme";
let themesP: Promise<Theme[]> | null = null;
const loadThemes = () =>
  (themesP ??= fetch("/api/manual-themes")
    .then((r) => (r.ok ? r.json() : { themes: [] }))
    .then((j: { themes?: Theme[] }) => j.themes ?? [])
    .catch(() => []));

/** The themes to draw with, and the one picked (remembered in this browser; "" = the house default). */
const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => (listeners.add(fn), () => listeners.delete(fn));
const noop = () => () => {};
export function useLibraryTheme() {
  const [themes, setThemes] = React.useState<Theme[]>([]);
  const id = React.useSyncExternalStore(subscribe, () => localStorage.getItem(THEME_KEY) ?? "", () => "");
  React.useEffect(() => {
    let live = true;
    loadThemes().then((t) => live && setThemes(t));
    return () => {
      live = false;
    };
  }, []);
  const pick = (v: string) => {
    localStorage.setItem(THEME_KEY, v);
    listeners.forEach((fn) => fn());
  };
  const theme = themes.find((t) => t.id === id) ?? themes.find((t) => t.id === "default");
  return { themes, id: theme?.id ?? "", theme, pick };
}

/** The chapter body of a one-block manual: the block's HTML as the manual would print it. */
function blockHtml(block: string, theme?: Theme) {
  // No drop cap: a library entry is not a chapter opener.
  const t = resolveTheme(theme, { title: "Library" });
  theme = { ...t, page: { ...t.page, dropcap: false } };
  const r = renderManual({ slug: "library", settings: "title: Library\n", chapters: [{ name: "90-library.md", source: `# Library\n\n${block}` }], theme });
  const m = r.html.match(/<section class="chapter[^"]*" data-file="90-library\.md">[\s\S]*?<div class="ch-body">([\s\S]*?)<\/div><\/section>/);
  return m ? m[1] : "";
}

export function PrintView({
  block,
  theme,
  wide: wideProp,
  bindTerms,
  icon,
  name = "entry",
}: {
  block: string;
  theme?: Theme;
  /** Two columns, a whole page wide. */
  wide?: boolean;
  /** The block's game icon, loaded before drawing. */
  icon?: string;
  /** For the file name of a downloaded image. */
  name?: string;
  /** Links rules terms in the card (see term-popover). */
  bindTerms?: TermBind;
}) {
  const [iconTick, setIconTick] = React.useState(0);
  React.useEffect(() => {
    if (icon && !iconPath(icon)) loadIcons([icon]).then(() => setIconTick((n) => n + 1));
  }, [icon]);
  const holder = React.useRef<HTMLDivElement>(null);
  const frame = React.useRef<HTMLIFrameElement>(null);
  const [width, setWidth] = React.useState(0);
  const [height, setHeight] = React.useState(0);
  const origin = React.useSyncExternalStore(noop, () => window.location.origin, () => "");
  React.useEffect(() => {
    const el = holder.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  // On a phone a two-column page would be too small to read: wide entries show as one column there.
  const wide = !!wideProp && (width === 0 || width >= 560);
  const doc = React.useMemo(() => {
    if (!origin) return "";
    const t = resolveTheme(theme, { title: "Library" });
    const body = blockHtml(block, theme).replace(/(src|href)="\/(?!\/)/g, `$1="${origin}/`);
    // A slice of a page: the paper, its margins and the text column(s), without page breaks.
    return `<!doctype html><html data-variant="playtest"><head><meta charset="utf-8">
<link rel="stylesheet" href="${origin}/manual-assets/manual.css">
<style>${themeCss(t, origin)}
html, body { margin: 0; background: transparent; }
.lv-page { position: relative; box-sizing: border-box; width: ${wide ? 193 : 103}mm; padding: 10mm 10mm 11mm; background: var(--paper); overflow: hidden; }
.lv-page::before { z-index: 0; }
.lv-page > .ch-body { position: relative; z-index: 1; }
/* The manual's own text measure: one column is 83 mm (A4 minus margins, two columns, 7 mm gap), wide is both. */
.lv-page .ch-body { columns: ${wide ? 2 : 1}; column-fill: balance; }
.lv-page .ch-body > :first-child { margin-top: 0 !important; }
.lv-page .ch-body > :last-child { margin-bottom: 0 !important; }
${TERM_CSS}
</style></head><body><div class="lv-page pagedjs_sheet chapter" data-paper="1r"><div class="ch-body">${body}</div></div>
<script>
const send = () => parent.postMessage({ lvHeight: document.querySelector(".lv-page").offsetHeight, lvWidth: document.querySelector(".lv-page").offsetWidth }, "*");
new ResizeObserver(send).observe(document.querySelector(".lv-page"));
document.fonts && document.fonts.ready.then(send);
</script></body></html>`;
  }, [block, theme, wide, origin, iconTick]); // eslint-disable-line react-hooks/exhaustive-deps
  const [pageW, setPageW] = React.useState(0);
  React.useEffect(() => {
    const on = (e: MessageEvent) => {
      if (e.source !== frame.current?.contentWindow || typeof e.data?.lvHeight !== "number") return;
      setHeight(e.data.lvHeight);
      setPageW(e.data.lvWidth);
    };
    window.addEventListener("message", on);
    return () => window.removeEventListener("message", on);
  }, []);
  // Rules terms: linked once the card has loaded, and again once the terms arrive.
  const [loaded, setLoaded] = React.useState(0);
  const scaleRef = React.useRef(1);
  React.useEffect(() => {
    const f = frame.current;
    const root = f?.contentDocument?.querySelector(".lv-page .ch-body");
    if (!bindTerms || !f || !root || !loaded) return;
    return bindTerms(root, (r) => {
      const fr = f.getBoundingClientRect();
      const k = scaleRef.current;
      return { left: fr.left + r.left * k, top: fr.top + r.top * k, bottom: fr.top + r.bottom * k, width: r.width * k };
    }, undefined, name);
  }, [bindTerms, loaded, name]);
  // Fit the page to the pane: never larger than print size × 1.5, smaller when the pane is narrow.
  const scale = pageW && width ? Math.min(wide ? 1.5 : 1.6, width / pageW) : 1;
  React.useEffect(() => {
    scaleRef.current = scale;
  }, [scale]);
  const [note, setNote] = React.useState("");
  React.useEffect(() => {
    if (!note) return;
    const t = setTimeout(() => setNote(""), 1600);
    return () => clearTimeout(t);
  }, [note]);
  /** The card as a PNG at print quality (3× screen), with its fonts and paper. */
  const png = async () => {
    const el = frame.current?.contentDocument?.querySelector<HTMLElement>(".lv-page");
    if (!el) throw new Error("not ready");
    const { toBlob } = await import("html-to-image");
    // The image is for sharing: no term underlines in it.
    el.ownerDocument.body.classList.add("no-terms");
    const blob = await toBlob(el, { pixelRatio: 3, cacheBust: false }).finally(() => el.ownerDocument.body.classList.remove("no-terms"));
    if (!blob) throw new Error("no image");
    return blob;
  };
  const copy = () => {
    // Safari wants the clipboard write to start inside the click, with the image still on its way.
    navigator.clipboard
      .write([new ClipboardItem({ "image/png": png() })])
      .then(() => setNote("Copied"))
      .catch(() => setNote("Couldn't copy"));
  };
  const download = async () => {
    try {
      const url = URL.createObjectURL(await png());
      const a = document.createElement("a");
      a.href = url;
      a.download = `${name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "entry"}.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    } catch {
      setNote("Couldn't save");
    }
  };
  return (
    <div ref={holder} className="w-full">
      <div className="mx-auto mb-2 flex items-center justify-end gap-1" style={{ width: pageW * scale || "100%" }}>
        {note && <span className="mr-1 text-[12px] text-muted-foreground" aria-live="polite">{note}</span>}
        <IconButton label="Copy as image" onClick={copy} disabled={!height}>
          <Copy />
        </IconButton>
        <IconButton label="Download PNG" onClick={download} disabled={!height}>
          <Download />
        </IconButton>
      </div>
      <div className="mx-auto overflow-hidden rounded-sm shadow-[0_1px_3px_rgb(0_0_0/0.12),0_8px_24px_-12px_rgb(0_0_0/0.25)]" style={{ width: pageW * scale || "100%", height: height * scale || 200 }}>
        {doc && (
          <iframe
            ref={frame}
            title="As printed"
            srcDoc={doc}
            onLoad={() => setLoaded((n) => n + 1)}
            className="block origin-top-left border-0"
            style={{ width: pageW || "100%", height: height || 200, transform: `scale(${scale})` }}
          />
        )}
      </div>
    </div>
  );
}
