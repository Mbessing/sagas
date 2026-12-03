"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle, BookOpen, Bold, Check, ChevronDown, Columns2, Download, FilePlus2, FileText, Heading1, Heading2,
  Italic, Lightbulb, Loader2, Music, Printer, RotateCcw, Save, Settings2, Skull, Sparkles, SquareStack, Table2,
  UserRound, ZoomIn, ZoomOut, Swords, KeyRound, Users, MapPin,
} from "lucide-react";
import { RavenMark } from "@/components/raven-mark";
import { cn } from "@/lib/utils";
import { manualDocument, renderManual, slugify } from "@/lib/manual/render";
import { lint } from "@/lib/manual/lint";
import { BLOCKS, CREATURES, type Snippet } from "@/lib/manual/snippets";
import { SETTINGS_FILE, VARIANTS, type ManualSource, type Variant } from "@/lib/manual/types";
import type { StoreKind } from "@/lib/manual/store";
import { CodeEditor, type CodeEditorHandle } from "./code-editor";
import { PagePreview, type PreviewHandle } from "./page-preview";

type Files = Record<string, string>;
const toFiles = (m: ManualSource): Files => ({ [SETTINGS_FILE]: m.settings, ...Object.fromEntries(m.chapters.map((c) => [c.name, c.source])) });
const draftKey = (slug: string) => `sagas-manual-draft:${slug}`;

function chapterTitle(name: string, source: string) {
  if (name === SETTINGS_FILE) return "Manual settings";
  const h = source.match(/^#\s+(.+)$/m);
  return h ? h[1].trim() : name.replace(/^\d+-/, "").replace(/\.md$/, "").replace(/-/g, " ");
}

const BLOCK_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  "read-aloud": BookOpen, tip: Lightbulb, cue: Music, scene: Sparkles, npc: UserRound, table: Table2, quickstats: Swords, secrets: KeyRound, scale: Users, location: MapPin,
};

