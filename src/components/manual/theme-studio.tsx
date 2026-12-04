"use client";

import * as React from "react";
import Link from "next/link";
import { ChevronDown, ChevronLeft, ChevronRight, Copy, PanelLeftClose, PanelLeftOpen, Pencil, Plus, Redo2, RotateCcw, Trash2, Undo2 } from "lucide-react";
import { RavenMark } from "@/components/raven-mark";
import { manualDocument, renderManual } from "@/lib/manual/render";
import { DEFAULT_THEME, slugifyTheme, themeYaml, type Theme } from "@/lib/manual/themes";
import { FONTS, fontFaces } from "@/lib/manual/fonts";
import { SPECIMEN } from "@/lib/manual/specimen";
import type { ManualSource } from "@/lib/manual/types";
import type { StoreKind } from "@/lib/manual/store";
import { CategoryFields, SECTIONS, SpotContext, isDefaultSection, resetSection, sectionOf, type SectionId } from "./theme-fields";
import { PagePreview, type PreviewHandle } from "./page-preview";
import { PagesBar, fitZoom } from "./pages-bar";
import { SavePill } from "./save-pill";
import { Button, Dialog, IconButton, MenuItem, MenuLabel, Popover, Select, TextInput, Tip } from "./ui";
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
  { sel: ".scene .ch-head > h1.ch-title", field: "ornaments.sceneLine", label: "Lines · Scene titles", edge: 0.3 },
  { sel: ".ch-head > h1.ch-title, .toc-title", field: "ornaments.line", label: "Lines · Line", edge: 0.3 },
  { sel: ".tp-badge", field: "brand.badge", label: "Brand · Cover badge" },
  { sel: ".tp-brand", field: "brand.name", label: "Brand · Name and logo" },
  { sel: ".colophon", field: "brand.colophon", label: "Brand · Last page" },
  { sel: ".tp-series", field: "ornaments.cover", label: "Lines · Cover" },
  { sel: ".tp-title, .tp-subtitle, .tp-facts", field: "fonts.display", label: "Type · Headings" },
  { sel: ".tp-tagline", field: "fonts.body", label: "Type · Text" },
  { sel: ".title-page", field: "colors.dark", label: "Colour · Cover" },
  { sel: ".dropcap", field: "fonts.initial", label: "Type · Drop cap" },
  { sel: ".opener-art, .closer-art", field: "page.artEdge", label: "Scene art · Edge" },
  { sel: ".sidebar, .tip, .secrets, .rewards", field: "boxes.rules", label: "Boxes · Rules", edge: 0.12 },
  { sel: BOXES, field: "boxes.style", label: "Boxes · Style" },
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
  "colors.grain": ".read-aloud, .sidebar, .location, .npc, .statblock, .handout, .item",
  "fonts.display": "h1, h2, h3, .tp-title, .toc-title",
  "fonts.body": ".chapter p, .tp-tagline",
  "fonts.logo": ".tp-brand, .colophon",
  "fonts.initial": ".dropcap",
  "ornaments.line": ".tp-series, .tp-facts, .ch-title, .toc-title, .colophon",
  "ornaments.hand": ".ch-title, .toc-title",
  "ornaments.worn": ".ch-title, .toc-title",
  "ornaments.cover": ".title-page",
  "ornaments.headings": ".ch-title, .toc-title",
  "ornaments.lastPage": ".colophon",
  "ornaments.sceneLine": ".scene .ch-title, .scene-info",
  "brand.name": ".tp-brand, .colophon, .pagedjs_left_page .pagedjs_margin-top-left",
  "brand.logo": ".tp-brand, .colophon",
  "brand.colophon": ".colophon",
  "brand.badge": ".tp-badge",
  "page.dropcap": ".dropcap",
  "page.artPlaceholders": ".opener-art",
  "page.artEdge": ".opener-art, .closer-art",
  "boxes.style": BOXES,
  "boxes.corners": BOXES,
  "boxes.rules": ".sidebar, .tip, .secrets, .rewards",
};

/** Places to jump to in the pages. */
const JUMPS: { label: string; sel: string }[] = [
  { label: "Cover", sel: ".pagedjs_first_page" },
  { label: "Contents", sel: ".toc-title" },
  { label: "Chapter", sel: ".chapter:not(.scene):not(.glance)" },
  { label: "Scene", sel: ".chapter.scene" },
  { label: "Back", sel: ".pagedjs_page:last-child" },
];

type History = { past: Theme[]; future: Theme[]; at: number };

