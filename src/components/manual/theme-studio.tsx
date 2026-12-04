"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, BookOpenText, LocateFixed, Check, Eye, Palette, ChevronDown, ChevronLeft, ChevronRight, CircleHelp, CloudAlert, CloudCheck, CloudOff, CloudUpload, Copy, LoaderCircle, PanelLeftClose, Pencil, Plus, Redo2, RotateCcw, Trash2, Undo2 } from "lucide-react";
import { manualDocument, renderManual } from "@/lib/manual/render";
import { DEFAULT_THEME, slugifyTheme, themeYaml, type Theme } from "@/lib/manual/themes";
import { FONTS, fontFaces } from "@/lib/manual/fonts";
import { SPECIMEN } from "@/lib/manual/specimen";
import type { ManualSource } from "@/lib/manual/types";
import type { StoreKind } from "@/lib/manual/store";
import { BLOCK_SEL, CategoryFields, SECTIONS, SpotContext, componentById, componentOf, isDefaultSection, resetSection, sectionOf, type SectionId } from "./theme-fields";
import { PagePreview, type PreviewHandle } from "./page-preview";
import { PagesBar, fitZoom } from "./pages-bar";
import { Button, Dialog, IconButton, MenuItem, MenuLabel, Popover, TextInput, Tip } from "./ui";
import { cn } from "@/lib/utils";

type ManualRef = { slug: string; title: string; theme: string };
const PAGES_KEY = "sagas-theme-pages";
const PANEL_KEY = "sagas-theme-panel";
const PANEL_DEFAULT = 360;
const PANEL_MIN = 300;
const BOXES = ".read-aloud, .sidebar, .tip, .location, .map-card, .npc, .item, .handout, .statblock, .secrets, .rewards, .scene-info, .evening, table";

/**
 * What each part of the pages is styled by, in priority order: the first entry the pointer is inside
 * wins. Hovering the pages shows the label; clicking opens the setting ("<group>.<setting>").
 */
const PICK: { sel: string; field: string; label: string; edge?: number }[] = [
  { sel: ".gs-accent", field: "colors.accent", label: "Colour · Accent" },
  { sel: ".gs-head", field: "colors.accent", label: "Colour · Accent (headings)" },
  { sel: ".gs-paper, .gs-box", field: "colors.paper", label: "Colour · Paper" },
  { sel: ".gs-ink", field: "colors.ink", label: "Colour · Text" },
  { sel: ".gs-dark", field: "colors.dark", label: "Colour · Cover" },
  { sel: ".scene .ch-head > h1.ch-title", field: "parts.sceneTitle", label: "Scenes · Scene titles", edge: 0.3 },
  { sel: ".scene-info", field: "parts.sceneFacts", label: "Scenes · Scene facts" },
  { sel: ".ch-body hr", field: "parts.divider", label: "Text · Dividers" },
  { sel: ".ch-head > h1.ch-title, .toc-title", field: "parts.chapterTitle", label: "Text · Chapter titles", edge: 0.3 },
  { sel: ".ch-body h2", field: "parts.sectionTitle", label: "Text · Section titles", edge: 0.3 },
  { sel: ".statblock", field: "parts.statBars", label: "Cards · Stat blocks" },
  { sel: ".npc", field: "parts.card.npc", label: "Cards · NPCs" },
  { sel: ".location", field: "parts.card.location", label: "Cards · Locations" },
  { sel: ".item.spell", field: "parts.card.spell", label: "Cards · Spells" },
  { sel: ".item", field: "parts.card.item", label: "Cards · Items" },
  { sel: ".quickstats", field: "parts.quickRows", label: "Cards · Quick stats" },
  { sel: "table.evening", field: "parts.listRows", label: "Scenes · Scene list" },
  { sel: ".map-card", field: "parts.card.map", label: "Scenes · Battle maps" },
  { sel: "figure.fig", field: "parts.image", label: "Text · Images" },
  { sel: ".cue", field: "parts.box.cue.line", label: "Boxes · Soundtrack cue" },
  { sel: ".scale", field: "parts.box.scale.line", label: "Boxes · Scaling" },
  { sel: ".handout", field: "parts.box.handout.line", label: "Cards · Handouts" },
  { sel: "table", field: "parts.tableRows", label: "Text · Tables" },
  { sel: ".tp-badge", field: "brand.badge", label: "Brand · Cover badge" },
  { sel: ".tp-brand", field: "brand.name", label: "Brand · Name and logo" },
  { sel: ".colophon", field: "page.signOff", label: "Pages · Last page" },
  { sel: ".tp-facts", field: "page.coverFacts", label: "Pages · Cover facts" },
  { sel: ".toc a", field: "page.leaders", label: "Pages · Contents leaders" },
  { sel: ".tp-series", field: "parts.cover", label: "Pages · Cover line" },
  { sel: ".tp-title, .tp-subtitle, .tp-facts", field: "fonts.display", label: "Type · Headings" },
  { sel: ".tp-tagline", field: "fonts.body", label: "Type · Text" },
  { sel: ".glance-bar", field: "fonts.body", label: "Type · Text (in the muted text colour)" },
  { sel: ".scene-flow .sf-card", field: "boxes.diagram", label: "Scenes · Scene diagram" },
  { sel: ".scene-flow", field: "boxes.arrows", label: "Scenes · Scene diagram" },
  { sel: ".title-page", field: "colors.dark", label: "Colour · Cover" },
  { sel: ".dropcap", field: "fonts.initial", label: "Type · Drop cap" },
  { sel: ".opener-art, .closer-art", field: "page.artEdge", label: "Scenes · Scene art" },
  { sel: ".read-aloud", field: "boxes.readAloud", label: "Boxes · Read-aloud" },
  { sel: ".tip", field: "parts.box.tip.line", label: "Boxes · DM tip" },
  { sel: ".sidebar.rule-box", field: "parts.box.ruleBox.line", label: "Boxes · Rule box" },
  { sel: ".sidebar", field: "parts.box.sidebar.line", label: "Boxes · Sidebar" },
  { sel: ".secrets", field: "parts.box.secrets.line", label: "Boxes · Secrets and clues" },
  { sel: ".rewards", field: "parts.box.rewards.line", label: "Boxes · Rewards" },
  { sel: BOXES, field: "surfaces.panel.fill", label: "Surfaces" },
  { sel: "h1, h2, h3, h4, .toc-title", field: "fonts.display", label: "Type · Headings" },
  { sel: "p, li, td, th, .toc", field: "fonts.body", label: "Type · Text" },
  { sel: ".pagedjs_sheet", field: "colors.paper", label: "Colour · Paper" },
];

