"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle, Bold, BookMarked, BookOpen, Check, ChevronDown, Clapperboard, Columns2, Crosshair, Download, FileText, Gem,
  Heading1, Heading2, Image as ImageIcon, Italic, KeyRound, Lightbulb, ListOrdered, Map as MapIcon, MapPin, MessageSquareQuote,
  FolderOpen, History, WandSparkles, Save, Library, Music, PanelLeft, PenLine, Crop, Printer, Plus, RectangleHorizontal, RotateCcw, ScrollText, SeparatorHorizontal, Skull, Star, Swords, Table,
  UserRound, Users, BookOpenText, Undo2, Redo2, Search, Code2, Palette, Sun, Moon, Monitor, Settings, Heading3, AlignJustify, LayoutPanelLeft, LocateFixed, Copy, Eye, PanelLeftOpen, Pencil,
  RefreshCw, Workflow, Play, Globe2, Loader2,
} from "lucide-react";
import { RavenMark } from "@/components/raven-mark";
import { useSagaStyle } from "@/components/style-provider";
import type { StyleId } from "@/lib/styles";
import { cn } from "@/lib/utils";
import { manualDocument, renderManual, slugify } from "@/lib/manual/render";
import { lint } from "@/lib/manual/lint";
import { wordCount } from "@/lib/manual/blocks";
import { flatten, readSections, writeSections, type Section } from "@/lib/manual/sections";
import { addMissingIds, buildModel, slugId } from "@/lib/manual/model";
import { BLOCKS, CREATURES, type Snippet } from "@/lib/manual/snippets";
import { CREDITS_STARTER, SETTINGS_FILE, VARIANTS, type ManualSource, type Variant } from "@/lib/manual/types";
import { themeSummary, type Theme } from "@/lib/manual/themes";
import type { StoreKind } from "@/lib/manual/store";
import { CodeEditor, type CodeEditorHandle, type EditorRefs } from "./code-editor";
import { PagePreview, type PreviewHandle } from "./page-preview";
import { PagesBar, fitZoom } from "./pages-bar";
import { SavePill } from "./save-pill";
import { CHAPTER_SETTINGS_EVENT, ChapterSettingsDialog, SCENE_SETTINGS_EVENT, SceneSettingsDialog, sceneBlock, setCardEnv } from "./block-cards";
import { Outline, SCENE_H1, chapterTitle } from "./outline";
import { SettingsForm, Switch, clearLook, setYamlKey, themeOf, withThemeId } from "./settings-form";
import { SrdPanel } from "./srd-library";
import { SceneMap } from "./scene-map";
import { WorldView } from "./world-view";
import { sceneFlow } from "@/lib/manual/scene-flow";
import { loadIcons, missingIcons } from "@/lib/manual/game-icons";
import { Button, Dialog, IconButton, Kbd, MenuItem, MenuLabel, MenuSwitch, Popover, Segmented, Tip } from "./ui";

type Files = Record<string, string>;
type View = "write" | "split" | "pages" | "map" | "world";
/** The four authoring modes in the top bar. Write covers both writing layouts (writing only, writing and pages). */
type Mode = "write" | "story" | "world" | "book";
const modeOf = (v: View): Mode => (v === "map" ? "story" : v === "pages" ? "book" : v === "world" ? "world" : "write");
type Issue = { file: string; line: number; message: string; kind: "error" | "style" };

const toFiles = (m: ManualSource): Files => ({ [SETTINGS_FILE]: m.settings, ...Object.fromEntries(m.chapters.map((c) => [c.name, c.source])) });
const draftKey = (slug: string) => `sagas-manual-draft:${slug}`;
const VIEW_KEY = "sagas-manual-view";
const MODE_KEY = "sagas-manual-mode";
const PAGES_KEY = "sagas-manual-pages";
const SPLIT_KEY = "sagas-manual-split";
/** The pages pane's share of the writing + pages area, in percent. */
const SPLIT_DEFAULT = 42;
const VARIANT_ICONS: Partial<Record<Variant, React.ReactNode>> = { playtest: <Printer />, print: <Crop /> };
const prefixOf = (n: string) => n.match(/^(\d+)-/)?.[1];

const BLOCK_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  "read-aloud": MessageSquareQuote, tip: Lightbulb, cue: Music, scene: Clapperboard, npc: UserRound, location: MapPin,
  quickstats: Swords, secrets: KeyRound, scale: Users, rewards: Star, item: Gem, spell: WandSparkles, handout: ScrollText, map: MapIcon, sidebar: PanelLeft,
  rule: BookMarked, table: Table, image: ImageIcon, wide: RectangleHorizontal, "column-break": Columns2, "page-break": SeparatorHorizontal,
  evening: ListOrdered,
};
const TOOLBAR_BLOCKS = ["read-aloud", "tip", "cue", "npc", "location", "quickstats", "secrets", "scale", "rewards"];
/** The toolbar: every block in Insert, in groups (boxes of text, cards, page pieces). "statblock" is the blank stat block. */
const TOOLBAR_GROUPS: string[][] = [
  ["read-aloud", "tip", "cue", "sidebar", "rule", "secrets", "rewards", "handout"],
  ["npc", "location", "item", "spell", "statblock", "quickstats", "scale", "map"],
  ["table", "image"],
];
/** As the bar narrows, blocks drop out in this order (last first). All of them stay in the + menu, Insert and "/". */
const TOOLBAR_KEEP = ["read-aloud", "tip", "npc", "statblock", "cue", "location", "sidebar", "table", "secrets", "quickstats", "item", "rule", "handout", "spell", "scale", "map", "rewards", "image"];
const MORE_BLOCKS = ["item", "spell", "handout", "map", "sidebar", "rule"];
const LAYOUT_BLOCKS = ["column-break", "page-break", "table", "image", "evening"];

/** Scene numbers in the titles follow the chapter order. */
const sectionsOf = (f: Files) => readSections(f[SETTINGS_FILE] ?? "", Object.keys(f).filter((k) => k !== SETTINGS_FILE), (n) => f[n] ?? "");
/** The files with manual.yml's sections changed by fn. */
const withSections = (f: Files, fn: (s: Section[]) => Section[]): Files => ({ ...f, [SETTINGS_FILE]: writeSections(f[SETTINGS_FILE] ?? "", fn(sectionsOf(f))) });

function renumberScenes(files: Files): Files {
  let n = 0;
  const out = { ...files };
  for (const name of flatten(sectionsOf(files))) {
    const src = files[name];
    if (!SCENE_H1.test(src)) continue;
    n++;
    const next = src.replace(SCENE_H1, (m) => m.replace(/Scene\s+\d+/i, `Scene ${n}`));
    if (next !== src) out[name] = next;
  }
  return out;
}

function useModKey() {
  const [mod, setMod] = React.useState("Ctrl");
  React.useEffect(() => {
    if (/Mac|iPhone|iPad/.test(navigator.userAgent)) setMod("⌘"); // eslint-disable-line react-hooks/set-state-in-effect
  }, []);
  return mod;
}

