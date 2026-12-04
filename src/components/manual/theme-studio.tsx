"use client";

import * as React from "react";
import Link from "next/link";
import { ChevronDown, ChevronLeft, ChevronRight, Copy, Pencil, Plus, RotateCcw, Trash2 } from "lucide-react";
import { RavenMark } from "@/components/raven-mark";
import { cn } from "@/lib/utils";
import { manualDocument, renderManual } from "@/lib/manual/render";
import { DEFAULT_THEME, slugifyTheme, themeYaml, type Theme, type ThemeGroup } from "@/lib/manual/themes";
import { FONTS, fontFaces } from "@/lib/manual/fonts";
import { SPECIMEN } from "@/lib/manual/specimen";
import type { ManualSource } from "@/lib/manual/types";
import type { StoreKind } from "@/lib/manual/store";
import { CATEGORIES, CategoryFields, isDefaultGroup } from "./theme-fields";
import { PagePreview } from "./page-preview";
import { PagesBar, fitZoom } from "./pages-bar";
import { ThemeSwatch } from "./settings-form";
import { Button, Dialog, IconButton, MenuItem, MenuLabel, Popover, Select, TextInput, Tip } from "./ui";

type ManualRef = { slug: string; title: string; theme: string };
const PAGES_KEY = "sagas-theme-pages";

/**
 * What each part of the pages is styled by, in priority order. Hovering the pages shows the label;
 * clicking opens the setting. The first entry the pointer is inside wins. The field is "<group>.<setting>", as in theme-fields.tsx.
 */
const PICK: { sel: string; field: string; label: string }[] = [
  { sel: ".tp-badge", field: "brand.badge", label: "Brand · Cover badge" },
  { sel: ".tp-brand", field: "brand.name", label: "Brand · Name and logo" },
  { sel: ".colophon", field: "brand.colophon", label: "Brand · Last page" },
  { sel: ".tp-series", field: "ornaments.cover", label: "Ornaments · Cover" },
  { sel: ".tp-title, .tp-subtitle, .tp-facts", field: "fonts.display", label: "Type · Headings" },
  { sel: ".tp-tagline", field: "fonts.body", label: "Type · Text" },
  { sel: ".title-page", field: "colors.dark", label: "Colour · Dark" },
  { sel: ".dropcap", field: "page.dropcap", label: "Page · Drop caps" },
  { sel: ".opener-art", field: "page.artPlaceholders", label: "Page · Art frames" },
  { sel: ".tab-run", field: "page.tabs", label: "Page · Scene tabs" },
  { sel: ".timeline-run, .pagedjs_margin-bottom-center, .pagedjs_margin-bottom-left, .pagedjs_margin-bottom-right", field: "page.footer", label: "Page · Footer" },
  { sel: ".pagedjs_margin-top-left, .pagedjs_margin-top-right", field: "page.runningHead", label: "Page · Running head" },
  { sel: ".npc-head, .loc-head, thead, .cue, .scale, .quickstats", field: "boxes.headers", label: "Boxes · Header strips" },
  {
    sel: ".read-aloud, .sidebar, .tip, .location, .map-card, .npc, .item, .handout, .statblock, .secrets, .rewards, .scene-info, .evening, table",
    field: "boxes.style",
    label: "Boxes",
  },
  { sel: "h1, h2, h3, h4, .toc-title", field: "fonts.display", label: "Type · Headings" },
  { sel: "p, li, .toc", field: "fonts.body", label: "Type · Text" },
  { sel: ".pagedjs_sheet", field: "colors.paper", label: "Colour · Paper" },
];

/**
 * The Themes page, laid out like a store theme editor: pick a theme at the top, drill into one of six
 * groups on the left, and see the pages on the right. Clicking a part of the pages opens the setting
 * that styles it. Nothing is stored until Save (⌘S).
 */