/** What a setting changes on the pages, marked while the pointer is on it. */
const SPOT: Record<string, string> = {
  "colors.accent": "h1, h2, h3, .tp-series, .box-label, .sb-rule",
  "colors.paper": ".pagedjs_sheet",
  "colors.ink": ".chapter p",
  "colors.dark": ".title-page",
  "colors.texture": ".pagedjs_sheet",
  "fonts.display": "h1, h2, h3, .tp-title, .toc-title",
  "fonts.body": ".chapter p, .tp-tagline",
  "sizes.text": ".chapter p",
  "sizes.headings": "h1.ch-title, h2, h3",
  "fonts.logo": ".tp-brand, .colophon",
  "fonts.initial": ".dropcap",
  "ornaments.worn": ".ch-title, .toc-title",
  "brand.name": ".tp-brand, .colophon, .pagedjs_left_page .pagedjs_margin-top-left",
  "brand.logo": ".tp-brand, .colophon",
  "brand.colophon": ".colophon",
  "brand.badge": ".tp-badge",
  "page.dropcap": ".dropcap",
  "page.artPlaceholders": ".opener-art",
  "page.artEdge": ".opener-art, .closer-art",
  "page.coverTitle": ".title-page",
  "page.coverShade": ".title-page",
  "page.coverFacts": ".tp-facts",
  "page.coverBrand": ".tp-top",
  "page.leaders": ".toc",
  "page.signOff": ".colophon",
  "boxes.readAloud": ".read-aloud",
  "lines.major.look": ".ch-title, .toc-title, .tp-series",
  "lines.minor.look": ".sidebar, .tip, .secrets, .rewards",
  "lines.hairline.look": ".ch-body h2, .statblock",
  "parts.chapterTitle": ".ch-title, .toc-title",
  "parts.sectionTitle": ".ch-body h2",
  "parts.smallHeading": ".ch-body h3",
  "parts.divider": ".ch-body hr",
  "parts.tableRows": "table",
  "parts.sceneTitle": ".scene .ch-title",
  "parts.sceneFacts": ".scene-info",
  "parts.statBars": ".statblock",
  "parts.cover": ".tp-series, .tp-facts",
  "parts.lastPage": ".colophon",
  "parts.card.npc": ".npc",
  "parts.card.location": ".location",
  "parts.card.item": ".item:not(.spell)",
  "parts.card.spell": ".item.spell",
  "parts.card.map": ".map-card",
  "parts.quickRows": ".quickstats",
  "parts.listRows": "table.evening",
  "parts.image": "figure.fig",
  "parts.box.cue.line": ".cue", "parts.box.cue.fill": ".cue",
  "parts.box.scale.line": ".scale", "parts.box.scale.fill": ".scale",
  "parts.box.handout.line": ".handout", "parts.box.handout.fill": ".handout",
  "parts.box.readAloud.fill": ".read-aloud",
  "parts.box.tip.line": ".tip", "parts.box.tip.fill": ".tip",
  "parts.box.sidebar.line": ".sidebar", "parts.box.sidebar.fill": ".sidebar",
  "parts.box.ruleBox.line": ".rule-box", "parts.box.ruleBox.fill": ".rule-box",
  "parts.box.secrets.line": ".secrets", "parts.box.secrets.fill": ".secrets",
  "parts.box.rewards.line": ".rewards", "parts.box.rewards.fill": ".rewards",
  "boxes.diagram": ".scene-flow",
  "boxes.arrows": ".scene-flow",
};

/** Places to jump to in the pages. */
/** Where the pages open: the first chapter shows more of the theme than the cover. */
const FIRST_CHAPTER = ".chapter:not(.scene):not(.glance)";

type History = { past: Theme[]; future: Theme[]; at: number };

/**
 * The Themes page, laid out like a store theme editor: pick a theme at the top, drill into one of six
 * groups on the left, and see the pages on the right. Hovering a setting marks what it changes;
 * clicking a part of the pages opens its setting. Changes save on their own, like the manual editor.
 */
