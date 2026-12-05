"use client";

import * as React from "react";
import { Button, Dialog, Field, Select, TextInput } from "./ui";

type Chapter = { file: string; title: string };
type ManualInfo = { slug: string; title: string; chapters: Chapter[] };
type Index = { store: string; manuals: ManualInfo[] };

const LAST_KEY = "sagas-add-to-manual";
const NEW = "__new__";

/** Where an entry of this kind usually goes: a back-of-book chapter of that name. */
const HOME: Record<string, { re: RegExp; title: string }> = {
  statblock: { re: /creature|monster|bestiary/i, title: "Creatures" },
  spell: { re: /spell/i, title: "Spells" },
  item: { re: /item|treasure|equipment|loot/i, title: "Items" },
  npc: { re: /npc|character|people|cast/i, title: "Characters" },
  character: { re: /npc|character|people|cast/i, title: "Characters" },
  location: { re: /location|place/i, title: "Locations" },
  faction: { re: /faction/i, title: "Factions" },
  trap: { re: /trap|hazard/i, title: "Traps and hazards" },
  handout: { re: /handout/i, title: "Handouts" },
  encounter: { re: /encounter|scene/i, title: "Encounters" },
};
const homeOf = (kind: string) => HOME[kind] ?? { re: /appendix|reference/i, title: "Reference" };

const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[\s_]+/g, "-")
    .slice(0, 40) || "chapter";

/** A new chapter goes last: one number past the highest. */
function newFile(chapters: Chapter[], title: string) {
  const top = Math.max(0, ...chapters.map((c) => Number(c.file.match(/^(\d+)/)?.[1] ?? 0)));
  return `${String(Math.min(top + 1, 99)).padStart(2, "0")}-${slugify(title)}.md`;
}

let cached: Promise<Index> | null = null;
const loadIndex = (fresh = false) => {
  if (!cached || fresh) cached = fetch("/api/manual").then((r) => (r.ok ? r.json() : Promise.reject(new Error("Couldn't load your manuals."))));
  return cached;
};

/**
 * Adds a Library entry to the end of a chapter in one of your manuals (or to a new chapter),
 * exactly as Insert › From the Library would. Remembers the last place used.
 */
export function AddToManual({ entry, open, onClose, onAdded }: { entry: { name: string; kind: string; block: string }; open: boolean; onClose: () => void; onAdded: (text: string, href: string) => void }) {
  const [index, setIndex] = React.useState<Index | null>(null);
  const [error, setError] = React.useState("");
  const [slug, setSlug] = React.useState("");
  const [file, setFile] = React.useState("");
  const [title, setTitle] = React.useState("");
  const [busy, setBusy] = React.useState(false);

  /** The chapter an entry of this kind should go to in this manual: last used, else a matching chapter, else a new one. */
  const pickFor = React.useCallback(
    (m: ManualInfo | undefined) => {
      const home = homeOf(entry.kind);
      setTitle(home.title);
      if (!m) return setFile("");
      let last: { slug?: string; files?: Record<string, string> } = {};
      try {
        last = JSON.parse(localStorage.getItem(LAST_KEY) ?? "{}");
      } catch {}
      const remembered = last.files?.[`${m.slug}:${entry.kind}`];
      const hit = m.chapters.find((c) => c.file === remembered) ?? m.chapters.find((c) => home.re.test(c.title));
      setFile(hit ? hit.file : NEW);
    },
    [entry.kind],
  );

  React.useEffect(() => {
    if (!open) return;
    let live = true;
    loadIndex(true)
      .then((ix) => {
        if (!live) return;
        setIndex(ix);
        let last: { slug?: string } = {};
        try {
          last = JSON.parse(localStorage.getItem(LAST_KEY) ?? "{}");
        } catch {}
        const m = ix.manuals.find((x) => x.slug === last.slug) ?? ix.manuals[0];
        setSlug(m?.slug ?? "");
        pickFor(m);
      })
      .catch((e: Error) => live && setError(e.message));
    return () => {
      live = false;
    };
  }, [open, pickFor]);

  const manual = index?.manuals.find((m) => m.slug === slug);
  const readOnly = index?.store === "read-only";

  const add = async () => {
    if (!manual) return;
    setBusy(true);
    setError("");
    try {
      const target = file === NEW ? newFile(manual.chapters, title || homeOf(entry.kind).title) : file;
      // Read the chapter as saved now, so nothing written since the list loaded is lost.
      const res = await fetch(`/api/manual/${manual.slug}`);
      if (!res.ok) throw new Error("Couldn't open that manual.");
      const m = (await res.json()) as { chapters: { name: string; source: string }[] };
      const was = m.chapters.find((c) => c.name === target)?.source;
      const block = entry.block.trimEnd();
      const source = was === undefined ? `# ${title.trim() || homeOf(entry.kind).title}\n\n${block}\n` : `${was.trimEnd()}\n\n${block}\n`;
      const save = await fetch(`/api/manual/${manual.slug}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ file: target, source }) });
      if (!save.ok) throw new Error(((await save.json().catch(() => ({}))) as { error?: string }).error ?? "Couldn't save.");
      let last: { files?: Record<string, string> } = {};
      try {
        last = JSON.parse(localStorage.getItem(LAST_KEY) ?? "{}");
      } catch {}
      localStorage.setItem(LAST_KEY, JSON.stringify({ slug: manual.slug, files: { ...last.files, [`${manual.slug}:${entry.kind}`]: target } }));
      const chTitle = was === undefined ? title.trim() || homeOf(entry.kind).title : (manual.chapters.find((c) => c.file === target)?.title ?? target);
      onAdded(`Added ${entry.kind === "encounter" ? "the encounter" : entry.name} to ${chTitle} in ${manual.title}.`, `/manual/${manual.slug}?chapter=${encodeURIComponent(target)}`);
      onClose();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog
      open={open}
      title="Add to manual"
      subtitle={entry.name}
      onClose={onClose}
      width={440}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" onClick={add} disabled={!manual || busy || readOnly || (file === NEW && !title.trim())}>
            {busy ? "Adding…" : "Add"}
          </Button>
        </>
      }
    >
      {!index && !error ? (
        <p className="text-[13px] text-muted-foreground">Loading…</p>
      ) : (
        <div className="space-y-3">
          {index && !index.manuals.length && <p className="text-[13px] text-muted-foreground">No manuals yet.</p>}
          {manual && (
            <>
              <Field label="Manual">
                <Select
                  value={slug}
                  onChange={(e) => (setSlug(e.target.value), pickFor(index?.manuals.find((m) => m.slug === e.target.value)))}
                  options={index!.manuals.map((m) => ({ value: m.slug, label: m.title }))}
                />
              </Field>
              <Field label="Chapter">
                <Select value={file} onChange={(e) => setFile(e.target.value)} options={[...manual.chapters.map((c) => ({ value: c.file, label: c.title })), { value: NEW, label: "New chapter…" }]} />
              </Field>
              {file === NEW && (
                <Field label="Chapter title">
                  <TextInput value={title} onChange={(e) => setTitle(e.target.value)} autoFocus />
                </Field>
              )}
            </>
          )}
          {readOnly && <p className="text-[13px] text-muted-foreground">This copy of the builder can&apos;t save.</p>}
          {error && <p className="text-[13px] text-destructive">{error}</p>}
        </div>
      )}
    </Dialog>
  );
}
