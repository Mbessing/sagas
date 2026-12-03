"use client";

import * as React from "react";
import Link from "next/link";
import { Check, ChevronLeft, Copy, Hash, ListOrdered, Minus, Palette, Plus, Shapes, Square, Trash2, Sun, Moon } from "lucide-react";
import { RavenMark } from "@/components/raven-mark";
import { useSagaStyle } from "@/components/style-provider";
import type { StyleId } from "@/lib/styles";
import { cn } from "@/lib/utils";
import { manualDocument, renderManual } from "@/lib/manual/render";
import { DEFAULT_THEME, slugifyTheme, themeYaml, type Theme } from "@/lib/manual/themes";
import { ACCENTS, type ManualSource } from "@/lib/manual/types";
import type { StoreKind } from "@/lib/manual/store";
import { PagePreview } from "./page-preview";
import { Row, Switch, ThemeSwatch } from "./settings-form";
import { Button, Field, IconButton, Segmented, Select, TextInput, Tip } from "./ui";

type ManualRef = { slug: string; title: string; theme: string };
const PAGE_PX = 793.7;

/**
 * The Themes page: make, change, copy and delete the looks manuals can use, with the pages of a real
 * manual next to it so every change shows at once. Nothing is stored until Save.
 */
export function ThemeStudio({ initial, store, manuals }: { initial: Theme[]; store: StoreKind; manuals: ManualRef[] }) {
  const [saved, setSaved] = React.useState<Theme[]>(initial);
  const [drafts, setDrafts] = React.useState<Record<string, Theme>>({});
  const [selected, setSelected] = React.useState(initial[0]?.id ?? "");
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");
  const [confirmDelete, setConfirmDelete] = React.useState(false);

  const all = React.useMemo(() => {
    const ids = new Set(saved.map((t) => t.id));
    return [...saved.map((t) => drafts[t.id] ?? t), ...Object.values(drafts).filter((t) => !ids.has(t.id))];
  }, [saved, drafts]);
  const theme = all.find((t) => t.id === selected);
  const original = saved.find((t) => t.id === selected);
  const isNew = !!theme && !original;
  const changed = !!theme && (!original || JSON.stringify(theme) !== JSON.stringify(original));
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
    setConfirmDelete(false);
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
    setConfirmDelete(false);
  };
  const revert = () => theme && setDrafts(({ [theme.id]: _old, ...rest }) => rest); // eslint-disable-line @typescript-eslint/no-unused-vars

  // ⌘S / Ctrl S saves the open theme.
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "s") {
        e.preventDefault();
        if (changed && canSave && !busy) save();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <div className="flex h-dvh flex-col bg-background font-sans text-foreground">
      <header className="flex h-12 shrink-0 items-center gap-2 border-b border-border px-2.5">
        <Tip label="All manuals">
          <Link href="/manual" className="flex size-8 items-center justify-center rounded-lg hover:bg-muted" aria-label="All manuals">
            <RavenMark className="size-5 text-primary" />
          </Link>
        </Tip>
        <Link href="/manual" className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-[13px] text-muted-foreground hover:bg-muted">
          <ChevronLeft className="size-4" /> Manuals
        </Link>
        <span className="text-muted-foreground/60">/</span>
        <span className="px-1 text-[14px] font-medium">Themes</span>
        <span className="ml-auto">
          <DarkToggle />
        </span>
      </header>

      <div className="flex min-h-0 flex-1">
        {/* Theme list */}
        <nav aria-label="Themes" className="flex w-[240px] shrink-0 flex-col border-r border-border bg-muted/50">
          <div className="flex h-10 shrink-0 items-center justify-between pl-4 pr-2">
            <span className="text-[13px] font-medium">Themes</span>
            <Tip label="New theme" side="right">
              <button type="button" aria-label="New theme" onClick={() => add()} className="inline-flex size-7 items-center justify-center rounded-md text-muted-foreground hover:bg-foreground/10 hover:text-foreground">
                <Plus className="size-4" />
              </button>
            </Tip>
          </div>
          <ul className="min-h-0 flex-1 overflow-y-auto px-2 pb-3">
            {all.map((t) => {
              const n = usedBy(t.id).length;
              const dirty = !saved.some((s) => JSON.stringify(s) === JSON.stringify(t));
              return (
                <li key={t.id}>
                  <button
                    type="button"
                    onClick={() => (setSelected(t.id), setConfirmDelete(false))}
                    aria-current={t.id === selected ? "page" : undefined}
                    className="flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left hover:bg-foreground/[0.04] aria-[current=page]:bg-foreground/[0.07]"
                  >
                    <ThemeSwatch theme={t} size={22} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-medium">{t.name}</span>
                      <span className="block truncate text-[12px] text-muted-foreground">{n ? `${n} ${n === 1 ? "manual" : "manuals"}` : "Not used yet"}</span>
                    </span>
                    {dirty && (
                      <Tip label="Not saved" side="right">
                        <span className="size-1.5 shrink-0 rounded-full bg-amber-500" />
                      </Tip>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Editor */}
        <section className="w-[400px] shrink-0 overflow-y-auto border-r border-border">
          {theme ? (
            <div className="px-6 py-6">
              <div className="flex items-center gap-2">
                <h1 className="min-w-0 flex-1 truncate text-lg font-semibold">{theme.name || "Untitled"}</h1>
                <Tip label="Duplicate">
                  <button type="button" aria-label="Duplicate" onClick={() => add(theme)} className="inline-flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground">
                    <Copy className="size-4" />
                  </button>
                </Tip>
                <Tip label={usedBy(theme.id).length ? "In use: pick another theme in those manuals first" : "Delete"}>
                  <button
                    type="button"
                    aria-label="Delete"
                    disabled={usedBy(theme.id).length > 0 || (!canSave && !isNew)}
                    onClick={() => setConfirmDelete(true)}
                    className="inline-flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-primary disabled:opacity-40"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </Tip>
              </div>
              {confirmDelete && (
                <div className="mt-3 flex items-center justify-between gap-2 rounded-md bg-muted px-3 py-2 text-[13px]">
                  Delete &ldquo;{theme.name}&rdquo;?
                  <span className="flex gap-1.5">
                    <Button onClick={() => setConfirmDelete(false)}>Cancel</Button>
                    <Button variant="primary" disabled={busy} onClick={remove}>
                      Delete
                    </Button>
                  </span>
                </div>
              )}

              <div className="mt-5 grid gap-4">
                <Field label="Name">
                  <TextInput value={theme.name} onChange={(e) => edit({ name: e.target.value })} />
                </Field>
              </div>

              <p className="mt-6 border-b border-border pb-2 text-[13px] font-medium">Look</p>
              <Row label="Colour" hint="Headings, rules and ornaments">
                <div className="flex flex-wrap items-center gap-1.5">
                  {ACCENTS.map((a) => {
                    const on = theme.accent === a.hex;
                    return (
                      <Tip key={a.id} label={a.label}>
                        <button
                          type="button"
                          aria-label={a.label}
                          aria-pressed={on}
                          onClick={() => edit({ accent: a.hex })}
                          className="grid size-6 place-items-center rounded-full ring-offset-2 ring-offset-background aria-pressed:ring-2 aria-pressed:ring-foreground"
                          style={{ background: a.hex }}
                        >
                          {on && <Check className="size-3.5 text-white" />}
                        </button>
                      </Tip>
                    );
                  })}
                  <Tip label="Any colour">
                    <label
                      className={cn(
                        "relative grid size-6 cursor-pointer place-items-center rounded-full ring-offset-2 ring-offset-background",
                        !ACCENTS.some((a) => a.hex === theme.accent) && "ring-2 ring-foreground",
                      )}
                      style={{ background: "conic-gradient(#c8102e, #9a6f0e, #4a6b23, #0d6a6a, #24508f, #6a2f80, #c8102e)" }}
                    >
                      <input type="color" aria-label="Any colour" value={theme.accent} onChange={(e) => edit({ accent: e.target.value })} className="absolute inset-0 cursor-pointer opacity-0" />
                    </label>
                  </Tip>
                </div>
              </Row>
              {!ACCENTS.some((a) => a.hex === theme.accent) && (
                <div className="-mt-1 mb-1 grid grid-cols-[150px_1fr] gap-4">
                  <span />
                  <TextInput
                    aria-label="Colour code"
                    value={theme.accent}
                    onChange={(e) => /^#[0-9a-f]{6}$/i.test(e.target.value) && edit({ accent: e.target.value.toLowerCase() })}
                    className="w-28 font-mono"
                  />
                </div>
              )}
              <Row label="Ornaments">
                <Segmented
                  value={theme.ornaments}
                  onChange={(v) => edit({ ornaments: v })}
                  options={[
                    { id: "norse", label: "Norse", icon: <Shapes />, tip: "Interlace bands, rune dividers, knot frames" },
                    { id: "simple", label: "Simple", icon: <Minus />, tip: "Plain rules, for any setting" },
                  ]}
                />
              </Row>
              <Row label="Paper">
                <Segmented
                  value={theme.paper}
                  onChange={(v) => edit({ paper: v })}
                  options={[
                    { id: "tinted", label: "Bone tint", icon: <Palette /> },
                    { id: "white", label: "White", icon: <Square />, tip: "For cream paper stock" },
                  ]}
                />
              </Row>

              <p className="mt-6 border-b border-border pb-2 text-[13px] font-medium">Pages</p>
              <Row label="Page footer">
                <Segmented
                  value={theme.footer}
                  onChange={(v) => edit({ footer: v })}
                  options={[
                    { id: "timeline", label: "Timeline", icon: <ListOrdered />, tip: "Every scene along the foot of the page" },
                    { id: "page-number", label: "Number", icon: <Hash />, tip: "Just the page number" },
                  ]}
                />
              </Row>
              <Row label="Scene tabs" hint="Numbered tabs on the page edge">
                <Switch checked={theme.tabs} onChange={(v) => edit({ tabs: v })} label="Scene tabs" />
              </Row>
              <Row label="Art frames" hint="Where scene art will go">
                <Switch checked={theme.artPlaceholders} onChange={(v) => edit({ artPlaceholders: v })} label="Art frames" />
              </Row>

              <p className="mt-6 text-[12px] text-muted-foreground">
                {usedBy(theme.id).length ? `Used by ${usedBy(theme.id).map((m) => m.title).join(", ")}. ` : ""}Type, sizes and layout are the same in every theme.
              </p>
              {error && <p className="mt-3 border-l-2 border-primary bg-muted px-3 py-2 text-[13px]">{error}</p>}

              <div className="sticky bottom-0 -mx-6 mt-6 flex items-center justify-end gap-2 border-t border-border bg-background px-6 py-3">
                {changed && !isNew && <Button onClick={revert}>Undo changes</Button>}
                <Tip label={canSave ? `Save (${typeof navigator !== "undefined" && /Mac/.test(navigator.platform) ? "⌘" : "Ctrl"} S)` : "Saving is off on this site"}>
                  <Button variant="primary" disabled={!changed || !canSave || busy || !theme.name.trim()} onClick={save}>
                    {busy ? "Saving…" : changed ? "Save" : "Saved"}
                  </Button>
                </Tip>
              </div>
            </div>
          ) : (
            <div className="grid h-full place-items-center p-6 text-center text-[13px] text-muted-foreground">
              <div>
                <p>No themes yet.</p>
                <Button className="mt-3" onClick={() => add()}>
                  <Plus /> New theme
                </Button>
              </div>
            </div>
          )}
        </section>

        {/* Preview */}
        <ThemePreview theme={theme} manuals={manuals} />
      </div>
    </div>
  );
}

function DarkToggle() {
  const { style, setStyle } = useSagaStyle();
  const dark = style === "vanguardnight" || style === "dragon";
  const pair: Record<string, StyleId> = { vanguardgothic: "vanguardnight", vanguardnight: "vanguardgothic", dragonlight: "dragon", dragon: "dragonlight" };
  return (
    <IconButton label={dark ? "Light mode" : "Dark mode"} onClick={() => setStyle(pair[style])}>
      {dark ? <Sun /> : <Moon />}
    </IconButton>
  );
}

/** Pages of a real manual, drawn with the theme being edited. */
function ThemePreview({ theme, manuals }: { theme?: Theme; manuals: ManualRef[] }) {
  const pickFor = (id?: string) => manuals.find((m) => m.theme === id)?.slug ?? manuals[0]?.slug ?? "";
  const [slug, setSlug] = React.useState(() => pickFor(theme?.id));
  const [source, setSource] = React.useState<ManualSource | null>(null);
  const [zoom, setZoom] = React.useState(0.4);
  const box = React.useRef<HTMLDivElement>(null);
  const [origin, setOrigin] = React.useState("");
  React.useEffect(() => setOrigin(window.location.origin), []); // eslint-disable-line react-hooks/set-state-in-effect

  React.useEffect(() => {
    if (!slug) return;
    let live = true;
    fetch(`/api/manual/${slug}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((m) => live && m && setSource({ slug: m.slug, settings: m.settings, chapters: m.chapters }));
    return () => {
      live = false;
    };
  }, [slug]);

  React.useEffect(() => {
    const el = box.current;
    if (!el) return;
    const fit = () => setZoom(+Math.min(1, Math.max(0.2, (el.clientWidth - 56) / (PAGE_PX * 2))).toFixed(2));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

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
    return manualDocument(renderManual({ ...source, settings, theme: shown }), { variant: "playtest", base: origin });
  }, [source, shown, origin]);

  return (
    <section className="relative flex min-w-0 flex-1 flex-col bg-[#d9d6d0] dark:bg-[#1c1b19]">
      <div className="flex h-10 shrink-0 items-center gap-2 border-b border-border bg-background px-3">
        <span className="text-[12px] text-muted-foreground">Preview with</span>
        <Select value={slug} onChange={(e) => setSlug(e.target.value)} options={manuals.map((m) => ({ value: m.slug, label: m.title }))} aria-label="Manual to preview" className="w-56" />
      </div>
      <div ref={box} className="relative min-h-0 flex-1">
        {doc ? <PagePreview html={doc} zoom={zoom} spread onPages={() => {}} /> : <p className="p-6 text-[13px] text-muted-foreground">{manuals.length ? "Loading pages…" : "Make a manual to see a preview."}</p>}
      </div>
    </section>
  );
}