export function ThemeStudio({ initial, store, manuals, open: openId, from }: { initial: Theme[]; store: StoreKind; manuals: ManualRef[]; open?: string; from?: string }) {
  /** Opened from a manual's Style menu: start on its theme, show its pages, and go back to it. */
  const fromManual = manuals.find((m) => m.slug === from);
  const [themes, setThemes] = React.useState<Theme[]>(initial);
  /** The saved file of each theme, to tell what still needs saving. */
  const [savedYaml, setSavedYaml] = React.useState<Record<string, string>>(() => Object.fromEntries(initial.map((t) => [t.id, themeYaml(t)])));
  const [selected, setSelected] = React.useState(initial.find((t) => t.id === openId)?.id ?? initial[0]?.id ?? "");
  const [category, setCategory] = React.useState<SectionId>("colour");
  /** The component open inside a Blocks section (null: the section's list). */
  const [sub, setSub] = React.useState<string | null>(null);
  const [slug, setSlug] = React.useState(fromManual?.slug ?? SPECIMEN.slug);
  const [flash, setFlash] = React.useState<{ field: string; n: number } | null>(null);
  const [saving, setSaving] = React.useState<"idle" | "saving" | "error">("idle");
  const [error, setError] = React.useState("");
  const [dialog, setDialog] = React.useState<null | "rename" | "delete">(null);
  const [nameDraft, setNameDraft] = React.useState("");
  const [hist, setHist] = React.useState<History>({ past: [], future: [], at: 0 });
  const preview = React.useRef<PreviewHandle>(null);
  // The settings panel: drag its edge to resize, or hide it to see the pages at full width. Both are remembered.
  const [panelW, setPanelW] = React.useState(PANEL_DEFAULT);
  const [panelOpen, setPanelOpen] = React.useState(true);
  const [dragging, setDragging] = React.useState(false);
  React.useEffect(() => {
    try {
      const v = JSON.parse(localStorage.getItem(PANEL_KEY) ?? "{}") as { w?: number; open?: boolean };
      if (typeof v.w === "number" && v.w >= PANEL_MIN) setPanelW(v.w); // eslint-disable-line react-hooks/set-state-in-effect
      if (typeof v.open === "boolean") setPanelOpen(v.open);
    } catch {}
  }, []);
  const rememberPanel = (v: { w?: number; open?: boolean }) => {
    try {
      localStorage.setItem(PANEL_KEY, JSON.stringify({ w: panelW, open: panelOpen, ...v }));
    } catch {}
  };
  const togglePanel = React.useCallback(() => {
    setPanelOpen((o) => {
      try {
        const v = JSON.parse(localStorage.getItem(PANEL_KEY) ?? "{}");
        localStorage.setItem(PANEL_KEY, JSON.stringify({ ...v, open: !o }));
      } catch {}
      return !o;
    });
  }, []);

  const theme = themes.find((t) => t.id === selected);
  const themeRef = React.useRef(theme);
  React.useEffect(() => {
    themeRef.current = theme;
  }, [theme]);
  const dirty = themes.filter((t) => savedYaml[t.id] !== themeYaml(t));
  const usedBy = (id: string) => manuals.filter((m) => m.theme === id);
  const canSave = store !== "read-only";

  const replace = (t: Theme) => setThemes((all) => all.map((x) => (x.id === t.id ? t : x)));
  /** A change to the open theme. Quick changes in a row (dragging a colour) undo as one step. */
  const edit = (patch: Partial<Theme>) => {
    if (!theme) return;
    const now = Date.now();
    setHist((h) => ({ past: now - h.at > 700 ? [...h.past.slice(-99), theme] : h.past, future: [], at: now }));
    replace({ ...theme, ...patch });
  };
  const undo = () => {
    const prev = hist.past.at(-1);
    if (!prev || !theme) return;
    setHist((h) => ({ past: h.past.slice(0, -1), future: [...h.future, theme], at: 0 }));
    replace(prev);
  };
  const redo = () => {
    const next = hist.future.at(-1);
    if (!next || !theme) return;
    setHist((h) => ({ past: [...h.past, theme], future: h.future.slice(0, -1), at: 0 }));
    replace(next);
  };
  const select = (id: string) => {
    setSelected(id);
    setHist({ past: [], future: [], at: 0 });
  };

  const freeId = (name: string) => {
    const taken = new Set(themes.map((t) => t.id));
    const base = slugifyTheme(name);
    let id = base;
    for (let i = 2; taken.has(id); i++) id = `${base}-${i}`;
    return id;
  };
  const add = (from?: Theme) => {
    const name = from ? `${from.name} copy` : "New theme";
    const t: Theme = { ...(from ?? DEFAULT_THEME), id: freeId(name), name };
    setThemes((all) => [...all, t]);
    select(t.id);
    setNameDraft(name);
    setDialog("rename");
  };

  const post = async (body: object) => {
    const res = await fetch("/api/manual-themes", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? "Could not save.");
  };
  /** Save every theme with changes. */
  const saveRef = React.useRef<() => Promise<void>>(async () => {});
  // Kept fresh after each render, so the timer below always saves the latest themes.
  React.useLayoutEffect(() => {
    saveRef.current = async () => {
      if (!canSave || saving === "saving" || !dirty.length) return;
      setSaving("saving");
      setError("");
      try {
        for (const t of dirty) {
          const yaml = themeYaml(t);
          await post({ id: t.id, source: yaml });
          setSavedYaml((s) => ({ ...s, [t.id]: yaml }));
        }
        setSaving("idle");
      } catch (e) {
        setError((e as Error).message);
        setSaving("error");
      }
    };
  });
  const save = () => saveRef.current();
  // Save on its own a moment after the last change (longer on GitHub, where every save is a commit).
  const dirtyKey = dirty.map((t) => themeYaml(t)).join("\n");
  React.useEffect(() => {
    if (!dirtyKey || !canSave || dialog === "rename") return;
    const t = setTimeout(() => saveRef.current(), store === "github" ? 8000 : 1200);
    return () => clearTimeout(t);
  }, [dirtyKey, canSave, store, dialog]);
  // Don't lose changes on leaving the page.
  React.useEffect(() => {
    if (!dirtyKey || !canSave) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirtyKey, canSave]);

  const remove = async () => {
    if (!theme) return;
    try {
      if (savedYaml[theme.id] !== undefined) await post({ id: theme.id, delete: true });
    } catch (e) {
      setError((e as Error).message);
      setSaving("error");
      return;
    }
    setThemes((all) => all.filter((t) => t.id !== theme.id));
    setSavedYaml(({ [theme.id]: _gone, ...rest }) => rest); // eslint-disable-line @typescript-eslint/no-unused-vars
    select(themes.find((t) => t.id !== theme.id)?.id ?? "");
    setDialog(null);
  };

  // ⌘S saves now, ⌘Z / ⇧⌘Z undo and redo, ⌘\ hides the settings.
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      const typing = (e.target as HTMLElement).closest("input, textarea");
      if (mod && e.key === "s") {
        e.preventDefault();
        save();
      } else if (mod && e.key.toLowerCase() === "z" && !typing) {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      } else if (mod && e.key === "\\") {
        e.preventDefault();
        togglePanel();
      }
    };
    // The same shortcuts, pressed while the pages have focus.
    const onMsg = (e: MessageEvent) => {
      if (e.data?.type !== "manual:key") return;
      if (e.data.key === "s") save();
      else if (e.data.shift) redo();
      else undo();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("message", onMsg);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("message", onMsg);
    };
  });

  /** A click on the pages: open that group and point at the setting. */
  const onPick = React.useCallback((field: string) => {
    setPanelOpen(true);
    setCategory(sectionOf(field));
    setSub(componentOf(field)?.id ?? null);
    setFlash((f) => ({ field, n: (f?.n ?? 0) + 1 }));
  }, []);
  const panel = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    if (!flash) return;
    const el = panel.current?.querySelector<HTMLElement>(`[data-field="${flash.field}"]`);
    if (!el) return;
    el.scrollIntoView({ block: "nearest", behavior: "smooth" });
    el.animate([{ backgroundColor: "color-mix(in oklab, var(--primary) 16%, transparent)" }, { backgroundColor: "transparent" }], { duration: 1800, easing: "ease-out" });
  }, [flash, category]);
  /** The pointer is over a part of the pages: mark its setting in the panel, if it is showing. */
  const onHoverPage = React.useCallback((field: string | null) => {
    panel.current?.querySelectorAll(".theme-field.bg-muted").forEach((el) => el.classList.remove("bg-muted"));
    if (field) panel.current?.querySelector(`[data-field="${field}"]`)?.classList.add("bg-muted");
  }, []);
  /** A hovered row or setting marks its part on the pages for a moment. */
  const spot = React.useCallback((field: string | null) => {
    const surfaceSel = (x: string) =>
      Object.entries(themeRef.current?.parts.surface ?? {})
        .filter(([, u]) => u === x)
        .map(([k]) => BLOCK_SEL[k])
        .filter(Boolean)
        .join(", ") || null;
    const sel = field?.startsWith("block:")
      ? (BLOCK_SEL[field.slice(6)] ?? null)
      : field?.startsWith("surfaces.")
        ? surfaceSel(field.split(".")[1])
        : field?.startsWith("parts.surface.")
          ? (BLOCK_SEL[field.split(".")[2]] ?? null)
          : field
            ? (SPOT[field] ?? null)
            : null;
    preview.current?.spot(sel);
  }, []);

  const mod = typeof navigator !== "undefined" && /Mac/.test(navigator.platform) ? "⌘" : "Ctrl";
  const section = SECTIONS.find((c) => c.id === category) ?? SECTIONS[0];
  const open = componentById(sub);
  const h = hist;
  const blockId = open?.id ?? null;
  /** Where the open block is used on the pages: how many, and which one is showing. */
  const [uses, setUses] = React.useState<{ n: number; i: number }>({ n: 0, i: 0 });
  const scrolledTo = React.useRef<string | null>(null);
  React.useEffect(() => {
    const sel = blockId ? (BLOCK_SEL[blockId] ?? null) : null;
    if (!sel) return void (scrolledTo.current = null);
    // Scroll to the first use when a block opens, or when the pages change to another manual.
    const key = `${blockId}@${slug}`;
    let first = scrolledTo.current !== key;
    scrolledTo.current = key;
    const count = () => {
      const n = preview.current?.find?.(sel, first ? 0 : undefined) ?? 0;
      if (n) first = false;
      setUses((u) => ({ n, i: first ? 0 : Math.min(u.i, Math.max(0, n - 1)) }));
    };
    if (first) setUses({ n: 0, i: 0 });
    // The pages can take several seconds to lay out (a whole manual, or a slow browser), so keep counting for a while.
    const ts = [150, 700, 1600, 3000, 5000, 8000, 12000, 18000].map((d) => window.setTimeout(count, d));
    return () => ts.forEach(clearTimeout);
  }, [blockId, theme, slug]);
  const goUse = (d: number) => {
    const sel = blockId ? BLOCK_SEL[blockId] : null;
    if (!sel || !uses.n) return;
    const i = (uses.i + d + uses.n) % uses.n;
    preview.current?.find?.(sel, i);
    setUses({ n: uses.n, i });
  };

  return (
    <SpotContext.Provider value={spot}>
      <div className="flex h-dvh flex-col bg-background font-sans text-foreground">
        {/* The theme fonts, so the font menu can show each font in its own letters. */}
        <style dangerouslySetInnerHTML={{ __html: fontFaces(FONTS.map((f) => f.id), "") }} />

        {/* One bar: leave and pick a theme on the left, the pages in the middle, history and saving on the right. */}
        {/* The bar follows the columns below: the theme over the settings, the preview picker over the pages. */}
        <header className="flex h-14 shrink-0 items-stretch border-b border-border">
          <div className={cn("flex min-w-0 shrink-0 items-center gap-2 px-3", panelOpen && "border-r border-border")} style={panelOpen ? { width: 84 + panelW + 1 } : undefined}>
            <Tip label={fromManual ? `Back to ${fromManual.title}` : "Back to manuals"}>
              <Link href={fromManual ? `/manual/${fromManual.slug}` : "/manual"} aria-label={fromManual ? `Back to ${fromManual.title}` : "Back to manuals"} className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground">
                <ArrowLeft className="size-[18px]" />
              </Link>
            </Tip>
            <span className="h-6 w-px shrink-0 bg-border" />
            <Popover
              width={300}
              trigger={({ open: o, toggle }) => (
                <button type="button" aria-expanded={o} onClick={toggle} className="flex min-w-0 items-center gap-2 rounded-lg px-2 py-1 text-left hover:bg-muted aria-expanded:bg-muted">
                  <span className="min-w-0">
                    <span className="block truncate text-[14px] font-semibold leading-tight">{theme?.name || "No theme"}</span>
                    <span className="block truncate text-[12px] leading-tight text-muted-foreground">
                      {theme ? (usedBy(theme.id).length ? `Used in ${usedBy(theme.id).map((m) => m.title).join(", ")}` : "Not used in a manual yet") : "Theme"}
                    </span>
                  </span>
                  <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
                </button>
              )}
            >
              {(close) => (
                <>
                  <MenuLabel>Themes</MenuLabel>
                  <div className="max-h-[360px] overflow-y-auto">
                    {themes.map((t) => {
                      const n = usedBy(t.id).length;
                      return (
                        <button key={t.id} type="button" onClick={() => (select(t.id), close())} className="flex w-full items-center gap-3 rounded-md px-2 py-1.5 text-left hover:bg-muted">
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[13px] font-medium">{t.name}</span>
                            <span className="block truncate text-[12px] text-muted-foreground">{n ? `Used by ${n} ${n === 1 ? "manual" : "manuals"}` : "Not used yet"}</span>
                          </span>
                          {t.id === selected && <Check className="size-4 shrink-0" aria-label="Open" />}
                        </button>
                      );
                    })}
                  </div>
                  <div className="my-1 h-px bg-border" />
                  <MenuItem icon={<Plus />} label="New theme" onClick={() => (close(), add())} />
                  {theme && (
                    <>
                      <MenuItem icon={<Copy />} label="Duplicate" onClick={() => (close(), add(theme))} />
                      <MenuItem icon={<Pencil />} label="Rename…" onClick={() => (close(), setNameDraft(theme.name), setDialog("rename"))} />
                      <MenuItem
                        icon={<Trash2 />}
                        label="Delete…"
                        hint={usedBy(theme.id).length ? "In use: pick another theme in those manuals first" : undefined}
                        disabled={usedBy(theme.id).length > 0 || !canSave}
                        danger
                        onClick={() => (close(), setDialog("delete"))}
                      />
                    </>
                  )}
                </>
              )}
            </Popover>
          </div>

          <div className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 px-3">
          <span />
          {/* What the theme is shown on, centred over the pages. Moving around in the pages is on the pages. */}
          <Popover
            align="start"
            width={280}
            trigger={({ open: o, toggle }) => (
              <button
                type="button"
                aria-expanded={o}
                onClick={toggle}
                className="inline-flex h-9 min-w-[260px] items-center gap-2 rounded-lg border border-border bg-background px-3 text-[13px] shadow-xs hover:bg-muted aria-expanded:bg-muted"
              >
                <Eye className="size-4 shrink-0 text-muted-foreground" />
                <span className="min-w-0 flex-1 truncate text-left">
                  <span className="text-muted-foreground">Preview on </span>
                  <span className="font-medium">{slug === SPECIMEN.slug ? "Style guide" : (manuals.find((m) => m.slug === slug)?.title ?? slug)}</span>
                </span>
                <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
              </button>
            )}
          >
            {(close) => (
              <>
                <MenuLabel>Show the theme on</MenuLabel>
                <MenuItem icon={<Palette />} label="Style guide" hint="Every part of a manual" check={slug === SPECIMEN.slug} onClick={() => (setSlug(SPECIMEN.slug), close())} />
                {manuals.map((m) => (
                  <MenuItem key={m.slug} icon={<BookOpenText />} label={m.title} check={slug === m.slug} onClick={() => (setSlug(m.slug), close())} />
                ))}
              </>
            )}
          </Popover>

          <div className="flex items-center justify-end gap-1">
            <IconButton label="Undo" shortcut={`${mod} Z`} disabled={!h.past.length} onClick={undo}>
              <Undo2 />
            </IconButton>
            <IconButton label="Redo" shortcut={`⇧ ${mod} Z`} disabled={!h.future.length} onClick={redo}>
              <Redo2 />
            </IconButton>
            <span className="mx-1.5 h-6 w-px bg-border" />
            <SaveStatus store={store} changes={dirty.length} saving={saving} error={error} onSave={save} />
          </div>
          </div>
        </header>

        <div className="flex min-h-0 flex-1">
          {/* The groups, always in view. Clicking the open one again hides the settings. */}
          <nav aria-label="Theme groups" className="flex w-[84px] shrink-0 flex-col items-center gap-0.5 border-r border-border py-2">
            {(["Foundations", "Blocks", "Brand"] as const).map((part, i) => (
              <React.Fragment key={part}>
                {i > 0 && <span className="my-1.5 h-px w-8 bg-border" />}
                {part !== "Brand" && <span className="w-full px-1 pb-0.5 pt-1 text-center text-[10px] text-muted-foreground/70">{part}</span>}
                {SECTIONS.filter((c) => c.part === part).map((c) => {
                  const on = panelOpen && section.id === c.id;
                  return (
                    <Tip key={c.id} label={theme ? c.summary(theme) : c.label} side="right">
                      <button
                        type="button"
                        aria-pressed={on}
                        onClick={() => (on ? (sub ? setSub(null) : togglePanel()) : (setCategory(c.id), setSub(null), !panelOpen && togglePanel()))}
                        className={cn(
                          "flex w-[74px] flex-col items-center gap-1 rounded-lg py-2 text-[11px] font-medium leading-none transition-colors [&_svg]:size-[18px]",
                          on ? "bg-muted text-foreground" : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
                        )}
                      >
                        {c.icon}
                        <span className="max-w-full truncate px-1">{c.label}</span>
                      </button>
                    </Tip>
                  );
                })}
              </React.Fragment>
            ))}
            <div className="mt-auto flex flex-col items-center gap-0.5">
              <Popover
                side="top"
                width={280}
                trigger={({ open: o, toggle }) => (
                  <IconButton label="How themes work" side="right" aria-expanded={o} onClick={toggle} className="size-9">
                    <CircleHelp />
                  </IconButton>
                )}
              >
                {() => (
                  <div className="space-y-2 p-2 text-[13px] leading-relaxed">
                    <p className="font-semibold">How themes work</p>
                    <p className="text-muted-foreground">A theme is the look of a manual: the same colours, fonts and lines on every page and the cover. The text and layout stay the same.</p>
                    <p className="text-muted-foreground">Foundations (colour, background, type and the three lines) change every page. Blocks are the parts you insert, with the same names as in Insert: each has its own look, and picks which line it draws.</p>
                    <p className="text-muted-foreground">Point at a setting to see what it changes. Click anything on the pages to jump to its setting.</p>
                    <p className="text-muted-foreground">Changes save on their own.</p>
                  </div>
                )}
              </Popover>
            </div>
          </nav>

          {/* The open group's settings. */}
          <aside ref={panel} aria-label="Theme settings" style={{ width: panelW }} className={cn("shrink-0 flex-col border-r border-border", panelOpen ? "flex" : "hidden")}>
            {!theme ? (
              <div className="grid flex-1 place-items-center p-6 text-center text-[13px] text-muted-foreground">
                <div>
                  <p>No themes yet.</p>
                  <Button className="mt-3" onClick={() => add()}>
                    <Plus /> New theme
                  </Button>
                </div>
              </div>
            ) : (
              <>
                <div className="flex h-12 shrink-0 items-center gap-0.5 border-b border-border pl-5 pr-2">
                  {open ? (
                    <>
                      <IconButton label={`Back to ${section.label}`} className="-ml-3" onClick={() => setSub(null)}>
                        <ChevronLeft />
                      </IconButton>
                      <Tip label={open.hint} side="bottom" className="min-w-0 flex-1">
                        <h2 className="truncate text-[14px] font-semibold">{open.label}</h2>
                      </Tip>
                    </>
                  ) : (
                    <Tip label={section.hint} side="bottom" className="min-w-0 flex-1">
                      <h2 className="truncate text-[14px] font-semibold">{section.label}</h2>
                    </Tip>
                  )}
                  <IconButton label="Reset to default" disabled={isDefaultSection(theme, section.id, open?.id)} onClick={() => edit(resetSection(theme, section.id, open?.id))}>
                    <RotateCcw />
                  </IconButton>
                  <IconButton label="Hide settings" shortcut={`${mod} \\`} onClick={togglePanel}>
                    <PanelLeftClose />
                  </IconButton>
                </div>
                {open && BLOCK_SEL[open.id] && (
                  <div className="flex h-9 shrink-0 items-center gap-1 border-b border-border pl-5 pr-2 text-[12px] text-muted-foreground">
                    {uses.n ? (
                      <>
                        <span className="flex-1 tabular-nums">Used {uses.n}×{uses.n > 1 && <> · {uses.i + 1} of {uses.n}</>}</span>
                        <IconButton label="Show on the page" onClick={() => goUse(0)}>
                          <LocateFixed />
                        </IconButton>
                        {uses.n > 1 && (
                          <>
                            <IconButton label="Previous" onClick={() => goUse(-1)}>
                              <ChevronLeft />
                            </IconButton>
                            <IconButton label="Next" onClick={() => goUse(1)}>
                              <ChevronRight />
                            </IconButton>
                          </>
                        )}
                      </>
                    ) : (
                      <>
                        <span className="flex-1">Not used here</span>
                        {slug !== SPECIMEN.slug && (
                          <button type="button" className="rounded px-1.5 py-1 font-medium text-foreground hover:bg-muted" onClick={() => setSlug(SPECIMEN.slug)}>
                            Show in Style guide
                          </button>
                        )}
                      </>
                    )}
                  </div>
                )}
                <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overflow-x-hidden px-5 pb-8 pt-4">
                  <CategoryFields category={section.id} sub={open?.id ?? null} onSub={setSub} theme={theme} onChange={edit} />
                </div>
              </>
            )}
          </aside>

          {/* Drag to share the width between settings and pages; double-click puts it back. */}
          {panelOpen && (
            <div
              role="separator"
              aria-orientation="vertical"
              aria-label="Resize settings and pages"
              title="Drag to resize · double-click to reset"
              onPointerDown={(e) => {
                e.preventDefault();
                e.currentTarget.setPointerCapture(e.pointerId);
                setDragging(true);
              }}
              onPointerMove={(e) => {
                if (!dragging || !panel.current) return;
                const left = panel.current.getBoundingClientRect().left;
                const row = e.currentTarget.parentElement!.getBoundingClientRect();
                // Keep at least 300 px of settings and 360 px of pages.
                setPanelW(Math.round(Math.min(Math.max(e.clientX - left, PANEL_MIN), row.width - 360)));
              }}
              onPointerUp={(e) => {
                e.currentTarget.releasePointerCapture(e.pointerId);
                setDragging(false);
                rememberPanel({ w: panelW });
              }}
              onDoubleClick={() => {
                setPanelW(PANEL_DEFAULT);
                rememberPanel({ w: PANEL_DEFAULT });
              }}
              className="group relative z-20 -mx-[3px] w-[7px] shrink-0 cursor-col-resize touch-none"
            >
              <span className={cn("absolute inset-y-0 left-[3px] w-px bg-transparent transition-colors group-hover:bg-foreground/30", dragging && "bg-primary group-hover:bg-primary")} />
            </div>
          )}

          <ThemePreview ref={preview} theme={theme} slug={slug} onPick={onPick} onHover={onHoverPage} dragging={dragging} />
        </div>

        <Dialog
          open={dialog === "rename"}
          title="Name the theme"
          width={400}
          onClose={() => setDialog(null)}
          footer={
            <>
              <Button onClick={() => setDialog(null)}>Cancel</Button>
              <Button variant="primary" disabled={!nameDraft.trim()} onClick={() => (edit({ name: nameDraft.trim() }), setDialog(null))}>
                Done
              </Button>
            </>
          }
        >
          <TextInput
            autoFocus
            aria-label="Theme name"
            value={nameDraft}
            onFocus={(e) => e.target.select()}
            onChange={(e) => setNameDraft(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && nameDraft.trim() && (edit({ name: nameDraft.trim() }), setDialog(null))}
          />
        </Dialog>
        <Dialog
          open={dialog === "delete"}
          title="Delete theme"
          width={400}
          onClose={() => setDialog(null)}
          footer={
            <>
              <Button onClick={() => setDialog(null)}>Cancel</Button>
              <Button variant="primary" onClick={remove}>
                Delete
              </Button>
            </>
          }
        >
          <p className="text-[13px]">Delete &ldquo;{theme?.name}&rdquo;? This can&rsquo;t be undone.</p>
        </Dialog>
      </div>
    </SpotContext.Provider>
  );
}