/**
 * The Themes page, laid out like a store theme editor: pick a theme at the top, drill into one of six
 * groups on the left, and see the pages on the right. Hovering a setting marks what it changes;
 * clicking a part of the pages opens its setting. Changes save on their own, like the manual editor.
 */
export function ThemeStudio({ initial, store, manuals }: { initial: Theme[]; store: StoreKind; manuals: ManualRef[] }) {
  const [themes, setThemes] = React.useState<Theme[]>(initial);
  /** The saved file of each theme, to tell what still needs saving. */
  const [savedYaml, setSavedYaml] = React.useState<Record<string, string>>(() => Object.fromEntries(initial.map((t) => [t.id, themeYaml(t)])));
  const [selected, setSelected] = React.useState(initial[0]?.id ?? "");
  const [category, setCategory] = React.useState<SectionId | null>(null);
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
    setCategory(null);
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

  // ⌘S saves now, ⌘Z / ⇧⌘Z undo and redo, ⌘\ hides the settings, Escape goes back to the list of groups.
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
      } else if (e.key === "Escape" && category && !dialog && !typing && !(e.target as HTMLElement).closest("[aria-expanded=true]")) {
        setCategory(null);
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
  const spot = React.useCallback((field: string | null) => preview.current?.spot(field ? (SPOT[field] ?? null) : null), []);

  const mod = typeof navigator !== "undefined" && /Mac/.test(navigator.platform) ? "⌘" : "Ctrl";
  const open = SECTIONS.find((c) => c.id === category);
  const h = hist;

  return (
    <SpotContext.Provider value={spot}>
      <div className="flex h-dvh flex-col bg-background font-sans text-foreground">
        {/* The theme fonts, so the font menu can show each font in its own letters. */}
        <style dangerouslySetInnerHTML={{ __html: fontFaces(FONTS.map((f) => f.id), "") }} />

        <header className="flex h-12 shrink-0 items-center gap-1.5 border-b border-border px-2.5">
          <Tip label="All manuals">
            <Link href="/manual" className="flex size-8 items-center justify-center rounded-lg hover:bg-muted" aria-label="All manuals">
              <RavenMark className="size-5 text-primary" />
            </Link>
          </Tip>
          <Link href="/manual" className="inline-flex h-8 items-center rounded-lg px-2 text-[13px] text-muted-foreground hover:bg-muted hover:text-foreground">
            Manuals
          </Link>
          <span className="text-muted-foreground/60">/</span>
          <span className="px-1.5 text-[13px] text-muted-foreground">Themes</span>
          <span className="text-muted-foreground/60">/</span>
          <Popover
            width={300}
            trigger={({ open: o, toggle }) => (
              <button type="button" aria-expanded={o} onClick={toggle} className="inline-flex h-9 items-center gap-2 rounded-lg px-2 text-[14px] font-medium hover:bg-muted aria-expanded:bg-muted">
                {theme?.name || "No theme"}
                <ChevronDown className="size-4 text-muted-foreground" />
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
                        {t.id === selected && <span className="size-1.5 shrink-0 rounded-full bg-foreground" aria-label="Open" />}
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

          <div className="ml-auto flex items-center gap-0.5">
            <IconButton label="Undo" shortcut={`${mod} Z`} disabled={!h.past.length} onClick={undo}>
              <Undo2 />
            </IconButton>
            <IconButton label="Redo" shortcut={`⇧ ${mod} Z`} disabled={!h.future.length} onClick={redo}>
              <Redo2 />
            </IconButton>
            <SavePill store={store} changes={dirty.length} saving={saving} error={error} restored={false} onSave={save} />
          </div>
        </header>

        <div className="flex min-h-0 flex-1">
          {/* Settings: the six groups, then one group at a time. */}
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
            ) : !open ? (
              <div className="min-h-0 flex-1 overflow-y-auto p-2">
                {(["Foundations", "Elements", "Brand"] as const).map((part) => (
                  <section key={part} className="mb-2">
                    <p className="px-2.5 pb-1 pt-2 text-[11.5px] font-medium uppercase tracking-wide text-muted-foreground">{part}</p>
                    <ul>
                      {SECTIONS.filter((c) => c.part === part).map((c) => (
                        <li key={c.id}>
                          <button type="button" onClick={() => setCategory(c.id)} className="flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left hover:bg-muted">
                            <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground [&_svg]:size-4">{c.icon}</span>
                            <span className="min-w-0 flex-1">
                              <span className="block text-[13.5px] font-medium">{c.label}</span>
                              <span className="block truncate text-[12.5px] text-muted-foreground">{c.summary(theme)}</span>
                            </span>
                            <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  </section>
                ))}
                <p className="mx-2.5 mt-4 border-t border-border pt-4 text-[12.5px] leading-relaxed text-muted-foreground">
                  A theme is the look of a manual, the same on every page and the cover. Start with the foundations; the elements are built from them. Point at a setting to see what it changes, or click the pages to find a setting.
                </p>
                <p className="mx-2.5 mt-2 text-[12.5px] text-muted-foreground">{usedBy(theme.id).length ? `Used by ${usedBy(theme.id).map((m) => m.title).join(", ")}.` : "Not used by any manual yet."}</p>
              </div>
            ) : (
              <>
                <div className="flex shrink-0 items-start gap-1 border-b border-border px-2 py-2">
                  <IconButton label="Back · Esc" onClick={() => setCategory(null)}>
                    <ChevronLeft />
                  </IconButton>
                  <div className="min-w-0 flex-1 pt-1">
                    <h2 className="text-[14px] font-semibold leading-tight">{open.label}</h2>
                    <p className="text-[12px] text-muted-foreground">{open.hint}</p>
                  </div>
                  {!isDefaultSection(theme, open.id) && (
                    <IconButton label="Reset to default" onClick={() => edit(resetSection(theme, open.id))}>
                      <RotateCcw />
                    </IconButton>
                  )}
                </div>
                <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-5 py-4">
                  <CategoryFields category={open.id} theme={theme} onChange={edit} />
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

          <ThemePreview ref={preview} theme={theme} manuals={manuals} onPick={onPick} onHover={onHoverPage} panelOpen={panelOpen} onTogglePanel={togglePanel} dragging={dragging} mod={mod} />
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
  { theme?: Theme; manuals: ManualRef[]; onPick: (field: string) => void; onHover: (field: string | null) => void; panelOpen: boolean; onTogglePanel: () => void; dragging: boolean; mod: string }
>(function ThemePreview(
  { theme, manuals, onPick, onHover, panelOpen, onTogglePanel, dragging, mod },
  ref,
) {
  const [slug, setSlug] = React.useState(SPECIMEN.slug);
  const [fetched, setFetched] = React.useState<ManualSource | null>(null);
  const source = slug === SPECIMEN.slug ? SPECIMEN : fetched?.slug === slug ? fetched : null;
  const [zoom, setZoom] = React.useState(0.5);
  const [spread, setSpread] = React.useState(true);
  const box = React.useRef<HTMLDivElement>(null);
  const inner = React.useRef<PreviewHandle>(null);
  React.useImperativeHandle(ref, () => ({
    spot: (s) => inner.current?.spot(s),
    jump: (s) => inner.current?.jump(s),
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
    setTimeout(() => inner.current?.jump(JUMPS[2].sel), 50);
  }, [slug]);

  return (
    <section className="flex min-w-0 flex-1 flex-col">
      <div className="flex h-12 shrink-0 items-center gap-2 border-b border-border px-3">
        <IconButton label={panelOpen ? "Hide settings" : "Show settings"} shortcut={`${mod} \\`} onClick={onTogglePanel}>
          {panelOpen ? <PanelLeftClose /> : <PanelLeftOpen />}
        </IconButton>
        <Select
          value={slug}
          onChange={(e) => setSlug(e.target.value)}
          options={[{ value: SPECIMEN.slug, label: "Style guide (every part)" }, ...manuals.map((m) => ({ value: m.slug, label: m.title }))]}
          aria-label="Pages to preview"
          className="w-56 shrink-0"
        />
        <span className="mx-1 h-5 w-px shrink-0 bg-border" />
        <nav aria-label="Jump to" className="flex min-w-0 items-center gap-0.5 overflow-x-auto [scrollbar-width:none]">
          {JUMPS.map((j) => (
            <button key={j.label} type="button" onClick={() => inner.current?.jump(j.sel)} className="h-8 shrink-0 rounded-lg px-2.5 text-[13px] text-muted-foreground hover:bg-muted hover:text-foreground">
              {j.label}
            </button>
          ))}
        </nav>
      </div>
      <div ref={box} className={cn("relative min-h-0 flex-1", dragging && "pointer-events-none select-none")}>
        {doc ? <PagePreview ref={inner} html={doc} zoom={zoom} spread={spread} onPages={onPages} onPick={onPick} onHover={onHover} /> : <p className="p-6 text-[13px] text-muted-foreground">Loading pages…</p>}
        <PagesBar zoom={zoom} onZoom={setZoom} spread={spread} onSpread={changeSpread} onFit={fit} />
      </div>
    </section>
  );
});
