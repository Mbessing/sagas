"use client";

import * as React from "react";
import { renderManual } from "@/lib/manual/render";
import { themeCss } from "@/lib/manual/theme-css";
import { resolveTheme, type Theme } from "@/lib/manual/themes";
import { iconPath, loadIcons } from "@/lib/manual/game-icons";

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

export function PrintView({ block, theme, wide, icon }: { block: string; theme?: Theme; /** Two columns, a whole page wide. */ wide?: boolean; /** The block's game icon, loaded before drawing. */ icon?: string }) {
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
  const doc = React.useMemo(() => {
    if (!origin) return "";
    const t = resolveTheme(theme, { title: "Library" });
    const body = blockHtml(block, theme).replace(/(src|href)="\/(?!\/)/g, `$1="${origin}/`);
    // A slice of a page: the paper, its margins and the text column(s), without page breaks.
    return `<!doctype html><html data-variant="playtest"><head><meta charset="utf-8">
<link rel="stylesheet" href="${origin}/manual-assets/manual.css">
<style>${themeCss(t, origin)}
html, body { margin: 0; background: transparent; }
.lv-page { box-sizing: border-box; width: ${wide ? 210 : 112}mm; padding: 10mm 14mm 11mm; background: var(--paper); }
.lv-page .ch-body { columns: ${wide ? 2 : 1}; column-fill: balance; }
.lv-page .ch-body > :first-child { margin-top: 0 !important; }
.lv-page .ch-body > :last-child { margin-bottom: 0 !important; }
</style></head><body><div class="lv-page chapter"><div class="ch-body">${body}</div></div>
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
  // Fit the page to the pane: never larger than print size × 1.5, smaller when the pane is narrow.
  const scale = pageW && width ? Math.min(wide ? 1.5 : 1.3, width / pageW) : 1;
  return (
    <div ref={holder} className="w-full">
      <div className="mx-auto overflow-hidden rounded-sm shadow-[0_1px_3px_rgb(0_0_0/0.12),0_8px_24px_-12px_rgb(0_0_0/0.25)]" style={{ width: pageW * scale || "100%", height: height * scale || 200 }}>
        {doc && (
          <iframe
            ref={frame}
            title="As printed"
            srcDoc={doc}
            className="block origin-top-left border-0"
            style={{ width: pageW || "100%", height: height || 200, transform: `scale(${scale})` }}
          />
        )}
      </div>
    </div>
  );
}