export function ThemeStudio({ initial, store, manuals }: { initial: Theme[]; store: StoreKind; manuals: ManualRef[] }) {
  const [saved, setSaved] = React.useState<Theme[]>(initial);
  const [drafts, setDrafts] = React.useState<Record<string, Theme>>({});
  const [selected, setSelected] = React.useState(initial[0]?.id ?? "");
  const [category, setCategory] = React.useState<ThemeGroup | null>(null);
  const [flash, setFlash] = React.useState<{ field: string; n: number } | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");
  const [dialog, setDialog] = React.useState<null | "rename" | "delete">(null);
  const [nameDraft, setNameDraft] = React.useState("");

  const all = React.useMemo(() => {
    const ids = new Set(saved.map((t) => t.id));
    return [...saved.map((t) => drafts[t.id] ?? t), ...Object.values(drafts).filter((t) => !ids.has(t.id))];
  }, [saved, drafts]);
  const theme = all.find((t) => t.id === selected);
  const original = saved.find((t) => t.id === selected);
  const isNew = !!theme && !original;
  const isDirty = (t: Theme) => !saved.some((s) => s.id === t.id && JSON.stringify(s) === JSON.stringify(t));
  const changed = !!theme && isDirty(theme);
  const usedBy = (id: string) => manuals.filter((m) => m.theme === id);
  const canSave = store !== "read-only";

  const edit = (patch: Partial<Theme>) => theme && setDrafts((d) => ({ ...d, [theme.id]: { ...theme, ...patch } }));
  const freeId = (name: string, self?: string) => {
    const taken = new Set(all.map((t) => t.id).filter((id) => id !== self));
    const base = slugifyTheme(name);
    let id = base;
    for (let i = 2; taken.has(id); i++) id = `${base}-${i}`;
    return id;
  };
  const add = (from?: Theme) => {
    const name = from ? `${from.name} copy` : "New theme";
    const t: Theme = { ...(from ?? DEFAULT_THEME), id: freeId(name), name };
    setDrafts((d) => ({ ...d, [t.id]: t }));
    setSelected(t.id);
    setCategory(null);
    setNameDraft(name);
    setDialog("rename");
  };

  const post = async (body: object) => {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/manual-themes", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? "Could not save.");
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    } finally {
      setBusy(false);
    }
  };
  const save = async () => {
    if (!theme) return;
    // A new theme's file is named after its name when it is first saved (later renames keep the file).
    const final = isNew ? { ...theme, id: freeId(theme.name, theme.id) } : theme;
    if (!(await post({ id: final.id, source: themeYaml(final) }))) return;
    setSaved((s) => (s.some((t) => t.id === final.id) ? s.map((t) => (t.id === final.id ? final : t)) : [...s, final]));
    setDrafts(({ [theme.id]: _done, ...rest }) => rest); // eslint-disable-line @typescript-eslint/no-unused-vars
    setSelected(final.id);
  };
  const remove = async () => {
    if (!theme) return;
    if (!isNew && !(await post({ id: theme.id, delete: true }))) return;
    setSaved((s) => s.filter((t) => t.id !== theme.id));
    setDrafts(({ [theme.id]: _gone, ...rest }) => rest); // eslint-disable-line @typescript-eslint/no-unused-vars
    setSelected(all.find((t) => t.id !== theme.id)?.id ?? "");
    setCategory(null);
    setDialog(null);
  };
  const revert = () => theme && setDrafts(({ [theme.id]: _old, ...rest }) => rest); // eslint-disable-line @typescript-eslint/no-unused-vars

  // ⌘S / Ctrl S saves; Escape goes back to the list of groups.
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "s") {
        e.preventDefault();
        if (changed && canSave && !busy) save();
      } else if (e.key === "Escape" && category && !dialog && (e.target === document.body || (e.target as HTMLElement).closest("aside[aria-label='Theme settings']") === null && !(e.target as HTMLElement).closest("input, textarea, [aria-expanded]"))) {
        setCategory(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  /** A click on the pages: open that group and point at the setting. */
  const onPick = React.useCallback((field: string) => {
    setCategory(field.split(".")[0] as ThemeGroup);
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

  const mod = typeof navigator !== "undefined" && /Mac/.test(navigator.platform) ? "⌘" : "Ctrl";
  const open = CATEGORIES.find((c) => c.id === category);

  return (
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
            <button type="button" aria-expanded={o} onClick={toggle} className="inline-flex h-8 items-center gap-2 rounded-lg px-2 text-[14px] font-medium hover:bg-muted aria-expanded:bg-muted">
              {theme && <ThemeSwatch theme={theme} size={16} />}
              {theme?.name || "No theme"}
              <ChevronDown className="size-4 text-muted-foreground" />
            </button>
          )}
        >
          {(close) => (
            <>
              <MenuLabel>Themes</MenuLabel>
              <div className="max-h-[320px] overflow-y-auto">
                {all.map((t) => {
                  const n = usedBy(t.id).length;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => (setSelected(t.id), setCategory(null), close())}
                      className="flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left hover:bg-muted"
                    >
                      <ThemeSwatch theme={t} size={20} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13px] font-medium">{t.name}</span>
                        <span className="block truncate text-[12px] text-muted-foreground">
                          {isDirty(t) ? "Not saved" : n ? `${n} ${n === 1 ? "manual" : "manuals"}` : "Not used yet"}
                        </span>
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
                    disabled={usedBy(theme.id).length > 0 || (!canSave && !isNew)}
                    danger
                    onClick={() => (close(), setDialog("delete"))}
                  />
                </>
              )}
            </>
          )}
        </Popover>
        {changed && <span className="rounded-full bg-muted px-2 py-0.5 text-[12px] text-muted-foreground">Not saved</span>}

        <div className="ml-auto flex items-center gap-2">
          {error && <span className="max-w-[280px] truncate text-[12.5px] text-primary">{error}</span>}
          {changed && !isNew && (
            <Button variant="ghost" onClick={revert}>
              Undo changes
            </Button>
          )}
          <Tip label={canSave ? `Save · ${mod} S` : "Saving is off on this site"}>
            <Button variant="primary" disabled={!changed || !canSave || busy || !theme?.name.trim()} onClick={save}>
              {busy ? "Saving…" : changed ? "Save" : "Saved"}
            </Button>
          </Tip>
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        {/* Settings: the six groups, then one group at a time. */}
        <aside ref={panel} aria-label="Theme settings" className="flex w-[340px] shrink-0 flex-col border-r border-border">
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
              <ul>
                {CATEGORIES.map((c) => (
                  <li key={c.id}>
                    <button type="button" onClick={() => setCategory(c.id)} className="flex w-full items-center gap-3 rounded-lg px-2.5 py-2.5 text-left hover:bg-muted">
                      <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground [&_svg]:size-4">{c.icon}</span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-1.5 text-[13.5px] font-medium">
                          {c.label}
                          {!isDefaultGroup(theme, c.id) && (
                            <Tip label="Changed from the default">
                              <span className="size-1.5 rounded-full bg-primary" />
                            </Tip>
                          )}
                        </span>
                        <span className="block truncate text-[12.5px] text-muted-foreground">{c.summary(theme)}</span>
                      </span>
                      <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                    </button>
                  </li>
                ))}
              </ul>
              <p className="mx-2.5 mt-4 border-t border-border pt-4 text-[12.5px] text-muted-foreground">
                {usedBy(theme.id).length ? `Used by ${usedBy(theme.id).map((m) => m.title).join(", ")}.` : "Not used by any manual yet."} Click any part of the pages to change it.
              </p>
            </div>
          ) : (
            <>
              <div className="flex h-12 shrink-0 items-center gap-1 border-b border-border px-2">
                <IconButton label="Back · Esc" onClick={() => setCategory(null)}>
                  <ChevronLeft />
                </IconButton>
                <h2 className="flex-1 text-[14px] font-semibold">{open.label}</h2>
                {!isDefaultGroup(theme, open.id) && (
                  <IconButton label="Reset to default" onClick={() => edit({ [open.id]: DEFAULT_THEME[open.id] } as Partial<Theme>)}>
                    <RotateCcw />
                  </IconButton>
                )}
              </div>
              <div className={cn("min-h-0 flex-1 overflow-y-auto px-5 py-4", "flex flex-col gap-4")}>
                <CategoryFields category={open.id} theme={theme} onChange={edit} />
              </div>
            </>
          )}
        </aside>

        <ThemePreview theme={theme} manuals={manuals} onPick={onPick} />
      </div>

      <Dialog
        open={dialog === "rename"}
        title="Rename theme"
        width={400}
        onClose={() => setDialog(null)}
        footer={
          <>
            <Button onClick={() => setDialog(null)}>Cancel</Button>
            <Button variant="primary" disabled={!nameDraft.trim()} onClick={() => (edit({ name: nameDraft.trim() }), setDialog(null))}>
              Rename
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
            <Button variant="primary" disabled={busy} onClick={remove}>
              Delete
            </Button>
          </>
        }
      >
        <p className="text-[13px]">Delete &ldquo;{theme?.name}&rdquo;? This can&rsquo;t be undone.</p>
      </Dialog>
    </div>
  );
}