/** The pages, drawn with the theme being edited: the specimen manual, or a real one. */
const ThemePreview = React.forwardRef<
  PreviewHandle,
  { theme?: Theme; slug: string; onPick: (field: string) => void; onHover: (field: string | null) => void; dragging: boolean }
>(function ThemePreview(
  { theme, slug, onPick, onHover, dragging },
  ref,
) {
  const [fetched, setFetched] = React.useState<ManualSource | null>(null);
  const source = slug === SPECIMEN.slug ? SPECIMEN : fetched?.slug === slug ? fetched : null;
  const [zoom, setZoom] = React.useState(0.5);
  const [spread, setSpread] = React.useState(true);
  const box = React.useRef<HTMLDivElement>(null);
  const inner = React.useRef<PreviewHandle>(null);
  React.useImperativeHandle(ref, () => ({
    spot: (s) => inner.current?.spot(s),
    jump: (s) => inner.current?.jump(s),
    find: (s, i) => inner.current?.find?.(s, i) ?? 0,
    highlight: () => {},
    scrollToFile: () => {},
  }));
  const [origin, setOrigin] = React.useState("");
  const [pickColor, setPickColor] = React.useState("");
  React.useEffect(() => {
    setOrigin(window.location.origin); // eslint-disable-line react-hooks/set-state-in-effect
    setPickColor(getComputedStyle(document.documentElement).getPropertyValue("--primary").trim());
  }, []);

  React.useEffect(() => {
    try {
      const v = JSON.parse(localStorage.getItem(PAGES_KEY) ?? "{}") as { spread?: boolean };
      if (typeof v.spread === "boolean") setSpread(v.spread); // eslint-disable-line react-hooks/set-state-in-effect
    } catch {}
  }, []);

  React.useEffect(() => {
    if (slug === SPECIMEN.slug) return;
    let live = true;
    fetch(`/api/manual/${slug}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((m) => live && m && setFetched({ slug: m.slug, settings: m.settings, chapters: m.chapters }));
    return () => {
      live = false;
    };
  }, [slug]);

  const fit = React.useCallback(() => {
    const w = box.current?.clientWidth;
    if (w) setZoom(fitZoom(w, spread));
  }, [spread]);
  React.useEffect(() => {
    const el = box.current;
    if (!el) return;
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [fit]);
  const changeSpread = (s: boolean) => {
    setSpread(s);
    try {
      localStorage.setItem(PAGES_KEY, JSON.stringify({ spread: s }));
    } catch {}
  };

  // Wait for the theme to settle so dragging the colour picker doesn't re-lay out the pages on every step.
  const [shown, setShown] = React.useState(theme);
  React.useEffect(() => {
    const t = setTimeout(() => setShown(theme), 300);
    return () => clearTimeout(t);
  }, [theme]);

  const doc = React.useMemo(() => {
    if (!source || !origin) return "";
    // The theme wins over any look the manual sets itself, so the preview shows the theme as it is.
    const settings = source.settings.replace(/^(accent|ornaments|paper|footer|tabs|artPlaceholders)\s*:.*\n?/gm, "");
    const html = manualDocument(renderManual({ ...source, settings, theme: shown }), { variant: "playtest", base: origin, interactive: true });
    return html.replace("<head>", `<head><script>window.__pick=${JSON.stringify(PICK)};window.__pickColor=${JSON.stringify(pickColor)}</script>`);
  }, [source, shown, origin, pickColor]);

  // Open each manual on its first chapter, which shows more of the theme than the cover.
  const opened = React.useRef("");
  const onPages = React.useCallback(() => {
    if (opened.current === slug) return;
    opened.current = slug;
    setTimeout(() => inner.current?.jump(FIRST_CHAPTER), 400);
  }, [slug]);

  return (
    <section className="flex min-w-0 flex-1 flex-col">
      <div ref={box} className={cn("relative min-h-0 flex-1", dragging && "pointer-events-none select-none")}>
        {doc ? <PagePreview ref={inner} html={doc} zoom={zoom} spread={spread} onPages={onPages} onPick={onPick} onHover={onHover} onZoom={setZoom} /> : <p className="p-6 text-[13px] text-muted-foreground">Loading pages…</p>}
        <PagesBar zoom={zoom} onZoom={setZoom} spread={spread} onSpread={changeSpread} onFit={fit} preview={inner} />
      </div>
    </section>
  );
});

/** Save state in words, like Shopify and Docs: saving happens on its own, a click retries or saves now. */
function SaveStatus({ store, changes, saving, error, onSave }: { store: StoreKind; changes: number; saving: string; error: string; onSave: () => void }) {
  let icon = <CloudCheck />;
  let text = "Saved";
  let tip = store === "github" ? "All changes saved to GitHub" : "All changes saved";
  let tone = "text-muted-foreground";
  if (saving === "saving") {
    icon = <LoaderCircle className="animate-spin" />;
    text = "Saving…";
    tip = text;
  } else if (saving === "error") {
    icon = <CloudAlert />;
    text = "Not saved";
    tone = "text-primary";
    tip = `Click to try again${error ? `. ${error.length > 90 ? error.slice(0, 88) + "…" : error}` : ""}`;
  } else if (store === "read-only") {
    icon = <CloudOff />;
    text = "Saving off";
    tip = "Saving is off here";
  } else if (changes) {
    icon = <CloudUpload />;
    text = "Unsaved";
    tip = "Saves in a moment · click to save now";
  }
  const canSave = store !== "read-only" && changes > 0 && saving !== "saving";
  return (
    <Tip label={tip}>
      <button
        type="button"
        aria-label={tip}
        onClick={canSave ? onSave : undefined}
        className={cn("inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-[13px] [&_svg]:size-4", canSave ? "hover:bg-muted" : "cursor-default", tone)}
      >
        {icon}
        {text}
      </button>
    </Tip>
  );
}

