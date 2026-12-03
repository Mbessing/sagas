"use client";

import * as React from "react";
import { ArrowDown, ArrowUp, BookMarked, FilePlus2, FileText, LayoutGrid, MoreHorizontal, Pencil, Trash2, Clapperboard } from "lucide-react";
import { cn } from "@/lib/utils";
import { headings } from "@/lib/manual/blocks";
import { SETTINGS_FILE } from "@/lib/manual/types";
import { MenuItem, Popover, Segmented, TextInput } from "./ui";

export const SCENE_H1 = /^#\s+Scene\s+(\d+)\s*[:.–-]\s*(.+)$/im;

export function chapterTitle(name: string, source: string) {
  if (name === SETTINGS_FILE) return "Title page";
  const h = source.match(/^#\s+(.+)$/m);
  return h ? h[1].trim() : name.replace(/^\d+-/, "").replace(/\.md$/, "").replace(/-/g, " ");
}

type Group = { label: string; items: string[] };

/** Front matter, scenes and back matter, read from the chapter titles. */
export function groupChapters(chapters: string[], files: Record<string, string>): Group[] {
  const isScene = (n: string) => SCENE_H1.test(files[n] ?? "");
  const first = chapters.findIndex(isScene);
  if (first < 0) return [{ label: "Chapters", items: chapters }];
  let last = first;
  chapters.forEach((n, i) => isScene(n) && (last = i));
  return [
    { label: "Before play", items: chapters.slice(0, first) },
    { label: "Scenes", items: chapters.slice(first, last + 1) },
    { label: "Back of the book", items: chapters.slice(last + 1) },
  ].filter((g) => g.items.length);
}

export function Outline({
  files,
  chapters,
  active,
  cursorLine,
  dirty,
  issueCount,
  onOpen,
  onGoToLine,
  onRename,
  onMove,
  onDelete,
  onAdd,
}: {
  files: Record<string, string>;
  chapters: string[];
  active: string;
  cursorLine: number;
  dirty: (name: string) => boolean;
  issueCount: (name: string) => number;
  onOpen: (name: string) => void;
  onGoToLine: (name: string, line: number) => void;
  onRename: (name: string, title: string) => void;
  onMove: (name: string, dir: -1 | 1) => void;
  onDelete: (name: string) => void;
  onAdd: (title: string, kind: "scene" | "chapter") => void;
}) {
  const groups = groupChapters(chapters, files);
  const [renaming, setRenaming] = React.useState<string | null>(null);

  return (
    <nav aria-label="Chapters" className="flex min-h-0 flex-1 flex-col border-r border-border bg-muted/50">
      <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-3 pt-2">
        <Row
          active={active === SETTINGS_FILE}
          dirty={dirty(SETTINGS_FILE)}
          issues={issueCount(SETTINGS_FILE)}
          icon={<BookMarked />}
          title="Title page"
          onClick={() => onOpen(SETTINGS_FILE)}
        />
        {groups.map((g) => (
          <div key={g.label} className="mt-3">
            <p className="label px-2 pb-1 text-[0.6rem] text-muted-foreground">{g.label}</p>
            <ol>
              {g.items.map((name) => {
                const src = files[name] ?? "";
                const scene = src.match(SCENE_H1);
                const glance = /^---[\s\S]*?template:\s*at-a-glance[\s\S]*?---/.test(src);
                const idx = chapters.indexOf(name);
                const isActive = active === name;
                const subs = isActive ? headings(src).filter((h) => h.level === 2) : [];
                const here = subs.filter((h) => h.line <= cursorLine).pop();
                return (
                  <li key={name}>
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
                        icon={scene ? undefined : glance ? <LayoutGrid /> : <FileText />}
                        chip={scene ? scene[1] : undefined}
                        title={scene ? scene[2].trim() : chapterTitle(name, src)}
                        onClick={() => onOpen(name)}
                        menu={(close) => (
                          <>
                            <MenuItem icon={<Pencil />} label="Rename" onClick={() => (close(), setRenaming(name))} />
                            <MenuItem icon={<ArrowUp />} label="Move up" disabled={idx === 0} onClick={() => (close(), onMove(name, -1))} />
                            <MenuItem icon={<ArrowDown />} label="Move down" disabled={idx === chapters.length - 1} onClick={() => (close(), onMove(name, 1))} />
                            <div className="my-1 h-px bg-border" />
                            <DeleteItem onConfirm={() => (close(), onDelete(name))} />
                          </>
                        )}
                      />
                    )}
                    {subs.length > 0 && (
                      <ul className="mb-1 ml-[1.4rem] border-l border-border">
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
      </div>
      <div className="border-t border-border p-2">
        <NewChapter onAdd={onAdd} nextScene={chapters.filter((n) => SCENE_H1.test(files[n] ?? "")).length + 1} />
      </div>
    </nav>
  );
}

function Row({
  active,
  dirty,
  issues,
  icon,
  chip,
  title,
  onClick,
  menu,
}: {
  active: boolean;
  dirty: boolean;
  issues: number;
  icon?: React.ReactNode;
  chip?: string;
  title: string;
  onClick: () => void;
  menu?: (close: () => void) => React.ReactNode;
}) {
  const [open, setOpen] = React.useState(false);
  return (
    <div
      className={cn(
        "group/row relative flex h-8 items-center rounded-sm text-[13px] transition-colors",
        active ? "bg-background font-semibold shadow-[0_0_0_1px_var(--border)]" : "hover:bg-background/70",
      )}
    >
      <button type="button" onClick={onClick} aria-current={active ? "page" : undefined} className="flex h-full min-w-0 flex-1 items-center gap-2 pl-2 pr-1 text-left">
        {chip ? (
          <span className={cn("label inline-flex h-4.5 min-w-4.5 shrink-0 items-center justify-center px-1 text-[0.6rem]", active ? "bg-primary text-primary-foreground" : "bg-foreground/80 text-background")}>
            {chip}
          </span>
        ) : (
          <span className="flex size-4.5 shrink-0 items-center justify-center text-muted-foreground [&_svg]:size-3.5">{icon}</span>
        )}
        <span className="truncate">{title}</span>
      </button>
      <span className="flex shrink-0 items-center gap-1 pr-1">
        {issues > 0 && (
          <span title={`${issues} to check`} className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-primary/10 px-1 text-[10px] font-semibold tabular-nums text-primary">
            {issues}
          </span>
        )}
        {dirty && <span title="Unsaved changes" className="size-1.5 rounded-full bg-primary" />}
        {menu && (
          <span className={cn("transition-opacity", open ? "opacity-100" : "opacity-0 group-hover/row:opacity-100 group-has-[:focus-visible]/row:opacity-100")}>
            <Popover
              open={open}
              onOpenChange={setOpen}
              align="end"
              width={190}
              trigger={({ toggle }) => (
                <button type="button" aria-label="Chapter actions" onClick={toggle} className="inline-flex size-6 items-center justify-center rounded-sm text-muted-foreground hover:bg-muted hover:text-foreground">
                  <MoreHorizontal className="size-4" />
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
      label={sure ? "Click again to delete" : "Delete chapter"}
      hint={sure ? "Removed for good when you save" : undefined}
      onClick={() => (sure ? onConfirm() : setSure(true))}
    />
  );
}

function RenameField({ initial, onDone }: { initial: string; onDone: (t: string) => void }) {
  const [v, setV] = React.useState(initial);
  return (
    <form
      className="py-0.5"
      onSubmit={(e) => {
        e.preventDefault();
        onDone(v.trim());
      }}
    >
      <TextInput autoFocus value={v} onChange={(e) => setV(e.target.value)} onBlur={() => onDone(v.trim())} onKeyDown={(e) => e.key === "Escape" && onDone("")} aria-label="Chapter title" />
    </form>
  );
}

function NewChapter({ onAdd, nextScene }: { onAdd: (title: string, kind: "scene" | "chapter") => void; nextScene: number }) {
  const [open, setOpen] = React.useState(false);
  const [kind, setKind] = React.useState<"scene" | "chapter">("scene");
  const [title, setTitle] = React.useState("");
  return (
    <Popover
      open={open}
      onOpenChange={setOpen}
      side="top"
      width={260}
      className="flex w-full"
      trigger={({ toggle }) => (
        <button type="button" onClick={toggle} className="flex h-8 w-full items-center gap-2 rounded-sm px-2 text-[13px] hover:bg-background">
          <FilePlus2 className="size-4 text-primary" /> New chapter
        </button>
      )}
    >
      {(close) => (
        <form
          className="space-y-2.5 p-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!title.trim()) return;
            onAdd(title.trim(), kind);
            setTitle("");
            close();
          }}
        >
          <Segmented
            size="xs"
            value={kind}
            onChange={setKind}
            options={[
              { id: "scene", label: "Scene", icon: <Clapperboard /> },
              { id: "chapter", label: "Chapter", icon: <FileText /> },
            ]}
          />
          <div className="flex items-center gap-2">
            {kind === "scene" && <span className="label shrink-0 text-[0.65rem] text-muted-foreground">Scene {nextScene}:</span>}
            <TextInput autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder={kind === "scene" ? "The Wedding Feast" : "Appendix: Handouts"} aria-label="Title" />
          </div>
          <p className="text-[11.5px] leading-snug text-muted-foreground">
            {kind === "scene" ? "Starts with scene facts and a read-aloud, after the last scene." : "A plain chapter, after the last scene."}
          </p>
          <button type="submit" disabled={!title.trim()} className="label h-8 w-full rounded-sm bg-primary text-[0.68rem] text-primary-foreground disabled:opacity-40">
            Add {kind}
          </button>
        </form>
      )}
    </Popover>
  );
}