/** The pages, drawn with the theme being edited: the specimen manual, or a real one. */
function ThemePreview({ theme, manuals, onPick }: { theme?: Theme; manuals: ManualRef[]; onPick: (field: string) => void }) {
  const [slug, setSlug] = React.useState(SPECIMEN.slug);
  const [fetched, setFetched] = React.useState<ManualSource | null>(null);
  const source = slug === SPECIMEN.slug ? SPECIMEN : fetched?.slug === slug ? fetched : null;
  const [zoom, setZoom] = React.useState(0.5);
  const [spread, setSpread] = React.useState(true);
  const box = React.useRef<HTMLDivElement>(null);
  const [origin, setOrigin] = React.useState("");
  React.useEffect(() => setOrigin(window.location.origin), []); // eslint-disable-line react-hooks/set-state-in-effect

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
    return html.replace("<head>", `<head><script>window.__pick=${JSON.stringify(PICK)}</script>`);
  }, [source, shown, origin]);

  return (
    <section className="relative flex min-w-0 flex-1 flex-col">
      <div ref={box} className="relative min-h-0 flex-1">
        {doc ? <PagePreview html={doc} zoom={zoom} spread={spread} onPages={() => {}} onPick={onPick} /> : <p className="p-6 text-[13px] text-muted-foreground">Loading pages…</p>}
        <div className="absolute left-3 top-3 z-10">
          <Select
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            options={[{ value: SPECIMEN.slug, label: "Specimen (every block)" }, ...manuals.map((m) => ({ value: m.slug, label: m.title }))]}
            aria-label="Pages to preview"
            className="w-60 shadow-[0_8px_24px_-10px_rgb(0_0_0/0.35)]"
          />
        </div>
        <PagesBar zoom={zoom} onZoom={setZoom} spread={spread} onSpread={changeSpread} onFit={fit} />
      </div>
    </section>
  );
}