export function ManualEditor({ initial, store, manuals, themes }: { initial: ManualSource; store: StoreKind; manuals: { slug: string; title: string }[]; themes: Theme[] }) {
  const slug = initial.slug;
  const mod = useModKey();
  const router = useRouter();
  const [saved, setSaved] = React.useState<Files>(() => toFiles(initial));
  const [files, setFiles] = React.useState<Files>(() => toFiles(initial));
  const [active, setActive] = React.useState<string>(initial.chapters[0]?.name ?? SETTINGS_FILE);
  const [cursorLine, setCursorLineNow] = React.useState(1);
  const cursorTimer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  const setCursorLine = React.useCallback((n: number) => {
    clearTimeout(cursorTimer.current);
    cursorTimer.current = setTimeout(() => setCursorLineNow(n), 120);
  }, []);
  const [view, setView] = React.useState<View>("split");
  /** The writing layout to come back to from another mode (writing only, or writing and pages). */
  const writeLayout = React.useRef<View>("split");
  const [visual, setVisual] = React.useState(true);
  const [sceneOpen, setSceneOpen] = React.useState(false);
  const [chapterOpen, setChapterOpen] = React.useState(false);
  const [srdOpen, setSrdOpen] = React.useState(false);
  const [sidebarOpen, setSidebarOpen] = React.useState(true);
  const [split, setSplit] = React.useState(SPLIT_DEFAULT);
  const [dragging, setDragging] = React.useState(false);
  const writing = React.useRef<HTMLElement>(null);
  const [settingsOpen, setSettingsOpen] = React.useState(false);
  const [historyOpen, setHistoryOpen] = React.useState(false);
  const [zoom, setZoom] = React.useState(0.62);
  // The block being edited is marked on the pages only while the person is working in the editor
  // (typing or clicking there), not after a click on the pages.
  const [marking, setMarking] = React.useState(false);
  const [spread, setSpread] = React.useState(false);
  const [follow, setFollow] = React.useState(true);
  const [autoUpdate, setAutoUpdate] = React.useState(true);
  const [variant, setVariant] = React.useState<Variant>("playtest");
  const [pages, setPages] = React.useState(0);
  const [saving, setSaving] = React.useState<"idle" | "saving" | "done" | "error">("idle");
  const [saveError, setSaveError] = React.useState("");
  const [restored, setRestored] = React.useState(false);
  const editor = React.useRef<CodeEditorHandle>(null);
  const preview = React.useRef<PreviewHandle>(null);
  const previewBox = React.useRef<HTMLDivElement>(null);

  // Bring back unsaved work and the last view from this browser.
  React.useEffect(() => {
    try {
      const v = localStorage.getItem(VIEW_KEY) as View | null;
      if (v === "write" || v === "split" || v === "pages" || v === "map" || v === "world") setView(v); // eslint-disable-line react-hooks/set-state-in-effect
      if (localStorage.getItem(MODE_KEY) === "code") setVisual(false);
      const pv = JSON.parse(localStorage.getItem(PAGES_KEY) ?? "{}") as { spread?: boolean; follow?: boolean; auto?: boolean };
      if (typeof pv.spread === "boolean") setSpread(pv.spread);
      if (typeof pv.follow === "boolean") setFollow(pv.follow);
      if (typeof pv.auto === "boolean") setAutoUpdate(pv.auto);
      const sp = Number(localStorage.getItem(SPLIT_KEY));
      if (sp >= 15 && sp <= 85) setSplit(sp);
      const raw = localStorage.getItem(draftKey(slug));
      if (!raw) return;
      const draft = JSON.parse(raw) as { v?: number; files: Files };
      const next = draft.v === 2 ? draft.files : { ...toFiles(initial), ...draft.files };
      if (JSON.stringify(next) !== JSON.stringify(toFiles(initial))) {
        setFiles(next);
        setRestored(true);
        if (!(active in next)) setActive(Object.keys(next).filter((k) => k !== SETTINGS_FILE).sort()[0] ?? SETTINGS_FILE);
      }
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Typing updates `files` on every key. Everything that scans the whole manual (lint, word count, pickers, the
  // scene flow, the outline, the saved draft) follows `calm` instead: the same files once typing pauses.
  const [calm, setCalm] = React.useState(files);
  React.useEffect(() => {
    const t = setTimeout(() => setCalm(files), 350);
    return () => clearTimeout(t);
  }, [files]);
  const sections = React.useMemo(() => sectionsOf(files), [files]);
  const chapters = React.useMemo(() => flatten(sections), [sections]);
  const changed = React.useMemo(() => Object.keys(files).filter((k) => files[k] !== saved[k]), [files, saved]);
  const removed = React.useMemo(() => Object.keys(saved).filter((k) => !(k in files)), [files, saved]);
  const changes = changed.length + removed.length;

  React.useEffect(() => {
    try {
      if (!changes) localStorage.removeItem(draftKey(slug));
      else localStorage.setItem(draftKey(slug), JSON.stringify({ v: 2, files: calm, at: Date.now() }));
    } catch {}
  }, [changes, calm, slug]);

  React.useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (changes && store !== "read-only") e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [changes, store]);

  const source: ManualSource = React.useMemo(
    () => {
      const settings = files[SETTINGS_FILE] ?? "";
      const themeId = settings.match(/^theme\s*:\s*["']?([a-z0-9-]+)/m)?.[1];
      return { slug, settings, chapters: chapters.map((name) => ({ name, source: files[name] })), theme: themes.find((t) => t.id === themeId) };
    },
    [files, chapters, slug, themes],
  );

  // The pages update once typing pauses (like Overleaf's auto-compile), or only on ⌘Enter / ⌘S when auto-update is off.
  // The old pages stay in view until the new ones are laid out, so nothing flickers.
  const [renderSrc, setRenderSrc] = React.useState(source);
  const refreshPreview = React.useCallback(() => setRenderSrc(source), [source]);
  React.useEffect(() => {
    if (!autoUpdate) return;
    const t = setTimeout(() => setRenderSrc(source), 900);
    return () => clearTimeout(t);
  }, [source, autoUpdate]);
  const stale = renderSrc !== source;
  // Icons outside the built-in set load on demand; render again once they are in.
  const [iconTick, setIconTick] = React.useState(0);
  React.useEffect(() => {
    const need = missingIcons(renderSrc.chapters.map((c) => c.source).join("\n"));
    if (need.length) loadIcons(need).then(() => setIconTick((n) => n + 1));
  }, [renderSrc]);
  const rendered = React.useMemo(() => renderManual(renderSrc), [renderSrc, iconTick]); // eslint-disable-line react-hooks/exhaustive-deps
  const [origin, setOrigin] = React.useState("");
  React.useEffect(() => setOrigin(window.location.origin), []); // eslint-disable-line react-hooks/set-state-in-effect
  const doc = React.useMemo(() => (origin ? manualDocument(rendered, { variant, base: origin, interactive: true }) : ""), [rendered, variant, origin]);

  const issues = React.useMemo(() => {
    const out: Issue[] = [];
    for (const i of rendered.issues) out.push({ ...i, kind: i.kind ?? "error" });
    for (const name of chapters) for (const h of lint(calm[name] ?? "")) out.push({ file: name, line: h.line, message: h.message, kind: "style" });
    return out;
  }, [rendered.issues, calm, chapters]);

  const words = React.useMemo(() => {
    let total = 0;
    for (const n of chapters) total += wordCount(calm[n] ?? "");
    return { total, here: active === SETTINGS_FILE ? 0 : wordCount(calm[active] ?? "") };
  }, [calm, chapters, active]);

  // What the block cards offer in their pickers.
  const pickers = React.useMemo(() => {
    const creatures = new Set(CREATURES.filter((c) => c.id !== "blank").map((c) => c.label));
    const maps = new Set<string>();
    for (const n of chapters) {
      if (!calm[n]) continue;
      for (const m of calm[n].matchAll(/```statblock\n(?:[\s\S]*?\n)?name:\s*(.+)\n/g)) creatures.add(m[1].trim());
      for (const m of calm[n].matchAll(/^map:\s*(.+)$/gm)) maps.add(m[1].trim().replace(/^["']|["']$/g, ""));
    }
    // Scenes the "Leads to" field offers: number, title and id, in book order.
    const scenes: { id: string; label: string }[] = [];
    for (const n of flatten(sectionsOf(calm))) {
      const src = calm[n] ?? "";
      const h = src.match(/^#\s+Scene\s+(\d+)\s*[:.–-]\s*(.+)$/im);
      if (!h) continue;
      const block = src.match(/^```scene\n([\s\S]*?)^```/m)?.[1] ?? "";
      const id = block.match(/^id:\s*["']?([a-z0-9-]+)/m)?.[1] ?? `scene-${slugId(h[2].trim())}`;
      scenes.push({ id, label: `${h[1]}. ${h[2].trim()}` });
    }
    const setting = (k: string) => (calm[SETTINGS_FILE] ?? "").match(new RegExp(`^${k}:\\s*(.+)$`, "m"))?.[1].trim().replace(/^["']|["']$/g, "");
    const table = { players: setting("players"), level: setting("level"), length: setting("length") };
    return { creatures: [...creatures].sort(), maps: [...maps].sort(), slug, scenes, table };
  }, [calm, chapters, slug]);

  React.useEffect(() => setCardEnv(pickers), [pickers]);

  /* ---------- actions ---------- */
  /** Inserts a block where the cursor is. Scene settings are the exception: they live in their own pop-up,
   *  so this adds an empty set under the scene title (if there is none yet) and opens it. */
  /** Opens a chapter's Scene settings, adding an empty set under its title first if it has none. */
  const openSceneSettings = (name: string) => {
    if (name !== active) setActive(name);
    setFiles((f) => {
      const text = f[name] ?? "";
      if (sceneBlock(text)) return f;
      const h = text.match(/^#\s.*$/m);
      const at = h ? (h.index ?? 0) + h[0].length : 0;
      return { ...f, [name]: text.slice(0, at) + "\n\n:::wide\n```scene\n```\n:::" + text.slice(at) };
    });
    setSceneOpen(true);
  };
  /** A chapter's settings: scenes use Scene settings, every other chapter its own pop-up. */
  const openSettings = (name: string) => {
    if (SCENE_H1.test(files[name] ?? "")) return openSceneSettings(name);
    if (name !== active) setActive(name);
    setChapterOpen(true);
  };
  const insertBlock = (sn: Snippet) => (sn.id === "scene" ? openSceneSettings(active) : editor.current?.insert(sn.text));
  const activeRef = React.useRef(active);
  const openSceneRef = React.useRef(openSceneSettings);
  React.useEffect(() => {
    activeRef.current = active;
    openSceneRef.current = openSceneSettings;
  });
  React.useEffect(() => {
    const on = () => openSceneRef.current(activeRef.current);
    const onChapter = () => setChapterOpen(true);
    window.addEventListener(SCENE_SETTINGS_EVENT, on);
    window.addEventListener(CHAPTER_SETTINGS_EVENT, onChapter);
    return () => {
      window.removeEventListener(SCENE_SETTINGS_EVENT, on);
      window.removeEventListener(CHAPTER_SETTINGS_EVENT, onChapter);
    };
  }, []);


  const save = React.useCallback(async () => {
    if (!changes || store === "read-only") return;
    setSaving("saving");
    setSaveError("");
    // Blocks without an id get one now, so links and exports never break when a name changes.
    const fixes = addMissingIds(chapters.map((name) => ({ name, source: files[name] })));
    const snapshot = { ...files, ...fixes };
    if (Object.keys(fixes).length) setFiles((f) => ({ ...f, ...fixes }));
    const toWrite = Object.keys(snapshot).filter((k) => snapshot[k] !== saved[k]);
    try {
      const post = async (body: object) => {
        const res = await fetch(`/api/manual/${slug}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || `Save failed (${res.status})`);
      };
      // New text first, removals last, so a failed save never loses a chapter.
      for (const file of toWrite) {
        await post({ file, source: snapshot[file] });
        setSaved((s) => ({ ...s, [file]: snapshot[file] }));
      }
      for (const file of removed) {
        await post({ file, delete: true });
        setSaved((s) => {
          const n = { ...s };
          delete n[file];
          return n;
        });
      }
      setSaving("done");
      setRestored(false);
      setTimeout(() => setSaving("idle"), 1800);
    } catch (e) {
      setSaving("error");
      setSaveError((e as Error).message);
    }
  }, [changes, chapters, removed, files, saved, slug, store]);

  // Autosave, like Google Docs: a short pause after the last edit. Each save is one commit on GitHub,
  // so the pause is long enough to group a burst of typing. A draft restored from an earlier visit
  // waits for a click, so it is never saved by surprise.
  React.useEffect(() => {
    if (!changes || store === "read-only" || restored || saving === "saving" || saving === "error") return;
    const t = setTimeout(save, store === "github" ? 15000 : 3000);
    return () => clearTimeout(t);
  }, [changes, store, restored, saving, save]);

  // Ctrl/⌘ S works anywhere on the page, not only in the text.
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === ",") {
        e.preventDefault();
        setSettingsOpen(true);
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
        e.preventDefault();
        e.stopPropagation();
        refreshPreview();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        save();
        refreshPreview();
      }
    };
    // Capture, so ⌘Enter reaches us before the text editor handles Enter.
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [save, refreshPreview]);

  const discard = () => {
    setFiles(saved);
    setRestored(false);
    if (!(active in saved)) setActive(initial.chapters[0]?.name ?? SETTINGS_FILE);
  };

  // Export: the PDF is made in Chrome on the server and downloaded, so it is the same file in every browser
  // (Safari's print dialog dropped the paper and pictures unless "Print backgrounds" was ticked).
  /** Makes the PDF in Chrome on the server, then opens it in a new tab once it is ready. A browser that blocks the
   *  late tab (Safari does after a long wait) gets a "ready" box whose button opens it instead. */
  const [exporting, setExporting] = React.useState<Variant | null>(null);
  const [exportError, setExportError] = React.useState("");
  const [readyPdf, setReadyPdf] = React.useState<{ url: string; name: string } | null>(null);
  const exportPdf = async (v: Variant) => {
    if (exporting) return;
    setExporting(v);
    try {
      const html = manualDocument(renderManual(source), { variant: v, base: window.location.origin });
      const name = `${slug}-${v}`;
      const res = await fetch(`/api/manual/${slug}/pdf`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ html, name }) });
      if (!res.ok) throw new Error("Could not make the PDF. Try again in a minute.");
      const url = URL.createObjectURL(new File([await res.blob()], `${name}.pdf`, { type: "application/pdf" }));
      if (!window.open(url, "_blank")) setReadyPdf({ url, name });
    } catch (err) {
      setExportError((err as Error).message);
    } finally {
      setExporting(null);
    }
  };

  /** File › Make a copy: every file, as it is now, under a new slug. */
  const makeCopy = async () => {
    const taken = new Set(manuals.map((m) => m.slug));
    let to = `${slug}-copy`;
    for (let i = 2; taken.has(to); i++) to = `${slug}-copy-${i}`;
    const title = `Copy of ${rendered.settings.title}`;
    const all = { ...files, [SETTINGS_FILE]: setTitle(files[SETTINGS_FILE] ?? "", title) };
    try {
      for (const [file, source] of Object.entries(all)) {
        const res = await fetch(`/api/manual/${to}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ file, source }) });
        if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? "Could not make the copy.");
      }
      router.push(`/manual/${to}`);
    } catch (err) {
      setSaveError((err as Error).message);
      setSaving("error");
    }
  };

  const [renamingTitle, setRenamingTitle] = React.useState(false);
  const renameManual = (t: string) => {
    setRenamingTitle(false);
    if (t.trim() && t.trim() !== rendered.settings.title) setFiles((f) => ({ ...f, [SETTINGS_FILE]: setTitle(f[SETTINGS_FILE] ?? "", t.trim()) }));
  };

  const downloadFile = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([files[active] ?? ""], { type: "text/plain" }));
    a.download = active;
    a.click();
  };

  const headingIdAbove = (file: string, line: number) => {
    const lines = (files[file] ?? "").split("\n").slice(0, line);
    for (let i = lines.length - 1; i >= 0; i--) {
      const m = lines[i].match(/^#{1,3}\s+(.+)$/);
      if (m) return slugify(m[1].replace(/[*_`]/g, ""));
    }
  };

  const open = (name: string) => {
    setActive(name);
    setTimeout(() => preview.current?.scrollToFile(name), 0);
  };

  const openAt = React.useCallback((file: string, line: number) => {
    setActive(file);
    setTimeout(() => editor.current?.goToLine(line), 30);
  }, []);

  const onSourceClick = React.useCallback(
    (file: string, line: number) => {
      if (!(file in files)) return;
      // A click on a scene's facts or art opens its settings.
      const fence = /^```\s*scene\s*$/m.exec(files[file]);
      if (fence && files[file].slice(0, fence.index).split("\n").length === line) return openSceneRef.current(file);
      setMarking(false);
      setView((v) => (v === "pages" || v === "map" || v === "world" ? writeLayout.current : v));
      openAt(file, line);
    },
    [files, openAt],
  );

  // One focus for every mode: the scene you are on. Writing follows the chapter you are in; Story and World set it
  // when you select a scene. The address bar carries mode and scene, so a reload or a shared link opens the same place.
  const calmSource = React.useMemo(() => ({ ...source, settings: calm[SETTINGS_FILE] ?? "", chapters: chapters.map((name) => ({ name, source: calm[name] ?? "" })) }), [calm]); // eslint-disable-line react-hooks/exhaustive-deps
  const entities = React.useMemo(() => buildModel(calmSource).entities, [calmSource]);
  const flow = React.useMemo(() => sceneFlow(entities), [entities]);
  // What Code mode suggests for [[links]], leads-to, map and stats.
  const editorRefs = React.useMemo<EditorRefs>(() => {
    const of = (k: string) => entities.filter((e) => e.kind === k);
    const creatures = [...of("creature").map((e) => e.name), ...CREATURES.filter((c) => c.id !== "blank").map((c) => c.label)];
    return {
      ids: entities.map((e) => ({ id: e.id, label: e.name, kind: e.kind })),
      scenes: of("scene").map((e) => e.id),
      maps: of("map").map((e) => (e.data.number ? `Map ${e.data.number} · ${e.name}` : e.name)),
      creatures: [...new Set(creatures)],
    };
  }, [entities]);
  const [focus, setFocus] = React.useState<string | null>(null);
  React.useEffect(() => {
    if (view === "write" || view === "split") writeLayout.current = view;
  }, [view]);
  React.useEffect(() => {
    if (view !== "write" && view !== "split") return;
    const sc = flow.scenes.find((s) => s.file === active);
    if (sc) setFocus(sc.id); // eslint-disable-line react-hooks/set-state-in-effect
  }, [active, view, flow]);
  // Read once on arrival (after the view saved in this browser), then keep the address bar in step.
  const [urlReady, setUrlReady] = React.useState(false);
  React.useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const sc = flow.scenes.find((s) => s.id === q.get("scene"));
    if (sc) {
      setFocus(sc.id); // eslint-disable-line react-hooks/set-state-in-effect
      openAt(sc.file, sc.line);
    }
    const m = q.get("mode");
    if (m === "story") setView("map");
    else if (m === "book") setView("pages");
    else if (m === "world") setView("world");
    else if (m === "write") setView((v) => (v === "write" || v === "split" ? v : "split"));
    setUrlReady(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  React.useEffect(() => {
    if (!urlReady) return;
    const q = new URLSearchParams(window.location.search);
    q.set("mode", modeOf(view));
    if (focus) q.set("scene", focus);
    else q.delete("scene");
    const url = `${window.location.pathname}?${q}`;
    if (url !== window.location.pathname + window.location.search) window.history.replaceState(window.history.state, "", url);
  }, [view, focus, urlReady]);
  const goMode = (m: Mode) => {
    const sc = flow.scenes.find((s) => s.id === focus);
    if (m === "write") {
      setView(writeLayout.current);
      if (sc) openAt(sc.file, sc.line);
    }
    if (m === "story") setView("map");
    if (m === "world") setView("world");
    if (m === "book") {
      setView("pages");
      if (sc) setTimeout(() => preview.current?.scrollToFile(sc.file), 250);
    }
  };
  const playHref = (id?: string | null) => `/manual/${slug}/play${id ? `?scene=${encodeURIComponent(id)}` : ""}`;

  const renameChapter = (name: string, title: string) => {
    const src = files[name];
    const next = /^#\s+.+$/m.test(src) ? src.replace(/^#\s+.+$/m, `# ${title}`) : `# ${title}\n\n${src}`;
    let file = `${prefixOf(name) ?? "50"}-${slugify(title.replace(/^Scene\s+\d+\s*[:.–-]\s*/i, "")) || "chapter"}.md`;
    if (file !== name && file in files) file = file.replace(/\.md$/, "-2.md");
    setFiles((f) => {
      const n = withSections(f, (secs) => secs.map((x) => ({ ...x, chapters: x.chapters.map((c) => (c === name ? file : c)) })));
      delete n[name];
      n[file] = next;
      return renumberScenes(n);
    });
    if (active === name) setActive(file);
  };

  /** Put a chapter into section `to` at position `at` (end when left out). */
  const moveChapterTo = (name: string, to: number, at?: number) =>
    setFiles((f) =>
      renumberScenes(
        withSections(f, (secs) => {
          const out = secs.map((x) => ({ ...x, chapters: [...x.chapters] }));
          const from = out.findIndex((x) => x.chapters.includes(name));
          const was = from >= 0 ? out[from].chapters.indexOf(name) : -1;
          if (from >= 0) out[from].chapters.splice(was, 1);
          let pos = at ?? out[to].chapters.length;
          if (from === to && at !== undefined && was < at) pos--;
          out[to].chapters.splice(Math.max(0, Math.min(pos, out[to].chapters.length)), 0, name);
          return out;
        }),
      ),
    );

  /** One step up or down; at the edge of a section it moves into the next one. */
  const moveChapter = (name: string, dir: -1 | 1) => {
    const si = sections.findIndex((x) => x.chapters.includes(name));
    if (si < 0) return;
    const ci = sections[si].chapters.indexOf(name);
    const n = ci + dir;
    if (n >= 0 && n < sections[si].chapters.length) moveChapterTo(name, si, dir > 0 ? n + 1 : n);
    else if (sections[si + dir]) moveChapterTo(name, si + dir, dir > 0 ? 0 : undefined);
  };

  const editSections = (fn: (s: Section[]) => Section[]) => setFiles((f) => renumberScenes(withSections(f, fn)));

  const deleteChapter = (name: string) => {
    const i = chapters.indexOf(name);
    setFiles((f) => {
      const n = withSections(f, (secs) => secs.map((x) => ({ ...x, chapters: x.chapters.filter((c) => c !== name) })));
      delete n[name];
      return renumberScenes(n);
    });
    if (active === name) setActive(chapters[i + 1] ?? chapters[i - 1] ?? SETTINGS_FILE);
  };

  /** A copy right below the original, titled "… (copy)". */
  const duplicateChapter = (name: string) => {
    let copy = name.replace(/\.md$/, "-copy.md");
    for (let i = 2; copy in files; i++) copy = name.replace(/\.md$/, `-copy-${i}.md`);
    // Ids must stay unique: drop them and let the next save give the copy new ones.
    const body = (files[name] ?? "").replace(/^(#\s+.+)$/m, "$1 (copy)").replace(/^id:.*\n/gm, "");
    setFiles((f) =>
      renumberScenes({
        ...withSections(f, (secs) => secs.map((x) => (x.chapters.includes(name) ? { ...x, chapters: x.chapters.flatMap((c) => (c === name ? [c, copy] : [c])) } : x))),
        [copy]: body,
      }),
    );
    setActive(copy);
  };

  const addChapter = (title: string, kind: "scene" | "chapter", section: number) => {
    const nums = chapters.map((k) => parseInt(k, 10)).filter((n) => !isNaN(n) && n < 90);
    const next = String((nums.length ? Math.max(...nums) : 0) + 1).padStart(2, "0");
    let name = `${next}-${slugify(title) || "chapter"}.md`;
    if (name in files) name = name.replace(/\.md$/, "-2.md");
    const n = chapters.filter((k) => SCENE_H1.test(files[k])).length + 1;
    const body =
      kind === "scene"
        ? `# Scene ${n}: ${title}\n\n:::wide\n\`\`\`scene\ntime: 30 min\ntype: Social\nmap: Map 1 · Name\nsoundtrack: Scene name\n\`\`\`\n:::\n\n:::read-aloud\nDescribe what the characters see, hear and smell.\n:::\n`
        : `# ${title}\n\nStart writing here.\n`;
    setFiles((f) => {
      const n = withSections(f, (secs) => secs.map((x, i) => (i === section ? { ...x, chapters: [...x.chapters, name] } : x)));
      return renumberScenes({ ...n, [name]: body });
    });
    setActive(name);
    setTimeout(() => preview.current?.scrollToFile(name), 900);
  };

  // Every manual has a Credits & licence page (back of the title page). Made on first open if missing.
  const addCredits = () => {
    const name = "99-credits.md" in files ? "99-credits-2.md" : "99-credits.md";
    setFiles((f) => {
      const n = withSections(f, (secs) => secs.map((x, i) => (i === secs.length - 1 ? { ...x, chapters: [...x.chapters, name] } : x)));
      return { ...n, [name]: CREDITS_STARTER };
    });
    setActive(name);
  };

  /* ---------- pages: fit, follow the cursor ---------- */

  const fit = React.useCallback(() => {
    const w = previewBox.current?.clientWidth;
    if (!w) return;
    setZoom(fitZoom(w, spread));
  }, [spread]);

  const pagesPrefsLoaded = React.useRef(false);
  React.useEffect(() => {
    // Skip the first run so the defaults don't overwrite what was saved before it loads.
    if (!pagesPrefsLoaded.current) {
      pagesPrefsLoaded.current = true;
      return;
    }
    try {
      localStorage.setItem(PAGES_KEY, JSON.stringify({ spread, follow, auto: autoUpdate }));
    } catch {}
  }, [spread, follow, autoUpdate]);

  React.useEffect(() => {
    try {
      localStorage.setItem(VIEW_KEY, view);
    } catch {}
    const t = setTimeout(fit, 0);
    return () => clearTimeout(t);
  }, [view, spread, fit]);

  // Refit whenever the pages pane changes size (dragging the divider, window resize).
  React.useEffect(() => {
    const el = previewBox.current;
    if (!el) return;
    const ro = new ResizeObserver(() => fit());
    ro.observe(el);
    return () => ro.disconnect();
  }, [fit, view]);

  React.useEffect(() => {
    if (active === SETTINGS_FILE || view === "write") return;
    const t = setTimeout(() => preview.current?.highlight(active, marking ? cursorLine : -1, marking && follow), 140);
    return () => clearTimeout(t);
  }, [active, cursorLine, follow, view, doc, marking]);

  const issueCount = (name: string) => issues.filter((i) => i.file === name).length;
  // Light or dark builder: the Sagas style's day/night pair (shared with the website in this browser).
  const [appearance, setAppearance] = useAppearance();

  const setMode = (v: boolean) => {
    setVisual(v);
    try {
      localStorage.setItem(MODE_KEY, v ? "visual" : "code");
    } catch {}
  };
  const showEditor = view === "write" || view === "split";
  const showPages = view === "split" || view === "pages";
  // The title page uses the same Visual / Code switch as the chapters: Visual is the form, Code the manual.yml text.
  const settingsForm = active === SETTINGS_FILE && visual;

  return (
    <div className="flex h-dvh flex-col bg-background font-sans text-foreground">
      {/* App bar: the manual, its menus and document actions (like Docs and Overleaf) */}
      <header className="relative z-30 flex h-11 shrink-0 items-center gap-1 border-b border-border px-2.5">
        <Tip label="All manuals">
          <Link href="/manual" className="flex size-8 items-center justify-center rounded-lg hover:bg-muted" aria-label="All manuals">
            <RavenMark className="size-5 text-primary" />
          </Link>
        </Tip>
        {renamingTitle ? (
          <input
            autoFocus
            defaultValue={rendered.settings.title}
            aria-label="Manual name"
            onFocus={(e) => e.currentTarget.select()}
            onBlur={(e) => renameManual(e.currentTarget.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") e.currentTarget.blur();
              if (e.key === "Escape") setRenamingTitle(false);
            }}
            className="h-8 w-[200px] rounded-lg border border-ring bg-background px-2 text-[14px] font-medium outline-none"
          />
        ) : (
        <Popover
          width={280}
          trigger={({ toggle, open }) => (
            <button type="button" onClick={toggle} aria-expanded={open} className="flex h-8 min-w-0 items-center gap-1.5 rounded-lg px-2 hover:bg-muted aria-expanded:bg-muted">
              <span className="max-w-[180px] truncate text-[14px] font-medium">{rendered.settings.title}</span>
              <ChevronDown className="size-3.5 shrink-0 text-muted-foreground" />
            </button>
          )}
        >
          {() => (
            <>
              <MenuLabel>Manuals</MenuLabel>
              {manuals.map((m) => (
                <MenuItem key={m.slug} icon={m.slug === slug ? <Check /> : <BookOpenText />} label={m.title} onClick={() => m.slug !== slug && router.push(`/manual/${m.slug}`)} />
              ))}
              <div className="my-1 h-px bg-border" />
              <MenuItem icon={<BookOpen />} label="All manuals" onClick={() => router.push("/manual")} />
            </>
          )}
        </Popover>
        )}
        <SavePill store={store} changes={changes} saving={saving} error={saveError} restored={restored} onSave={save} />
        <span className="mx-1 h-5 w-px shrink-0 bg-border" />
        <nav aria-label="Menus" className="flex items-center">
          <AppMenu label="File" width={260}>
          {(close) => {
              const go = (fn: () => void) => () => (close(), fn());
              return (
                <>
                  <MenuItem icon={<Plus />} label="New manual" onClick={go(() => router.push("/manual?new=1"))} />
                  <MenuItem icon={<FolderOpen />} label="Open" onClick={go(() => router.push("/manual"))} />
                  {store !== "read-only" && <MenuItem icon={<Copy />} label="Make a copy" onClick={go(makeCopy)} />}
                  <div className="-mx-1 my-1 h-px bg-border" />
                  <MenuLabel>Download PDF</MenuLabel>
                  {VARIANTS.map((v) => (
                    <MenuItem key={v.id} icon={VARIANT_ICONS[v.id]} label={v.label} hint={v.short} onClick={go(() => exportPdf(v.id))} />
                  ))}
                  <div className="-mx-1 my-1 h-px bg-border" />
                  <MenuItem icon={<Pencil />} label="Rename" onClick={go(() => setRenamingTitle(true))} />
                  {changes > 0 && store !== "read-only" && <MenuItem icon={<Save />} label="Save now" kbd={`${mod} S`} onClick={go(save)} />}
                  {changes > 0 && <MenuItem icon={<RotateCcw />} label="Undo all unsaved changes" onClick={go(discard)} />}
                  <div className="-mx-1 my-1 h-px bg-border" />
                  <MenuItem icon={<History />} label="Version history" onClick={go(() => setHistoryOpen(true))} />
                  <div className="-mx-1 my-1 h-px bg-border" />
                  <MenuItem icon={<Settings />} label="Settings" hint="Light or dark, Visual or Code" kbd={`${mod} ,`} onClick={go(() => setSettingsOpen(true))} />
                  <MenuItem icon={<BookMarked />} label="Covers & title page" onClick={go(() => open(SETTINGS_FILE))} />
                  <MenuItem icon={<Eye />} label="Print preview" onClick={go(() => setView("pages"))} />
                </>
              );
            }}
          </AppMenu>
          <AppMenu label="Style" width={300}>
            {(close) => {
              const value = files[SETTINGS_FILE] ?? "";
              const setSettings = (v: string) => setFiles((f) => ({ ...f, [SETTINGS_FILE]: v }));
              const { current, overrides } = themeOf(value);
              const theme = themes.find((t) => t.id === current);
              const has = (k: string) => new RegExp(`^${k}\\s*:`, "m").test(value);
              const off = (k: string) => new RegExp(`^${k}\\s*:\\s*false\\s*$`, "m").test(value);
              return (
                <>
                  <MenuLabel>Theme</MenuLabel>
                  <div className="max-h-[40vh] overflow-y-auto">
                    {themes.map((t) => (
                      <MenuItem key={t.id} icon={<Palette />} label={t.name} hint={themeSummary(t)} check={t.id === current} onClick={() => (close(), t.id !== current && setSettings(withThemeId(value, t.id)))} />
                    ))}
                  </div>
                  <div className="-mx-1 my-1 h-px bg-border" />
                  <MenuItem
                    icon={<Pencil />}
                    label={theme ? `Edit ${theme.name}` : "Edit themes"}
                    hint="Colours, fonts, lines and boxes"
                    onClick={() => (close(), router.push(`/manual/themes?${theme ? `theme=${theme.id}&` : ""}from=${slug}`))}
                  />
                  {overrides.length > 0 && (
                    <MenuItem icon={<RotateCcw />} label="Use only the theme" hint={`This manual sets its own ${overrides.join(", ")}`} onClick={() => (close(), setSettings(clearLook(value)))} />
                  )}
                  <div className="-mx-1 my-1 h-px bg-border" />
                  <MenuLabel>This manual</MenuLabel>
                  {has("cover") && (
                    <MenuSwitch icon={<BookMarked />} label="Title on the cover image" hint="Off when the box art already shows it" checked={!off("coverText")} onChange={(on) => setSettings(setYamlKey(value, "coverText", on ? "" : false))} />
                  )}
                  <MenuSwitch icon={<Crop />} label="Bleed and crop marks" hint="Show the pages as the printer's file" checked={variant === "print"} onChange={(on) => setVariant(on ? "print" : "playtest")} />
                </>
              );
            }}
          </AppMenu>
          <AppMenu label="Edit" width={230}>
            {(close) => (
              <>
                <MenuItem icon={<Undo2 />} label="Undo" kbd={`${mod} Z`} disabled={!showEditor} onClick={() => (close(), editor.current?.undo())} />
                <MenuItem icon={<Redo2 />} label="Redo" kbd={`${mod} ⇧ Z`} disabled={!showEditor} onClick={() => (close(), editor.current?.redo())} />
                <div className="-mx-1 my-1 h-px bg-border" />
                <MenuItem icon={<Search />} label="Find and replace" kbd={`${mod} F`} disabled={!showEditor} onClick={() => (close(), editor.current?.find())} />
                {changes > 0 && (
                  <>
                    <div className="-mx-1 my-1 h-px bg-border" />
                    <MenuItem icon={<RotateCcw />} label="Undo all unsaved changes" onClick={() => (close(), discard())} />
                  </>
                )}
              </>
            )}
          </AppMenu>
          <AppMenu label="Insert" width={300}>
            {(close) => <InsertItems close={close} onInsert={insertBlock} onSrd={() => setSrdOpen(true)} />}
          </AppMenu>
          <AppMenu label="Format" width={260}>
            {(close) => {
              const go = (fn: () => void) => () => (close(), fn());
              const off = !showEditor || active === SETTINGS_FILE;
              return (
                <>
                  <MenuItem icon={<Bold />} label="Bold" kbd={`${mod} B`} disabled={off} onClick={go(() => editor.current?.wrap("**", "**"))} />
                  <MenuItem icon={<Italic />} label="Italic" kbd={`${mod} I`} disabled={off} onClick={go(() => editor.current?.wrap("*", "*"))} />
                  <div className="-mx-1 my-1 h-px bg-border" />
                  <MenuItem icon={<Heading1 />} label="Chapter title" hint="Starts a new page" disabled={off} onClick={go(() => editor.current?.wrap("# ", ""))} />
                  <MenuItem icon={<Heading2 />} label="Section heading" hint="Shows in the contents" disabled={off} onClick={go(() => editor.current?.wrap("## ", ""))} />
                  <MenuItem icon={<Heading3 />} label="Small heading" disabled={off} onClick={go(() => editor.current?.wrap("### ", ""))} />
                  <div className="-mx-1 my-1 h-px bg-border" />
                  <MenuLabel>Columns</MenuLabel>
                  <MenuItem icon={<RectangleHorizontal />} label="Full width" hint="The selected block spans both columns" disabled={off} onClick={go(() => editor.current?.wrapLines(":::wide", ":::"))} />
                  <MenuItem icon={<AlignJustify />} label="One column chapter" hint="Whole chapter in one column (credits, legal)" disabled={off} onClick={go(() => editor.current?.insert("[one column]"))} />
                </>
              );
            }}
          </AppMenu>
          <AppMenu label="View" width={240}>
            {(close) => {
              const row = (icon: React.ReactNode, label: string, on: boolean, act: () => void) => <MenuItem icon={icon} label={label} check={on} onClick={() => (act(), close())} />;
              return (
                <>
                  <MenuLabel>Show</MenuLabel>
                  {row(<PenLine />, "Writing only", view === "write", () => setView("write"))}
                  {row(<Columns2 />, "Writing and pages", view === "split", () => setView("split"))}
                  {row(<FileText />, "Pages only", view === "pages", () => setView("pages"))}
                  {row(<Workflow />, "Story", view === "map", () => setView("map"))}
                  {row(<Globe2 />, "World", view === "world", () => setView("world"))}
                  <div className="-mx-1 my-1 h-px bg-border" />
                  <MenuLabel>Panels</MenuLabel>
                  {row(<PanelLeft />, "Chapter list", sidebarOpen, () => setSidebarOpen((o) => !o))}
                  {row(<Library />, "SRD reference", srdOpen, () => setSrdOpen((o) => !o))}
                  <div className="-mx-1 my-1 h-px bg-border" />
                  {row(<Code2 />, "Show the plain text (Code)", !visual, () => setMode(!visual))}
                  <div className="-mx-1 my-1 h-px bg-border" />
                  <MenuLabel>Pages</MenuLabel>
                  {row(<BookOpen />, "Two-page spreads", spread, () => setSpread((x) => !x))}
                  {row(<LocateFixed />, "Follow the cursor", follow, () => setFollow((f) => !f))}
                  {row(<Crop />, "Show bleed and crop marks", variant === "print", () => setVariant((v) => (v === "print" ? "playtest" : "print")))}
                </>
              );
            }}
          </AppMenu>
          <AppMenu label="Help" width={250}>
            {(close) => <HelpItems mod={mod} close={close} />}
          </AppMenu>
        </nav>

        {/* The four modes: every one shows the same manual and keeps the scene you are on. */}
        <nav aria-label="Modes" className="pointer-events-none absolute inset-y-0 left-1/2 hidden -translate-x-1/2 items-stretch xl:flex">
          {(
            [
              ["write", "Write", PenLine],
              ["story", "Story", Workflow],
              ["world", "World", Globe2],
              ["book", "Book", BookOpen],
            ] as const
          ).map(([m, label, Icon]) => {
            const on = modeOf(view) === m;
            return (
              <button
                key={m}
                type="button"
                onClick={() => goMode(m)}
                aria-current={on ? "page" : undefined}
                className={cn(
                  "pointer-events-auto relative flex items-center gap-1.5 px-3.5 font-display text-[13px] font-semibold uppercase tracking-[0.1em] transition-colors",
                  on ? "text-foreground" : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Icon className="size-4" /> {label}
                {on && <span className="absolute inset-x-3 bottom-0 h-[2px] bg-primary" />}
              </button>
            );
          })}
        </nav>

        <div className="ml-auto flex shrink-0 items-center gap-1">
          <Popover
            align="end"
            width={240}
            trigger={({ toggle, open }) => (
              <Button onClick={toggle} aria-expanded={open}>
                <LayoutPanelLeft /> Layout <ChevronDown className="-mr-1 opacity-60" />
              </Button>
            )}
          >
            {(close) => {
              const row = (icon: React.ReactNode, label: string, on: boolean, act: () => void) => <MenuItem icon={icon} label={label} check={on} onClick={() => (act(), close())} />;
              return (
                <>
                  <MenuLabel>Show</MenuLabel>
                  {row(<PenLine />, "Writing only", view === "write", () => setView("write"))}
                  {row(<Columns2 />, "Writing and pages", view === "split", () => setView("split"))}
                  {row(<FileText />, "Pages only", view === "pages", () => setView("pages"))}
                  {row(<Workflow />, "Story", view === "map", () => setView("map"))}
                  {row(<Globe2 />, "World", view === "world", () => setView("world"))}
                  <div className="-mx-1 my-1 h-px bg-border" />
                  <MenuLabel>Panels</MenuLabel>
                  {row(<PanelLeft />, "Chapter list", sidebarOpen, () => setSidebarOpen((o) => !o))}
                  {row(<Library />, "SRD reference", srdOpen, () => setSrdOpen((o) => !o))}
                </>
              );
            }}
          </Popover>
          {store === "read-only" && (
            <Tip label="Saving is off here. Download this file instead.">
              <Button onClick={downloadFile}>
                <Download /> Download file
              </Button>
            </Tip>
          )}
          <Popover
            align="end"
            width={240}
            trigger={({ toggle, open }) => (
              <Button onClick={toggle} aria-expanded={open} disabled={!!exporting}>
                {exporting ? <><Loader2 className="animate-spin" /> Making PDF…</> : <><Download /> Export <ChevronDown className="-mr-1 opacity-60" /></>}
              </Button>
            )}
          >
            {(close) => (
              <>
                <MenuLabel>Open as PDF</MenuLabel>
                {VARIANTS.map((v) => (
                  <MenuItem key={v.id} icon={VARIANT_ICONS[v.id]} label={v.label} hint={v.short} onClick={() => (close(), exportPdf(v.id))} />
                ))}
                <p className="px-2 pb-1 pt-1.5 text-[11.5px] text-muted-foreground">Opens in a new tab when it is ready, up to a minute for a long manual.</p>
              </>
            )}
          </Popover>
          <Dialog open={!!exportError} title="Couldn't make the PDF" onClose={() => setExportError("")} width={420} footer={<Button variant="primary" onClick={() => setExportError("")}>OK</Button>}>
            <p className="text-[13.5px]">{exportError}</p>
          </Dialog>
          <Dialog
            open={!!readyPdf}
            title="Your PDF is ready"
            onClose={() => setReadyPdf(null)}
            width={380}
            footer={
              <>
                <Button onClick={() => setReadyPdf(null)}>Close</Button>
                <Button variant="primary" onClick={() => (window.open(readyPdf!.url, "_blank"), setReadyPdf(null))}>
                  Open PDF
                </Button>
              </>
            }
          >
            <p className="text-[13.5px]">{readyPdf?.name}.pdf</p>
          </Dialog>
          <Tip label={focus ? "Run the game from this scene" : "Run the game"}>
            <Link
              href={playHref(focus)}
              className="ml-1 inline-flex h-8 items-center gap-1.5 rounded-[2px] bg-primary px-3.5 font-display text-[13px] font-bold uppercase tracking-[0.1em] text-primary-foreground hover:bg-primary/90"
            >
              <Play className="size-3.5 fill-current" /> Play
            </Link>
          </Tip>
        </div>
      </header>

      {/* Editing toolbar: only what changes the text */}
      {showEditor && active === SETTINGS_FILE && (
        <div className="relative z-20 flex h-10 shrink-0 items-center gap-0.5 border-b border-border bg-muted/40 px-2">
          <Segmented
            value={visual ? "visual" : "code"}
            onChange={(v) => setMode(v === "visual")}
            options={[
              { id: "visual", label: "Visual", tip: "The covers and title page as a form" },
              { id: "code", label: "Code", tip: "The plain text (manual.yml)" },
            ]}
          />
        </div>
      )}
      {showEditor && active !== SETTINGS_FILE && (
        <div className="relative z-20 flex h-10 shrink-0 items-center gap-0.5 border-b border-border bg-muted/40 px-2">
          <IconButton label="Undo" shortcut={`${mod} Z`} onClick={() => editor.current?.undo()}>
            <Undo2 />
          </IconButton>
          <IconButton label="Redo" shortcut={`${mod} ⇧ Z`} onClick={() => editor.current?.redo()}>
            <Redo2 />
          </IconButton>
          <span className="mx-1 h-5 w-px shrink-0 bg-border" />
          <Toolbar
            mod={mod}
            visual={visual}
            onVisual={setMode}
            onInsert={insertBlock}
            onWrap={(x, y) => editor.current?.wrap(x, y)}
            onSrd={() => setSrdOpen(true)}
          />
          <IconButton label="Find and replace" shortcut={`${mod} F`} onClick={() => editor.current?.find()}>
            <Search />
          </IconButton>
        </div>
      )}


      <div className="relative flex min-h-0 flex-1">
        {!sidebarOpen && (
          <div className="hidden shrink-0 flex-col items-center border-r border-border bg-muted/50 px-1.5 pt-1.5 lg:flex">
            <Tip label="Show chapter list" side="right">
              <button type="button" aria-label="Show chapter list" onClick={() => setSidebarOpen(true)} className="inline-flex size-7 items-center justify-center rounded-md text-muted-foreground hover:bg-foreground/10 hover:text-foreground">
                <PanelLeftOpen className="size-4" />
              </button>
            </Tip>
          </div>
        )}
        <div className={cn("hidden w-[248px] shrink-0 lg:flex-col", sidebarOpen && "lg:flex")}>
          <Outline
            files={calm}
            chapters={chapters}
            sections={sections}
            onSections={editSections}
            onMoveTo={moveChapterTo}
            active={active}
            cursorLine={cursorLine}
            dirty={(n) => files[n] !== saved[n]}
            issueCount={issueCount}
            onOpen={open}
            onGoToLine={(n, line) => {
              openAt(n, line);
              setTimeout(() => preview.current?.scrollToFile(n, headingIdAbove(n, line)), 40);
            }}
            onRename={renameChapter}
            onSettings={openSettings}
            onMove={moveChapter}
            onDelete={deleteChapter}
            onDuplicate={duplicateChapter}
            onAdd={addChapter}
            onAddCredits={addCredits}
            onCollapse={() => setSidebarOpen(false)}
          />
        </div>

        {view === "map" && (
          <section className="flex min-w-0 flex-1 flex-col">
            <SceneMap
              source={source}
              focus={focus}
              onFocus={setFocus}
              onOpen={(file, line) => (setView(writeLayout.current), openAt(file, line))}
              onPage={(file) => (setView("pages"), setTimeout(() => preview.current?.scrollToFile(file), 250))}
              playHref={playHref}
              onEdit={(file, text) => setFiles((f) => ({ ...f, [file]: text }))}
            />
          </section>
        )}
        {view === "world" && (
          <section className="flex min-w-0 flex-1 flex-col">
            <WorldView
              slug={slug}
              source={source}
              flow={flow}
              focus={focus}
              onFocus={setFocus}
              readOnly={store === "read-only"}
              onOpen={(file, line) => (setView(writeLayout.current), openAt(file, line))}
              onEdit={(file, text) => setFiles((f) => ({ ...f, [file]: text }))}
            />
          </section>
        )}

        {/* Writing */}
        <section ref={writing} className={cn("min-w-0 flex-1 flex-col", showEditor ? "flex" : "hidden", dragging && "select-none")}>
          <div className="flex min-h-0 flex-1">
            <div className="relative min-h-0 min-w-0 flex-1">
              {settingsForm && (
                <div className="absolute inset-0 z-10 bg-background">
                  <SettingsForm
                    value={files[SETTINGS_FILE] ?? ""}
                    onChange={(v) => setFiles((f) => ({ ...f, [SETTINGS_FILE]: v }))}
                    error={rendered.issues.find((i) => i.file === SETTINGS_FILE)?.message}
                    slug={slug}
                    onSpot={(sel) => {
                      if (sel) preview.current?.jump(sel.split(",")[0]);
                      preview.current?.spot(sel);
                    }}
                  />
                </div>
              )}
              <div
                className="contents"
                onKeyDownCapture={() => setMarking(true)}
                onMouseDownCapture={() => setMarking(true)}
                onBlurCapture={(e) => !e.currentTarget.contains(e.relatedTarget as Node | null) && setMarking(false)}
              >
                <CodeEditor ref={editor} docKey={active} visual={visual} refs={editorRefs} onSrd={() => setSrdOpen(true)} value={files[active] ?? ""} onChange={(v) => (autoUpdate && preview.current?.cancel?.(), setFiles((f) => ({ ...f, [active]: v })))} onCursorLine={setCursorLine} onSave={save} onShowCode={(line) => (setMode(false), setTimeout(() => editor.current?.goToLine(line), 30))} />
              </div>
            </div>
          </div>
        </section>

        {/* Drag to share the width between writing and pages; double-click puts it back. */}
        {showEditor && showPages && (
          <div
            role="separator"
            aria-orientation="vertical"
            aria-label="Resize writing and pages"
            title="Drag to resize · double-click to reset"
            onPointerDown={(e) => {
              e.preventDefault();
              e.currentTarget.setPointerCapture(e.pointerId);
              setDragging(true);
            }}
            onPointerMove={(e) => {
              if (!dragging || !writing.current) return;
              const left = writing.current.getBoundingClientRect().left;
              const row = e.currentTarget.parentElement!.getBoundingClientRect();
              const right = (e.currentTarget.nextElementSibling as HTMLElement).getBoundingClientRect().right;
              // Keep at least 360 px to write in and 280 px of pages.
              const pages = Math.min(Math.max(right - e.clientX, 280), right - left - 360);
              setSplit(Math.round((pages / row.width) * 1000) / 10);
            }}
            onPointerUp={(e) => {
              e.currentTarget.releasePointerCapture(e.pointerId);
              setDragging(false);
              try {
                localStorage.setItem(SPLIT_KEY, String(split));
              } catch {}
            }}
            onDoubleClick={() => {
              setSplit(SPLIT_DEFAULT);
              try {
                localStorage.removeItem(SPLIT_KEY);
              } catch {}
            }}
            className="group relative z-20 -mx-[3px] w-[7px] shrink-0 cursor-col-resize touch-none"
          >
            <span className={cn("absolute inset-y-0 left-[3px] w-px bg-border transition-colors group-hover:bg-foreground/30", dragging && "bg-primary group-hover:bg-primary")} />
          </div>
        )}

        {/* Pages */}
        <section
          className={cn("min-w-0 flex-col", showPages ? "flex" : "hidden", showEditor ? "shrink-0" : "flex-1", dragging && "pointer-events-none select-none")}
          style={showEditor ? { width: `${split}%` } : undefined}
        >
          <div ref={previewBox} className="relative min-h-0 flex-1">
            {doc && <PagePreview ref={preview} html={doc} zoom={zoom} spread={spread} onPages={setPages} onSourceClick={onSourceClick} onZoom={setZoom} />}
              <PagesBar zoom={zoom} onZoom={setZoom} spread={spread} onSpread={setSpread} onFit={fit} preview={preview}>
                {!autoUpdate && (
                  <>
                    <span className="mx-0.5 h-5 w-px bg-border" />
                    <IconButton label="Update preview" shortcut="⌘ Enter" disabled={!stale} onClick={refreshPreview} className="relative">
                      <RefreshCw />
                      {stale && <span className="absolute right-1.5 top-1.5 size-1.5 rounded-full bg-primary" />}
                    </IconButton>
                  </>
                )}
              </PagesBar>
          </div>
        </section>

        {/* The SRD reference: a drawer over the pages, so the writing column keeps its width. */}
        {srdOpen && (
          <aside aria-label="SRD reference" className="absolute bottom-0 right-11 top-0 z-30 flex w-[400px] max-w-[calc(100%-3rem)] flex-col border-l border-border bg-background shadow-[-12px_0_32px_-16px_rgb(0_0_0/0.35)]">
            <SrdPanel
              onInsert={(t) => {
                if (!showEditor) setView("split");
                setTimeout(() => editor.current?.insert(t), showEditor ? 0 : 60);
              }}
              onClose={() => setSrdOpen(false)}
            />
          </aside>
        )}
        <div className="flex w-11 shrink-0 flex-col items-center gap-1 border-l border-border bg-muted/50 pt-1.5">
          <IconButton label={srdOpen ? "Close SRD reference" : "SRD reference"} active={srdOpen} side="left" onClick={() => setSrdOpen((o) => !o)}>
            <Library />
          </IconButton>
        </div>
      </div>

      <StatusBar
        line={active === SETTINGS_FILE ? null : cursorLine}
        words={words}
        pages={pages}
        issues={issues}
        files={files}
        onGo={(i) => {
          if (!(i.file in files)) return;
          setView((v) => (v === "pages" || v === "map" || v === "world" ? writeLayout.current : v));
          if (i.file === SETTINGS_FILE) {
            setActive(SETTINGS_FILE);
            setMode(false);
          } else openAt(i.file, i.line);
        }}
      />
      <ChapterSettingsDialog open={chapterOpen} onClose={() => setChapterOpen(false)} text={files[active] ?? ""} onChange={(v) => setFiles((f) => ({ ...f, [active]: v }))} />
      <SceneSettingsDialog open={sceneOpen} onClose={() => setSceneOpen(false)} text={files[active] ?? ""} onChange={(v) => setFiles((f) => ({ ...f, [active]: v }))} />
      <HistoryDialog
        slug={slug}
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        onRestore={(m) => {
          const next = toFiles(m);
          setFiles(next);
          if (!(active in next)) setActive(m.chapters[0]?.name ?? SETTINGS_FILE);
        }}
      />
      <SettingsDialog
        appearance={appearance}
        onAppearance={setAppearance}
        open={settingsOpen}
        visual={visual}
        onVisual={setMode}
        follow={follow}
        onFollow={setFollow}
        autoUpdate={autoUpdate}
        onAutoUpdate={setAutoUpdate}
        spread={spread}
        onSpread={setSpread}
        onClose={() => setSettingsOpen(false)}
      />
    </div>
  );
}

/* ---------- pieces ---------- */

/** manual.yml with its title line replaced (or added at the top). */
function setTitle(yml: string, title: string) {
  const line = `title: ${JSON.stringify(title)}`;
  return /^title\s*:.*$/m.test(yml) ? yml.replace(/^title\s*:.*$/m, line) : `${line}\n${yml}`;
}


function Toolbar({
  mod,
  visual,
  onVisual,
  onInsert,
  onWrap,
  onSrd,
}: {
  mod: string;
  visual: boolean;
  onVisual: (v: boolean) => void;
  onInsert: (s: Snippet) => void;
  onWrap: (a: string, b: string) => void;
  onSrd: () => void;
}) {
  const snippet = (id: string) => (id === "statblock" ? CREATURES[0] : BLOCKS.find((b) => b.id === id));
  // Breakpoints for the container width: the first blocks of TOOLBAR_KEEP show from 30rem, then one more every 2.25rem.
  const shown = (id: string) => {
    const i = TOOLBAR_KEEP.indexOf(id);
    return ["@[30rem]:inline-flex", "@[32rem]:inline-flex", "@[34rem]:inline-flex", "@[36rem]:inline-flex", "@[38rem]:inline-flex", "@[40rem]:inline-flex", "@[42rem]:inline-flex", "@[44rem]:inline-flex", "@[46rem]:inline-flex", "@[48rem]:inline-flex", "@[50rem]:inline-flex", "@[52rem]:inline-flex", "@[54rem]:inline-flex", "@[56rem]:inline-flex", "@[58rem]:inline-flex", "@[60rem]:inline-flex", "@[62rem]:inline-flex", "@[64rem]:inline-flex"][Math.max(0, i)];
  };
  return (
    <div className="@container flex h-full min-w-0 flex-1 items-center gap-0.5 overflow-hidden">
      <span className="mr-1 shrink-0">
        <Segmented
          value={visual ? "visual" : "code"}
          onChange={(v) => onVisual(v === "visual")}
          options={[
            { id: "visual", label: "Visual", tip: "Blocks shown as cards, marks hidden" },
            { id: "code", label: "Code", tip: "The plain text, with every mark" },
          ]}
        />
      </span>
      <IconButton label="Chapter title" onClick={() => onWrap("# ", "")}>
        <Heading1 />
      </IconButton>
      <IconButton label="Section heading" onClick={() => onWrap("## ", "")}>
        <Heading2 />
      </IconButton>
      <IconButton label="Bold" shortcut={`${mod} B`} onClick={() => onWrap("**", "**")}>
        <Bold />
      </IconButton>
      <IconButton label="Italic" shortcut={`${mod} I`} onClick={() => onWrap("*", "*")}>
        <Italic />
      </IconButton>
      <span className="mx-1 h-5 w-px shrink-0 bg-border" />
      {TOOLBAR_GROUPS.map((group, g) => (
        <React.Fragment key={g}>
          {g > 0 && <span className="mx-1 hidden h-5 w-px shrink-0 bg-border @[44rem]:inline-block" />}
          {group.map((id) => {
            const b = snippet(id);
            if (!b) return null;
            const I = id === "statblock" ? Skull : (BLOCK_ICONS[id] ?? BookOpen);
            return (
              <IconButton key={id} label={id === "statblock" ? "Stat block" : b.label} onClick={() => onInsert(b)} className={cn("hidden", shown(id))}>
                <I />
              </IconButton>
            );
          })}
        </React.Fragment>
      ))}
      <Popover
        width={300}
        trigger={({ toggle, open }) => (
          <IconButton label="All blocks" onClick={toggle} active={open}>
            <Plus />
          </IconButton>
        )}
      >
        {(close) => <InsertItems close={close} onInsert={onInsert} onSrd={onSrd} />}
      </Popover>
    </div>
  );
}

type SavedVersion = { sha: string; date: string; message: string; author: string };

/** Saved versions (each save is a commit). Restoring loads a version as a new change, which then saves like any edit. */
function HistoryDialog({ slug, open, onClose, onRestore }: { slug: string; open: boolean; onClose: () => void; onRestore: (m: ManualSource) => void }) {
  const [versions, setVersions] = React.useState<SavedVersion[] | null>(null);
  const [busy, setBusy] = React.useState("");
  const [error, setError] = React.useState("");
  const loadList = React.useCallback(() => {
    fetch(`/api/manual/${slug}/history`)
      .then((r) => r.json())
      .then((d) => {
        setError(d.error ?? "");
        if (!d.error) setVersions(d.versions);
      })
      .catch(() => setError("History could not be loaded."));
  }, [slug]);
  React.useEffect(() => {
    if (open) loadList();
  }, [open, loadList]);
  const restore = async (v: SavedVersion, close: () => void) => {
    setBusy(v.sha);
    try {
      const res = await fetch(`/api/manual/${slug}/history?sha=${v.sha}`);
      const m = await res.json();
      if (!res.ok) throw new Error(m.error);
      onRestore(m);
      close();
    } catch (e) {
      setError((e as Error).message || "That version could not be loaded.");
    } finally {
      setBusy("");
    }
  };
  const when = (iso: string) => new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  return (
    <Dialog open={open} title="Version history" onClose={onClose} width={460}>
      <div className="-mx-2 max-h-[60vh] overflow-y-auto">
          {error && <p className="px-2 py-2 text-[12.5px] text-primary">{error}</p>}
          {!versions && !error && <p className="px-2 py-2 text-[12.5px] text-muted-foreground">Loading…</p>}
          {versions && !versions.length && <p className="px-2 py-2 text-[12.5px] text-muted-foreground">No saved versions yet.</p>}
          {versions?.map((v, i) => (
            <button
              key={v.sha}
              type="button"
              disabled={!!busy}
              onClick={() => restore(v, onClose)}
              className="group flex w-full items-start gap-2.5 rounded-md px-2 py-1.5 text-left hover:bg-muted disabled:opacity-60"
            >
              <span className="min-w-0 flex-1">
                <span className="block text-[13px] font-medium">{i === 0 ? "Latest save" : when(v.date)}</span>
                <span className="block truncate text-[12px] text-muted-foreground">{i === 0 ? `${when(v.date)} · ` : ""}{v.message.replace(/^Manual: (update )?/, "")}</span>
              </span>
              <span className="shrink-0 pt-0.5 text-[12px] text-muted-foreground opacity-0 group-hover:opacity-100">{busy === v.sha ? "Loading…" : "Restore"}</span>
            </button>
          ))}
          {versions && versions.length > 0 && <p className="border-t border-border px-2 pb-1 pt-2 text-[11.5px] text-muted-foreground">Restoring loads the version as unsaved changes. Save to keep it, or discard.</p>}
      </div>
    </Dialog>
  );
}

/** Settings, one per row: what it is on the left, the control on the right. Changes apply at once. */
function SettingsDialog({
  open,
  appearance,
  onAppearance,
  visual,
  onVisual,
  follow,
  onFollow,
  autoUpdate,
  onAutoUpdate,
  spread,
  onSpread,
  onClose,
}: {
  open: boolean;
  appearance: Appearance;
  onAppearance: (a: Appearance) => void;
  visual: boolean;
  onVisual: (v: boolean) => void;
  follow: boolean;
  onFollow: (v: boolean) => void;
  autoUpdate: boolean;
  onAutoUpdate: (v: boolean) => void;
  spread: boolean;
  onSpread: (v: boolean) => void;
  onClose: () => void;
}) {
  const row = (label: string, hint: string, control: React.ReactNode) => (
    <div className="flex items-center justify-between gap-6 py-3">
      <div className="min-w-0">
        <p className="text-[14px]">{label}</p>
        <p className="text-[12.5px] text-muted-foreground">{hint}</p>
      </div>
      <div className="shrink-0">{control}</div>
    </div>
  );
  const heading = (t: string, first?: boolean) => <h3 className={cn("text-[15px] font-semibold", !first && "mt-5")}>{t}</h3>;
  return (
    <Dialog open={open} title="Settings" onClose={onClose} width={600}>
      {heading("Editor", true)}
      {row(
        "Appearance",
        "The builder only, not the pages",
        <Segmented
          value={appearance}
          onChange={onAppearance}
          options={[
            { id: "light", label: "Light", icon: <Sun /> },
            { id: "dark", label: "Dark", icon: <Moon /> },
            { id: "system", label: "System", icon: <Monitor />, tip: "Follow your computer" },
          ]}
        />,
      )}
      {row(
        "Write in",
        "Visual shows blocks as forms, Code the plain text",
        <Segmented
          value={visual ? "visual" : "code"}
          onChange={(v) => onVisual(v === "visual")}
          options={[
            { id: "visual", label: "Visual" },
            { id: "code", label: "Code" },
          ]}
        />,
      )}
      {heading("Pages")}
      {row("Auto-update", "Refresh the pages when you pause typing. Off: press ⌘ Enter", <Switch checked={autoUpdate} onChange={onAutoUpdate} label="Auto-update" />)}
      {row("Follow the cursor", "The pages scroll to what you are writing", <Switch checked={follow} onChange={onFollow} label="Follow the cursor" />)}
      {row("Two-page spreads", "Show the pages as the book opens", <Switch checked={spread} onChange={onSpread} label="Two-page spreads" />)}
      <p className="mt-3 text-[12px] text-muted-foreground">Saved in this browser. The theme and the look of this manual are under Style.</p>
    </Dialog>
  );
}

type Appearance = "light" | "dark" | "system";
const APPEARANCE_KEY = "sagas-builder-appearance";
const DAY_NIGHT: Record<StyleId, [StyleId, StyleId]> = {
  vanguardgothic: ["vanguardgothic", "vanguardnight"],
  vanguardnight: ["vanguardgothic", "vanguardnight"],
  dragonlight: ["dragonlight", "dragon"],
  dragon: ["dragonlight", "dragon"],
};

/** Light, dark or follow the computer: switches the Sagas style between its day and night version. */
function useAppearance(): [Appearance, (a: Appearance) => void] {
  const { style, setStyle } = useSagaStyle();
  const [appearance, setAppearanceState] = React.useState<Appearance | null>(null);
  React.useEffect(() => {
    let a: Appearance | null = null;
    try {
      const v = localStorage.getItem(APPEARANCE_KEY);
      if (v === "light" || v === "dark" || v === "system") a = v;
    } catch {}
    setAppearanceState(a ?? (style === "vanguardnight" || style === "dragon" ? "dark" : "light")); // eslint-disable-line react-hooks/set-state-in-effect
    // Only on first load: afterwards the state is the source.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  React.useEffect(() => {
    if (!appearance) return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const dark = appearance === "dark" || (appearance === "system" && mq.matches);
      const want = DAY_NIGHT[style][dark ? 1 : 0];
      if (want !== style) setStyle(want);
    };
    apply();
    if (appearance !== "system") return;
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, [appearance, style, setStyle]);
  const set = (a: Appearance) => {
    setAppearanceState(a);
    try {
      localStorage.setItem(APPEARANCE_KEY, a);
    } catch {}
  };
  return [appearance ?? "light", set];
}

/** One menu of the app bar (File, Edit, Insert, View, Help). */
function AppMenu({ label, width, children }: { label: string; width: number; children: (close: () => void) => React.ReactNode }) {
  return (
    <Popover
      width={width}
      trigger={({ toggle, open }) => (
        <button type="button" onClick={toggle} aria-expanded={open} className="h-7 rounded-md px-2 text-[13px] hover:bg-muted aria-expanded:bg-muted">
          {label}
        </button>
      )}
    >
      {(close) => children(close)}
    </Popover>
  );
}

/** Everything that can be inserted: the Insert menu and the toolbar's Insert button share it. */
function InsertItems({ close, onInsert, onSrd }: { close: () => void; onInsert: (s: Snippet) => void; onSrd: () => void }) {
  const pick = (ids: string[]) => ids.map((id) => BLOCKS.find((b) => b.id === id)).filter((b): b is Snippet => !!b);
  const item = (sn: Snippet) => {
    const I = BLOCK_ICONS[sn.id] ?? BookOpen;
    return <MenuItem key={sn.id} icon={<I />} label={sn.label} onClick={() => (close(), onInsert(sn))} />;
  };
  return (
    <div className="max-h-[70vh] overflow-y-auto">
      <MenuLabel>Blocks</MenuLabel>
      {pick([...TOOLBAR_BLOCKS, ...MORE_BLOCKS].filter((id, i, all) => all.indexOf(id) === i)).map(item)}
      <MenuItem icon={<Skull />} label="Stat block" onClick={() => (close(), onInsert(CREATURES[0]))} />
      <div className="-mx-1 my-1 h-px bg-border" />
      <MenuLabel>Page</MenuLabel>
      {pick(LAYOUT_BLOCKS).map(item)}
      <div className="-mx-1 my-1 h-px bg-border" />
      <MenuItem icon={<Library />} label="From the SRD…" hint="Creatures, spells and items, ready filled in" onClick={() => (close(), onSrd())} />
    </div>
  );
}

function HelpItems({ mod, close }: { mod: string; close: () => void }) {
  const rows: [string, string][] = [
    ["Block menu", "/"],
    ["Save", `${mod} S`],
    ["Bold", `${mod} B`],
    ["Italic", `${mod} I`],
    ["Find and replace", `${mod} F`],
    ["Undo", `${mod} Z`],
  ];
  return (
    <>
      <MenuItem icon={<BookOpen />} label="Writing guide" onClick={() => (close(), window.open("/manual/guide", "_blank"))} />
      <MenuItem icon={<Library />} label="SRD reference page" onClick={() => (close(), window.open("/manual/srd", "_blank"))} />
      <div className="-mx-1 my-1 h-px bg-border" />
      <MenuLabel>Keyboard shortcuts</MenuLabel>
      {rows.map(([label, k]) => (
        <div key={label} className="flex items-center gap-3 px-2 py-1 text-[13px]">
          {label} <span className="ml-auto"><Kbd>{k}</Kbd></span>
        </div>
      ))}
    </>
  );
}

function StatusBar({
  line,
  words,
  pages,
  issues,
  files,
  onGo,
}: {
  line: number | null;
  words: { total: number; here: number };
  pages: number;
  issues: Issue[];
  files: Files;
  onGo: (i: Issue) => void;
}) {
  const [tab, setTab] = React.useState<"all" | "error" | "warning">("all");
  const errors = issues.filter((i) => i.kind === "error").length;
  const shown = issues.filter((i) => tab === "all" || (tab === "error" ? i.kind === "error" : i.kind !== "error"));
  const byFile: Record<string, Issue[]> = {};
  for (const i of shown) (byFile[i.file] ??= []).push(i);
  const fmt = (n: number) => n.toLocaleString("en-GB");
  return (
    <footer className="relative z-10 flex h-7 shrink-0 items-center gap-2 border-t border-border px-3 text-[12px] tabular-nums text-muted-foreground">
      {line !== null && <span>Line {line}</span>}
      {line !== null && <span aria-hidden>·</span>}
      <Tip label={line !== null ? "This chapter / whole manual" : "Whole manual"} side="top">
        <span>{line !== null ? `${fmt(words.here)} / ${fmt(words.total)} words` : `${fmt(words.total)} words`}</span>
      </Tip>
      {pages > 0 && <span aria-hidden>·</span>}
      {pages > 0 && <span>{pages} pages</span>}
      <div className="ml-auto">
        <Popover
          align="end"
          side="top"
          width={380}
          trigger={({ toggle }) => (
            <button type="button" onClick={toggle} disabled={!issues.length} className={cn("flex h-6 items-center gap-1.5 rounded-md px-1.5", issues.length ? "font-medium text-primary hover:bg-muted" : "")}>
              {issues.length ? <AlertTriangle className="size-3.5" /> : <Check className="size-3.5" />}
              {issues.length ? `${issues.length} ${issues.length === 1 ? "issue" : "issues"}` : "No issues"}
            </button>
          )}
        >
          {(close) => (
            <div className="max-h-[50vh] overflow-y-auto">
              <div className="sticky top-0 z-10 bg-popover p-1 pb-2">
                <Segmented
                  value={tab}
                  onChange={setTab}
                  options={[
                    { id: "all", label: `All ${issues.length}` },
                    { id: "error", label: `Errors ${errors}` },
                    { id: "warning", label: `Warnings ${issues.length - errors}` },
                  ]}
                />
              </div>
              {!shown.length && <p className="px-2 py-3 text-[12.5px] text-muted-foreground">Nothing here.</p>}
              {Object.entries(byFile).map(([file, list]) => (
                <div key={file}>
                  <MenuLabel>{chapterTitle(file, files[file] ?? "")}</MenuLabel>
                  {list.map((i, k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => (close(), onGo(i))}
                      className="flex w-full items-start gap-2.5 rounded-md px-2 py-1.5 text-left text-[12.5px] leading-snug hover:bg-muted"
                    >
                      <span className={cn("mt-1.5 size-1.5 shrink-0 rounded-full", i.kind === "error" ? "bg-primary" : "bg-muted-foreground")} />
                      <span className="min-w-0 flex-1">{i.message}</span>
                      {i.line > 0 && (
                        <span className="flex shrink-0 items-center gap-1 text-[11px] tabular-nums text-muted-foreground">
                          line {i.line} <Crosshair className="size-3.5" />
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              ))}
            </div>
          )}
        </Popover>
      </div>
    </footer>
  );
}