export function ManualEditor({ initial, store }: { initial: ManualSource; store: StoreKind }) {
  const slug = initial.slug;
  const [saved, setSaved] = React.useState<Files>(() => toFiles(initial));
  const [files, setFiles] = React.useState<Files>(() => toFiles(initial));
  const [active, setActive] = React.useState<string>(initial.chapters[0]?.name ?? SETTINGS_FILE);
  const [cursorLine, setCursorLine] = React.useState(1);
  const [zoom, setZoom] = React.useState(0.62);
  const [spread, setSpread] = React.useState(false);
  const [variant, setVariant] = React.useState<Variant>("playtest");
  const [pages, setPages] = React.useState(0);
  const [saving, setSaving] = React.useState<"idle" | "saving" | "done" | "error">("idle");
  const [saveError, setSaveError] = React.useState("");
  const [restored, setRestored] = React.useState(false);
  const [newName, setNewName] = React.useState<string | null>(null);
  const editor = React.useRef<CodeEditorHandle>(null);
  const preview = React.useRef<PreviewHandle>(null);

  // Bring back unsaved work from this browser.
  React.useEffect(() => {
    try {
      const raw = localStorage.getItem(draftKey(slug));
      if (!raw) return;
      const draft = JSON.parse(raw) as { files: Files };
      const merged = { ...toFiles(initial), ...draft.files };
      if (JSON.stringify(merged) !== JSON.stringify(toFiles(initial))) {
        setFiles(merged); // eslint-disable-line react-hooks/set-state-in-effect
        setRestored(true);
      }
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const dirty = React.useMemo(() => Object.keys(files).filter((k) => files[k] !== saved[k]), [files, saved]);

  // Keep a draft of unsaved files in this browser, so closing the tab never loses work.
  React.useEffect(() => {
    try {
      if (!dirty.length) localStorage.removeItem(draftKey(slug));
      else localStorage.setItem(draftKey(slug), JSON.stringify({ files: Object.fromEntries(dirty.map((k) => [k, files[k]])), at: Date.now() }));
    } catch {}
  }, [dirty, files, slug]);

  React.useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (dirty.length && store !== "read-only") e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty.length, store]);

  const source: ManualSource = React.useMemo(
    () => ({
      slug,
      settings: files[SETTINGS_FILE] ?? "",
      chapters: Object.keys(files).filter((k) => k !== SETTINGS_FILE).sort().map((name) => ({ name, source: files[name] })),
    }),
    [files, slug],
  );

  // Debounced render for the preview.
  const [renderSrc, setRenderSrc] = React.useState(source);
  React.useEffect(() => {
    const t = setTimeout(() => setRenderSrc(source), 450);
    return () => clearTimeout(t);
  }, [source]);
  const rendered = React.useMemo(() => renderManual(renderSrc), [renderSrc]);
  const [origin, setOrigin] = React.useState("");
  React.useEffect(() => setOrigin(window.location.origin), []); // eslint-disable-line react-hooks/set-state-in-effect
  const doc = React.useMemo(
    () => (origin ? manualDocument(rendered, { variant, base: origin }) : ""),
    [rendered, variant, origin],
  );

  const issues = React.useMemo(() => {
    const out: { file: string; line: number; message: string; kind: "error" | "style" }[] = [];
    for (const i of rendered.issues) out.push({ ...i, kind: "error" });
    for (const [name, src] of Object.entries(files)) if (name !== SETTINGS_FILE) for (const h of lint(src)) out.push({ file: name, line: h.line, message: h.message, kind: "style" });
    return out;
  }, [rendered.issues, files]);

  /* ---------- actions ---------- */

  const save = React.useCallback(async () => {
    if (!dirty.length || store === "read-only") return;
    setSaving("saving");
    setSaveError("");
    try {
      for (const file of dirty) {
        const res = await fetch(`/api/manual/${slug}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ file, source: files[file] }) });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || `Save failed (${res.status})`);
        setSaved((s) => ({ ...s, [file]: files[file] }));
      }
      setSaving("done");
      setRestored(false);
      setTimeout(() => setSaving("idle"), 1800);
    } catch (e) {
      setSaving("error");
      setSaveError((e as Error).message);
    }
  }, [dirty, files, slug, store]);

  const discard = () => {
    setFiles(saved);
    setRestored(false);
  };

  const exportPdf = (v: Variant) => {
    const html = manualDocument(renderManual(source), { variant: v, base: window.location.origin, autoprint: true });
    const url = URL.createObjectURL(new Blob([html], { type: "text/html" }));
    window.open(url, "_blank");
    setTimeout(() => URL.revokeObjectURL(url), 120_000);
  };

  const downloadFile = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([files[active] ?? ""], { type: "text/plain" }));
    a.download = active;
    a.click();
  };

  const addChapter = (title: string) => {
    const nums = Object.keys(files).map((k) => parseInt(k, 10)).filter((n) => !isNaN(n) && n < 90);
    const next = String((nums.length ? Math.max(...nums) : 0) + 1).padStart(2, "0");
    const name = `${next}-${slugify(title) || "chapter"}.md`;
    setFiles((f) => ({ ...f, [name]: `# ${title}\n\nStart writing here.\n` }));
    setActive(name);
    setNewName(null);
  };

  const jumpPreview = React.useCallback(
    (file: string, line?: number) => {
      // Find the last heading above the cursor and scroll the pages to it.
      const src = files[file] ?? "";
      let id: string | undefined;
      if (line) {
        const lines = src.split("\n").slice(0, line);
        for (let i = lines.length - 1; i >= 0; i--) {
          const m = lines[i].match(/^#{1,3}\s+(.+)$/);
          if (m) {
            id = slugify(m[1].replace(/[*_`]/g, ""));
            break;
          }
        }
      }
      preview.current?.scrollToFile(file, id);
    },
    [files],
  );

  const chapters = Object.keys(files).filter((k) => k !== SETTINGS_FILE).sort();
  const activeIssues = issues.filter((i) => i.file === active);

  return (
    <div className="flex h-dvh flex-col bg-white text-[#111]" style={{ fontFamily: "var(--font-inter), system-ui, sans-serif" }}>
      {/* Top bar */}
      <header className="flex h-12 shrink-0 items-center gap-3 border-b border-[#e3e1de] px-3">
        <Link href="/manual" className="flex items-center gap-2 pr-2" title="All manuals">
          <RavenMark className="size-6 text-[#c8102e]" />
          <span className="hidden text-[13px] font-semibold uppercase tracking-[0.14em] sm:inline" style={{ fontFamily: "var(--font-barlow)" }}>Manual builder</span>
        </Link>
        <span className="h-5 w-px bg-[#e3e1de]" />
        <h1 className="truncate text-[15px] font-semibold">{rendered.settings.title}</h1>
        <SaveState store={store} dirty={dirty.length} saving={saving} error={saveError} />
        <div className="ml-auto flex items-center gap-1.5">
          {dirty.length > 0 && (
            <button onClick={discard} className="flex h-8 items-center gap-1.5 rounded px-2.5 text-[13px] text-[#5c5c5c] hover:bg-[#f2f1ef]" title="Go back to the last saved version">
              <RotateCcw className="size-3.5" /> Discard
            </button>
          )}
          {store !== "read-only" ? (
            <button
              onClick={save}
              disabled={!dirty.length || saving === "saving"}
              className="flex h-8 items-center gap-1.5 rounded bg-[#c8102e] px-3 text-[13px] font-semibold text-white disabled:opacity-40"
              title={store === "github" ? "Save to GitHub (Ctrl/⌘ S)" : "Save to the files (Ctrl/⌘ S)"}
            >
              {saving === "saving" ? <Loader2 className="size-3.5 animate-spin" /> : <Save className="size-3.5" />} Save
            </button>
          ) : (
            <button onClick={downloadFile} className="flex h-8 items-center gap-1.5 rounded border border-[#c9c6c1] px-3 text-[13px] font-semibold" title="Saving is off here. Download this file instead.">
              <Download className="size-3.5" /> Download file
            </button>
          )}
          <ExportMenu onExport={exportPdf} slug={slug} />
        </div>
      </header>

      {restored && (
        <div className="flex items-center gap-3 border-b border-[#f0d9a8] bg-[#fdf6e3] px-4 py-1.5 text-[13px]">
          <AlertTriangle className="size-4 text-[#a06b00]" />
          Unsaved changes from your last visit were brought back.
          <button onClick={discard} className="font-semibold underline">Throw them away</button>
        </div>
      )}

      <div className="grid min-h-0 flex-1 grid-cols-[220px_minmax(0,1fr)_minmax(0,46%)]">
        {/* Chapters */}
        <nav className="flex min-h-0 flex-col border-r border-[#e3e1de] bg-[#f7f6f4]">
          <p className="px-4 pb-1 pt-4 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5c5c5c]">Chapters</p>
          <ol className="min-h-0 flex-1 overflow-y-auto px-2 pb-2">
            {chapters.map((name, i) => {
              const n = issues.filter((x) => x.file === name).length;
              return (
                <li key={name}>
                  <button
                    onClick={() => {
                      setActive(name);
                      setTimeout(() => jumpPreview(name), 0);
                    }}
                    className={cn(
                      "group flex w-full items-start gap-2 rounded px-2 py-1.5 text-left text-[13px] leading-snug",
                      active === name ? "bg-white font-semibold shadow-[0_0_0_1px_#e3e1de]" : "hover:bg-white/70",
                    )}
                  >
                    <span className="mt-px w-4 shrink-0 text-right text-[11px] tabular-nums text-[#8a8a8a]">{i + 1}</span>
                    <span className="min-w-0 flex-1">{chapterTitle(name, files[name])}</span>
                    {dirty.includes(name) && <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-[#c8102e]" title="Unsaved" />}
                    {n > 0 && <span className="shrink-0 rounded-full bg-[#fbeef0] px-1.5 text-[10px] font-semibold text-[#c8102e]">{n}</span>}
                  </button>
                </li>
              );
            })}
          </ol>
          <div className="border-t border-[#e3e1de] p-2">
            {newName === null ? (
              <button onClick={() => setNewName("")} className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-[13px] hover:bg-white">
                <FilePlus2 className="size-4 text-[#c8102e]" /> New chapter
              </button>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (newName.trim()) addChapter(newName.trim());
                }}
              >
                <input
                  autoFocus
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  onBlur={() => !newName.trim() && setNewName(null)}
                  onKeyDown={(e) => e.key === "Escape" && setNewName(null)}
                  placeholder="Scene 3: The Wedding Feast"
                  className="w-full rounded border border-[#c9c6c1] bg-white px-2 py-1.5 text-[13px] outline-none focus:border-[#c8102e]"
                />
              </form>
            )}
            <button
              onClick={() => setActive(SETTINGS_FILE)}
              className={cn("mt-1 flex w-full items-center gap-2 rounded px-2 py-1.5 text-[13px]", active === SETTINGS_FILE ? "bg-white font-semibold" : "hover:bg-white")}
            >
              <Settings2 className="size-4 text-[#5c5c5c]" /> Title page and settings
            </button>
            <Link href="/manual/guide" target="_blank" className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-[13px] hover:bg-white">
              <FileText className="size-4 text-[#5c5c5c]" /> Writing guide
            </Link>
          </div>
        </nav>

        {/* Writing */}
        <section className="flex min-h-0 flex-col border-r border-[#e3e1de]">
          <Toolbar
            disabled={active === SETTINGS_FILE}
            onInsert={(s) => editor.current?.insert(s.text)}
            onWrap={(a, b) => editor.current?.wrap(a, b)}
          />
          <div className="min-h-0 flex-1">
            <CodeEditor
              ref={editor}
              docKey={active}
              value={files[active] ?? ""}
              onChange={(v) => setFiles((f) => ({ ...f, [active]: v }))}
              onCursorLine={setCursorLine}
              onSave={save}
            />
          </div>
          <IssuesBar issues={activeIssues} total={issues.length} onGo={(line) => editor.current?.goToLine(line)} />
        </section>

        {/* Pages */}
        <section className="flex min-h-0 flex-col">
          <div className="flex h-11 shrink-0 items-center gap-1 border-b border-[#e3e1de] px-2 text-[13px]">
            <div className="flex rounded border border-[#e3e1de] p-0.5">
              {VARIANTS.map((v) => (
                <button key={v.id} onClick={() => setVariant(v.id)} title={v.detail} className={cn("rounded-sm px-2 py-1 text-[12px]", variant === v.id ? "bg-[#111] text-white" : "text-[#5c5c5c] hover:text-[#111]")}>
                  {v.id === "playtest" ? "Playtest" : "Print + bleed"}
                </button>
              ))}
            </div>
            <button onClick={() => {
              setZoom((z) => +(spread ? Math.min(1.5, z * 2) : Math.max(0.2, z / 2)).toFixed(2));
              setSpread((s) => !s);
            }} className={cn("ml-1 flex items-center gap-1 rounded px-2 py-1", spread ? "bg-[#f2f1ef] font-semibold" : "text-[#5c5c5c]")} title="Show pages side by side, like an open book">
              <Columns2 className="size-4" /> Spreads
            </button>
            <button onClick={() => jumpPreview(active, cursorLine)} className="flex items-center gap-1 rounded px-2 py-1 text-[#5c5c5c] hover:text-[#111]" title="Scroll the pages to where your cursor is">
              <SquareStack className="size-4" /> Find cursor
            </button>
            <span className="ml-auto tabular-nums text-[#5c5c5c]">{pages ? `${pages} pages` : ""}</span>
            <button onClick={() => setZoom((z) => Math.max(0.2, +(z - 0.1).toFixed(2)))} className="rounded p-1 text-[#5c5c5c] hover:bg-[#f2f1ef]" aria-label="Zoom out"><ZoomOut className="size-4" /></button>
            <span className="w-10 text-center tabular-nums text-[12px]">{Math.round(zoom * 100)}%</span>
            <button onClick={() => setZoom((z) => Math.min(1.5, +(z + 0.1).toFixed(2)))} className="rounded p-1 text-[#5c5c5c] hover:bg-[#f2f1ef]" aria-label="Zoom in"><ZoomIn className="size-4" /></button>
          </div>
          <div className="min-h-0 flex-1">{doc && <PagePreview ref={preview} html={doc} zoom={zoom} spread={spread} onPages={setPages} />}</div>
        </section>
      </div>
    </div>
  );
}

/* ---------- pieces ---------- */

function SaveState({ store, dirty, saving, error }: { store: StoreKind; dirty: number; saving: string; error: string }) {
  if (saving === "error") return <span className="truncate text-[12px] font-semibold text-[#c8102e]" title={error}>Not saved: {error}</span>;
  if (saving === "done") return <span className="flex items-center gap-1 text-[12px] text-[#2f7d32]"><Check className="size-3.5" /> Saved{store === "github" ? " to GitHub" : ""}</span>;
  if (store === "read-only")
    return <span className="text-[12px] text-[#5c5c5c]" title="Changes are kept in this browser. Saving needs MANUAL_GITHUB_TOKEN on Vercel, or npm run dev on your computer.">Saving is off here · drafts stay in this browser</span>;
  if (dirty) return <span className="text-[12px] text-[#5c5c5c]">{dirty} unsaved {dirty === 1 ? "file" : "files"} · kept in this browser until you save</span>;
  return <span className="text-[12px] text-[#8a8a8a]">All saved</span>;
}

function Toolbar({ disabled, onInsert, onWrap }: { disabled: boolean; onInsert: (s: Snippet) => void; onWrap: (a: string, b: string) => void }) {
  const main = BLOCKS.filter((b) => ["read-aloud", "tip", "cue", "scene", "npc", "quickstats", "secrets", "scale", "location"].includes(b.id));
  const more = BLOCKS.filter((b) => !main.includes(b));
  const btn = "flex h-8 items-center gap-1.5 rounded px-2 text-[12.5px] hover:bg-[#f2f1ef] disabled:opacity-30";
  return (
    <div className={cn("flex min-h-11 shrink-0 flex-wrap items-center gap-0.5 border-b border-[#e3e1de] px-2 py-1", disabled && "pointer-events-none opacity-40")}>
      <button className={btn} title="Chapter title (starts a new page)" onClick={() => onWrap("# ", "")}><Heading1 className="size-4" /></button>
      <button className={btn} title="Section heading" onClick={() => onWrap("## ", "")}><Heading2 className="size-4" /></button>
      <button className={btn} title="Bold (Ctrl/⌘ B)" onClick={() => onWrap("**", "**")}><Bold className="size-4" /></button>
      <button className={btn} title="Italic (Ctrl/⌘ I)" onClick={() => onWrap("*", "*")}><Italic className="size-4" /></button>
      <span className="mx-1 h-5 w-px shrink-0 bg-[#e3e1de]" />
      {main.map((b) => {
        const I = BLOCK_ICONS[b.id] ?? Sparkles;
        return (
          <button key={b.id} className={btn} title={b.hint} onClick={() => onInsert(b)}>
            <I className="size-4 text-[#c8102e]" /> <span className="whitespace-nowrap">{b.label}</span>
          </button>
        );
      })}
      <Menu label="Stat block" icon={<Skull className="size-4 text-[#c8102e]" />} items={CREATURES} onPick={onInsert} note="Creatures from the SRD 5.1" />
      <Menu label="More" items={more} onPick={onInsert} />
    </div>
  );
}

function Menu({ label, icon, items, onPick, note }: { label: string; icon?: React.ReactNode; items: Snippet[]; onPick: (s: Snippet) => void; note?: string }) {
  const [open, setOpen] = React.useState(false);
  const [pos, setPos] = React.useState({ top: 0, left: 0 });
  const ref = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);
  return (
    <div ref={ref} className="relative">
      <button className="flex h-8 items-center gap-1.5 whitespace-nowrap rounded px-2 text-[12.5px] hover:bg-[#f2f1ef]" onClick={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          setPos({ top: r.bottom, left: Math.min(r.left, window.innerWidth - 270) });
          setOpen((o) => !o);
        }}>
        {icon} {label} <ChevronDown className="size-3.5 text-[#8a8a8a]" />
      </button>
      {open && (
        <div className="fixed z-50 mt-1 w-64 rounded border border-[#e3e1de] bg-white p-1 shadow-lg" style={pos}>
          {note && <p className="px-2 pb-1 pt-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8a8a8a]">{note}</p>}
          {items.map((s) => (
            <button key={s.id} className="flex w-full flex-col items-start rounded px-2 py-1.5 text-left hover:bg-[#f7f6f4]" onClick={() => (onPick(s), setOpen(false))}>
              <span className="text-[13px] font-semibold">{s.label}</span>
              <span className="text-[11.5px] text-[#5c5c5c]">{s.hint}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function ExportMenu({ onExport, slug }: { onExport: (v: Variant) => void; slug: string }) {
  const [open, setOpen] = React.useState(false);
  const ref = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);
  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen((o) => !o)} className="flex h-8 items-center gap-1.5 rounded bg-[#111] px-3 text-[13px] font-semibold text-white">
        <Printer className="size-3.5" /> PDF <ChevronDown className="size-3.5" />
      </button>
      {open && (
        <div className="absolute right-0 z-50 mt-1 w-80 rounded border border-[#e3e1de] bg-white p-1 shadow-lg">
          {VARIANTS.map((v) => (
            <button key={v.id} onClick={() => (onExport(v.id), setOpen(false))} className="flex w-full flex-col items-start rounded px-3 py-2 text-left hover:bg-[#f7f6f4]">
              <span className="text-[13px] font-semibold">{v.label}</span>
              <span className="text-[12px] text-[#5c5c5c]">{v.detail}</span>
            </button>
          ))}
          <div className="mt-1 border-t border-[#e3e1de] px-3 py-2 text-[12px] leading-relaxed text-[#5c5c5c]">
            Opens the print dialog: choose <b>Save as PDF</b>. For the factory&apos;s CMYK file run{" "}
            <code className="rounded bg-[#f2f1ef] px-1">npm run manual:pdf -- {slug}</code>.
          </div>
        </div>
      )}
    </div>
  );
}

function IssuesBar({ issues, total, onGo }: { issues: { line: number; message: string; kind: string }[]; total: number; onGo: (line: number) => void }) {
  const [open, setOpen] = React.useState(true);
  if (!total) return <div className="flex h-8 shrink-0 items-center gap-1.5 border-t border-[#e3e1de] px-3 text-[12px] text-[#2f7d32]"><Check className="size-3.5" /> No problems found</div>;
  return (
    <div className="shrink-0 border-t border-[#e3e1de] bg-[#fffafa]">
      <button onClick={() => setOpen((o) => !o)} className="flex h-8 w-full items-center gap-1.5 px-3 text-[12px] font-semibold text-[#c8102e]">
        <AlertTriangle className="size-3.5" /> {issues.length} in this chapter · {total} in the manual
        <ChevronDown className={cn("ml-auto size-3.5 transition-transform", open && "rotate-180")} />
      </button>
      {open && issues.length > 0 && (
        <ul className="max-h-32 overflow-y-auto px-2 pb-2">
          {issues.map((i, k) => (
            <li key={k}>
              <button onClick={() => onGo(i.line)} className="flex w-full gap-2 rounded px-2 py-1 text-left text-[12.5px] hover:bg-[#fbeef0]">
                <span className="w-12 shrink-0 tabular-nums text-[#8a8a8a]">line {i.line}</span>
                <span>{i.message}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
