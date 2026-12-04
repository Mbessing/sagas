"use client";

import { CHAPTER_SETTINGS } from "./block-cards";
import * as React from "react";
import { AlertTriangle, ArrowDown, ArrowUp, BookMarked, ChevronRight, CornerDownRight, ListPlus, Plus, FileText, EllipsisVertical, Copy, PanelLeftClose, Pencil, Trash2, Clapperboard, Settings2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { headings } from "@/lib/manual/blocks";
import { SETTINGS_FILE } from "@/lib/manual/types";
import { Button, MenuItem, MenuLabel, Popover, Segmented, Select, TextInput, Tip } from "./ui";
import type { Section } from "@/lib/manual/sections";

export const SCENE_H1 = /^#\s+Scene\s+(\d+)\s*[:.–-]\s*(.+)$/im;

export function chapterTitle(name: string, source: string) {
  if (name === SETTINGS_FILE) return "Cover & title page";
  const h = source.match(/^#\s+(.+)$/m);
  return h ? h[1].trim() : name.replace(/^\d+-/, "").replace(/\.md$/, "").replace(/-/g, " ");
}

type Drop = { section: number; at: number } | null;

export function Outline({
  files,
  chapters,
  sections,
  active,
  cursorLine,
  dirty,
  issueCount,
  onOpen,
  onGoToLine,
  onRename,
  onMove,
  onMoveTo,
  onSections,
  onDelete,
  onDuplicate,
  onSettings,
  onAdd,
  onCollapse,
}: {
  files: Record<string, string>;
  chapters: string[];
  sections: Section[];
  active: string;
  cursorLine: number;
  dirty: (name: string) => boolean;
  issueCount: (name: string) => number;
  onOpen: (name: string) => void;
  onGoToLine: (name: string, line: number) => void;
  onRename: (name: string, title: string) => void;
  onMove: (name: string, dir: -1 | 1) => void;
  onMoveTo: (name: string, section: number, at?: number) => void;
  onSections: (fn: (s: Section[]) => Section[]) => void;
  onDelete: (name: string) => void;
  onDuplicate: (name: string) => void;
  onSettings?: (name: string) => void;
  onCollapse: () => void;
  onAdd: (title: string, kind: "scene" | "chapter", section: number) => void;
}) {
  const [renaming, setRenaming] = React.useState<string | null>(null);
  const [renamingSection, setRenamingSection] = React.useState<number | null>(null);
  const [expanded, setExpanded] = React.useState<Set<string>>(new Set());
  const [dragging, setDraggingState] = React.useState<string | null>(null);
  const [drop, setDropState] = React.useState<Drop>(null);
  // Refs too: drop and dragend can fire before React has re-rendered with the latest dragover.
  const dragRef = React.useRef<string | null>(null);
  const dropRef = React.useRef<Drop>(null);
  const setDragging = (v: string | null) => ((dragRef.current = v), setDraggingState(v));
  const setDrop = (v: Drop) => {
    if (v && dropRef.current && v.section === dropRef.current.section && v.at === dropRef.current.at) return;
    dropRef.current = v;
    setDropState(v);
  };
  const [addTo, setAddTo] = React.useState<number | null>(null);
  const toggle = (n: string) => setExpanded((e) => { const x = new Set(e); if (x.has(n)) x.delete(n); else x.add(n); return x; });
  const activeSection = Math.max(0, sections.findIndex((x) => x.chapters.includes(active)));
  const scenesSection = sections.findIndex((x) => x.chapters.some((c) => SCENE_H1.test(files[c] ?? "")) || /scene/i.test(x.title));

  const endDrag = () => {
    const d = dragRef.current, at = dropRef.current;
    if (d && at) onMoveTo(d, at.section, at.at);
    setDragging(null);
    setDrop(null);
  };
  const editSection = (i: number, fn: (x: Section) => Section | null) =>
    onSections((secs) => secs.flatMap((x, k) => (k === i ? [fn(x)].filter((y): y is Section => !!y) : [x])));
  const moveSection = (i: number, dir: -1 | 1) =>
    onSections((secs) => {
      const out = [...secs];
      const j = i + dir;
      if (j < 0 || j >= out.length) return secs;
      [out[i], out[j]] = [out[j], out[i]];
      return out;
    });

  return (
    <nav aria-label="Chapters" className="flex min-h-0 flex-1 flex-col border-r border-border bg-muted/50">
      <div className="flex h-10 shrink-0 items-center justify-between pl-4 pr-2">
        <span className="text-[13px] font-medium">Chapters</span>
        <Tip label="Hide chapter list" side="right">
          <button type="button" aria-label="Hide chapter list" onClick={onCollapse} className="inline-flex size-7 items-center justify-center rounded-md text-muted-foreground hover:bg-foreground/10 hover:text-foreground">
            <PanelLeftClose className="size-4" />
          </button>
        </Tip>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-3" onDragEnd={endDrag}>
        <Row
          active={active === SETTINGS_FILE}
          dirty={dirty(SETTINGS_FILE)}
          issues={issueCount(SETTINGS_FILE)}
          icon={<BookMarked />}
          title="Cover & title page"
          onClick={() => onOpen(SETTINGS_FILE)}
        />
        {/* Credits print on the back of the title page, so they sit right under it here too, in a fixed spot. */}
        {chapters.filter((n) => isCredits(files[n] ?? "")).map((name) =>
          renaming === name ? (
            <RenameField
              key={name}
              initial={chapterTitle(name, files[name] ?? "")}
              onDone={(t) => {
                setRenaming(null);
                if (t && t !== chapterTitle(name, files[name] ?? "")) onRename(name, t);
              }}
            />
          ) : (
            <Row
              key={name}
              active={active === name}
              dirty={dirty(name)}
              issues={issueCount(name)}
              icon={<FileText />}
              title={chapterTitle(name, files[name] ?? "")}
              onClick={() => onOpen(name)}
              menu={(close) => (
                <>
                  <MenuItem icon={<Pencil />} label="Rename" onClick={() => (close(), setRenaming(name))} />
                  <div className="my-1 h-px bg-border" />
                  <DeleteItem onConfirm={() => (close(), onDelete(name))} />
                </>
              )}
            />
          ),
        )}
        {sections.map((g, si) => (
          <div
            key={si}
            className="mt-3"
            onDragOver={(e) => {
              if (!dragRef.current) return;
              e.preventDefault();
              // Over the section's empty space or its heading: drop at the end.
              if (e.target === e.currentTarget || (e.target as HTMLElement).closest("[data-section-head]")) setDrop({ section: si, at: g.chapters.length });
            }}
            onDrop={(e) => (e.preventDefault(), endDrag())}
          >
            {renamingSection === si ? (
              <RenameField
                initial={g.title}
                label="Section name"
                onDone={(t) => {
                  setRenamingSection(null);
                  if (t && t !== g.title) editSection(si, (x) => ({ ...x, title: t }));
                }}
              />
            ) : (
              <div data-section-head className="group/sec flex h-7 items-center gap-1 pl-2 pr-1">
                <p className="min-w-0 flex-1 truncate text-[12px] font-medium text-muted-foreground" onDoubleClick={() => setRenamingSection(si)}>
                  {g.title}
                </p>
                <span className="flex opacity-0 transition-opacity group-hover/sec:opacity-100 group-has-[:focus-visible]/sec:opacity-100 has-[[aria-expanded=true]]:opacity-100">
                  <Tip label={`New chapter in ${g.title}`}>
                    <button type="button" aria-label={`New chapter in ${g.title}`} onClick={() => setAddTo(si)} className="inline-flex size-6 items-center justify-center rounded-md text-muted-foreground hover:bg-foreground/10 hover:text-foreground">
                      <Plus className="size-3.5" />
                    </button>
                  </Tip>
                  <Popover
                    align="end"
                    width={200}
                    trigger={({ toggle, open }) => (
                      <button type="button" aria-label="Section actions" aria-expanded={open} onClick={toggle} className="inline-flex size-6 items-center justify-center rounded-md text-muted-foreground hover:bg-foreground/10 hover:text-foreground">
                        <EllipsisVertical className="size-4" />
                      </button>
                    )}
                  >
                    {(close) => (
                      <>
                        <MenuItem icon={<Pencil />} label="Rename section" onClick={() => (close(), setRenamingSection(si))} />
                        <MenuItem icon={<ArrowUp />} label="Move section up" disabled={si === 0} onClick={() => (close(), moveSection(si, -1))} />
                        <MenuItem icon={<ArrowDown />} label="Move section down" disabled={si === sections.length - 1} onClick={() => (close(), moveSection(si, 1))} />
                        <MenuItem icon={<ListPlus />} label="Add section below" onClick={() => (close(), onSections((secs) => [...secs.slice(0, si + 1), { title: "New section", chapters: [] }, ...secs.slice(si + 1)]), setRenamingSection(si + 1))} />
                        <div className="my-1 h-px bg-border" />
                        {g.chapters.length ? (
                          <MenuItem icon={<Trash2 />} label="Delete section" hint="Move its chapters out first" disabled onClick={() => {}} />
                        ) : (
                          <MenuItem icon={<Trash2 />} danger label="Delete section" disabled={sections.length === 1} onClick={() => (close(), editSection(si, () => null))} />
                        )}
                      </>
                    )}
                  </Popover>
                </span>
              </div>
            )}
            <ol>
              {dragging && !g.chapters.some((n) => !isCredits(files[n] ?? "")) && (
                <li className={cn("mx-2 rounded-md border border-dashed px-2 py-1.5 text-[12px] text-muted-foreground", drop?.section === si ? "border-primary text-foreground" : "border-border")}>
                  Drop here
                </li>
              )}
              {g.chapters.map((name, ci) => {
                const src = files[name] ?? "";
                if (isCredits(src)) return null; // shown under the title page
                const scene = src.match(SCENE_H1);
                const idx = chapters.indexOf(name);
                const isActive = active === name;
                const allSubs = headings(src).filter((h) => h.level === 2);
                const open = expanded.has(name) !== isActive; // the open chapter starts expanded; the arrow flips it
                const subs = open ? allSubs : [];
                const here = subs.filter((h) => h.line <= cursorLine).pop();
                const lineAt = drop?.section === si ? (drop.at === ci ? "before" : drop.at === ci + 1 && ci === g.chapters.length - 1 ? "after" : null) : null;
                return (
                  <li
                    key={name}
                    draggable={renaming !== name}
                    onDragStart={(e) => {
                      e.dataTransfer.effectAllowed = "move";
                      e.dataTransfer.setData("text/plain", name);
                      setDragging(name);
                    }}
                    onDragOver={(e) => {
                      if (!dragRef.current) return;
                      e.preventDefault();
                      e.stopPropagation();
                      const r = e.currentTarget.getBoundingClientRect();
                      setDrop({ section: si, at: e.clientY < r.top + r.height / 2 ? ci : ci + 1 });
                    }}
                    onDrop={(e) => (e.preventDefault(), e.stopPropagation(), endDrag())}
                    className={cn("relative", dragging === name && "opacity-40")}
                  >
                    {lineAt && <span className={cn("pointer-events-none absolute inset-x-1 z-10 h-0.5 rounded-full bg-primary", lineAt === "before" ? "-top-px" : "-bottom-px")} />}
                    {renaming === name ? (
                      <RenameField
                        initial={chapterTitle(name, src)}
                        onDone={(t) => {
                          setRenaming(null);
                          if (t && t !== chapterTitle(name, src)) onRename(name, t);
                        }}
                      />
                    ) : (
                      <Row
                        active={isActive}
                        dirty={dirty(name)}
                        issues={issueCount(name)}
                        icon={scene ? <Clapperboard /> : <FileText />}
                        chip={scene ? scene[1] : undefined}
                        expandable={allSubs.length > 0}
                        open={open}
                        onToggle={() => toggle(name)}
                        title={scene ? scene[2].trim() : chapterTitle(name, src)}
                        onClick={() => onOpen(name)}
                        menu={(close) => (
                          <>
                            {onSettings && (scene || CHAPTER_SETTINGS) && <MenuItem icon={<Settings2 />} label={scene ? "Scene settings" : "Chapter settings"} onClick={() => (close(), onSettings(name))} />}
                            <MenuItem icon={<Pencil />} label="Rename" onClick={() => (close(), setRenaming(name))} />
                            <MenuItem icon={<Copy />} label="Duplicate" onClick={() => (close(), onDuplicate(name))} />
                            <MenuItem icon={<ArrowUp />} label="Move up" disabled={idx === 0} onClick={() => (close(), onMove(name, -1))} />
                            <MenuItem icon={<ArrowDown />} label="Move down" disabled={idx === chapters.length - 1} onClick={() => (close(), onMove(name, 1))} />
                            {sections.length > 1 && (
                              <>
                                <div className="my-1 h-px bg-border" />
                                <MenuLabel>Move to</MenuLabel>
                                {sections.map((x, k) =>
                                  k === si ? null : <MenuItem key={k} icon={<CornerDownRight />} label={x.title} onClick={() => (close(), onMoveTo(name, k))} />,
                                )}
                              </>
                            )}
                            <div className="my-1 h-px bg-border" />
                            <DeleteItem onConfirm={() => (close(), onDelete(name))} />
                          </>
                        )}
                      />
                    )}
                    {subs.length > 0 && (
                      <ul className="mb-1 ml-[1.9rem] border-l border-border">
                        {subs.map((h) => (
                          <li key={h.line}>
                            <button
                              type="button"
                              onClick={() => onGoToLine(name, h.line)}
                              className={cn(
                                "-ml-px block w-full truncate border-l py-0.5 pl-2.5 pr-2 text-left text-[12.5px] transition-colors",
                                here === h ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
                              )}
                            >
                              {h.text}
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                );
              })}
            </ol>
          </div>
        ))}
        <button
          type="button"
          onClick={() => {
            onSections((secs) => [...secs, { title: "New section", chapters: [] }]);
            setRenamingSection(sections.length);
          }}
          className="mt-3 flex h-7 w-full items-center gap-2 rounded-lg px-2 text-[12px] text-muted-foreground hover:bg-foreground/[0.04] hover:text-foreground"
        >
          <ListPlus className="size-3.5" /> Add section
        </button>
      </div>
      <div className="border-t border-border p-2">
        <NewChapter
          sections={sections}
          openFor={addTo}
          onOpenChange={(o) => !o && setAddTo(null)}
          defaultSection={activeSection}
          scenesSection={scenesSection}
          onAdd={onAdd}
          nextScene={chapters.filter((n) => SCENE_H1.test(files[n] ?? "")).length + 1}
        />
      </div>
    </nav>
  );
}

/** A credits chapter prints small on the back of the title page, wherever it sits in the list. */
const isCredits = (src: string) => /^---[\s\S]*?template:\s*credits[\s\S]*?---/.test(src);

function Row({
  active,
  dirty,
  issues,
  icon,
  chip,
  note,
  title,
  onClick,
  menu,
  expandable,
  open: expandedOpen,
  onToggle,
}: {
  expandable?: boolean;
  open?: boolean;
  onToggle?: () => void;
  active: boolean;
  dirty: boolean;
  issues: number;
  icon?: React.ReactNode;
  chip?: string;
  note?: { label: string; tip: string };
  title: string;
  onClick: () => void;
  menu?: (close: () => void) => React.ReactNode;
}) {
  const [open, setOpen] = React.useState(false);
  return (
    <div
      className={cn(
        "group/row relative flex h-8 items-center rounded-lg text-[13px] transition-colors",
        active ? "bg-foreground/[0.07] font-medium" : "hover:bg-foreground/[0.04]",
      )}
    >
      <span className="flex w-5 shrink-0 justify-center">
        {expandable && (
          <button
            type="button"
            aria-label={expandedOpen ? "Hide sections" : "Show sections"}
            onClick={onToggle}
            className="inline-flex size-5 items-center justify-center rounded-md text-muted-foreground hover:bg-foreground/10 hover:text-foreground"
          >
            <ChevronRight className={cn("size-3.5 transition-transform", expandedOpen && "rotate-90")} />
          </button>
        )}
      </span>
      <button type="button" onClick={onClick} aria-current={active ? "page" : undefined} className="flex h-full min-w-0 flex-1 items-center gap-2 pr-1 text-left">
        <span className={cn("flex size-4 shrink-0 items-center justify-center [&_svg]:size-4", active ? "text-foreground" : "text-muted-foreground")}>{icon}</span>
        <span className="truncate">
          {chip && <span className="mr-1 tabular-nums text-muted-foreground">{chip}.</span>}
          {title}
        </span>
      </button>
      <span className="flex shrink-0 items-center gap-1 pr-1">
        {note && (
          <Tip label={note.tip} side="right">
            <span tabIndex={0} className="text-[11.5px] text-muted-foreground outline-none">{note.label}</span>
          </Tip>
        )}
        {issues > 0 && (
          <Tip label={`${issues} ${issues === 1 ? "issue" : "issues"} to fix`} side="right">
            <AlertTriangle tabIndex={0} className="size-3.5 text-primary outline-none" />
          </Tip>
        )}
        {dirty && (
          <Tip label="Unsaved changes" side="right">
            <span tabIndex={0} className="size-1.5 rounded-full bg-foreground/50 outline-none" />
          </Tip>
        )}
        {menu && (
          <span className={cn("transition-opacity", open ? "opacity-100" : "opacity-0 group-hover/row:opacity-100 group-has-[:focus-visible]/row:opacity-100")}>
            <Popover
              open={open}
              onOpenChange={setOpen}
              align="end"
              width={190}
              trigger={({ toggle }) => (
                <button type="button" aria-label="Chapter actions" onClick={toggle} className="inline-flex size-6 items-center justify-center rounded-md text-muted-foreground hover:bg-foreground/10 hover:text-foreground">
                  <EllipsisVertical className="size-4" />
                </button>
              )}
            >
              {(close) => menu(close)}
            </Popover>
          </span>
        )}
      </span>
    </div>
  );
}

function DeleteItem({ onConfirm }: { onConfirm: () => void }) {
  const [sure, setSure] = React.useState(false);
  return (
    <MenuItem
      icon={<Trash2 />}
      danger
      label={sure ? "Confirm delete" : "Delete"}
      onClick={() => (sure ? onConfirm() : setSure(true))}
    />
  );
}

function RenameField({ initial, onDone, label = "Chapter title" }: { initial: string; onDone: (t: string) => void; label?: string }) {
  const [v, setV] = React.useState(initial);
  return (
    <form
      className="py-0.5"
      onSubmit={(e) => {
        e.preventDefault();
        onDone(v.trim());
      }}
    >
      <TextInput autoFocus value={v} onChange={(e) => setV(e.target.value)} onBlur={() => onDone(v.trim())} onKeyDown={(e) => e.key === "Escape" && onDone("")} aria-label={label} />
    </form>
  );
}

function NewChapter({
  sections,
  openFor,
  onOpenChange,
  defaultSection,
  scenesSection,
  onAdd,
  nextScene,
}: {
  sections: Section[];
  /** A section's "+" opens the form with that section picked. */
  openFor: number | null;
  onOpenChange: (o: boolean) => void;
  defaultSection: number;
  scenesSection: number;
  onAdd: (title: string, kind: "scene" | "chapter", section: number) => void;
  nextScene: number;
}) {
  const [open, setOpenState] = React.useState(false);
  const [kind, setKind] = React.useState<"scene" | "chapter">("chapter");
  const [title, setTitle] = React.useState("");
  const [section, setSection] = React.useState(0);
  const [was, setWas] = React.useState<number | null>(null);
  const setOpen = (o: boolean) => {
    if (o && !open) {
      setSection(defaultSection);
      setKind(defaultSection === scenesSection ? "scene" : "chapter");
    }
    setOpenState(o);
    onOpenChange(o);
  };
  // A "+" on a section header opens the form for that section.
  if (openFor !== was) {
    setWas(openFor);
    if (openFor !== null) {
      setSection(openFor);
      setKind(openFor === scenesSection ? "scene" : "chapter");
      setOpenState(true);
    }
  }
  return (
    <Popover
      open={open}
      onOpenChange={setOpen}
      side="top"
      width={280}
      className="flex w-full"
      trigger={({ toggle }) => (
        <button type="button" onClick={toggle} aria-expanded={open} className="flex h-8 w-full items-center gap-2 rounded-lg px-2 text-[13px] text-muted-foreground hover:bg-foreground/[0.04] hover:text-foreground aria-expanded:bg-foreground/[0.07]">
          <Plus className="size-4" /> New chapter
        </button>
      )}
    >
      {(close) => (
        <form
          className="space-y-2.5 p-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!title.trim()) return;
            onAdd(title.trim(), kind, section);
            setTitle("");
            close();
          }}
        >
          <Segmented
            size="xs"
            value={kind}
            onChange={setKind}
            options={[
              { id: "chapter", label: "Chapter", icon: <FileText /> },
              { id: "scene", label: "Scene", icon: <Clapperboard /> },
            ]}
          />
          <div className="flex items-center gap-2">
            {kind === "scene" && <span className="shrink-0 text-[13px] text-muted-foreground">Scene {nextScene}:</span>}
            <TextInput autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder={kind === "scene" ? "The Wedding Feast" : "Handouts"} aria-label="Title" />
          </div>
          <label className="flex items-center gap-2 text-[13px] text-muted-foreground">
            <span className="shrink-0">Goes in</span>
            <Select value={String(section)} onChange={(e) => setSection(Number(e.target.value))} options={sections.map((x, i) => ({ value: String(i), label: x.title }))} aria-label="Section" />
          </label>
          <Button type="submit" variant="primary" disabled={!title.trim()} className="w-full">
            Add {kind}
          </Button>
        </form>
      )}
    </Popover>
  );
}
