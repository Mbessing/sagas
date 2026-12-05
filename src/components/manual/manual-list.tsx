"use client";

import { CREDITS_STARTER } from "@/lib/manual/types";
import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Download, Ellipsis, Link2, Plus, Search, Trash2 } from "lucide-react";
import { Button, Dialog, IconButton, MenuItem, Popover } from "./ui";

export type ManualRow = { slug: string; title: string; subtitle?: string; scenes: number; chapters: number; version?: string; modified: string | null };

const ago = (iso: string | null) => {
  if (!iso) return "–";
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  const fmt = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  if (s < 3600) return fmt.format(-Math.max(1, Math.round(s / 60)), "minute");
  if (s < 86400) return fmt.format(-Math.round(s / 3600), "hour");
  if (s < 86400 * 30) return fmt.format(-Math.round(s / 86400), "day");
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
};

/** All manuals as a simple searchable list, newest change first. */
export function ManualList({ rows, startNew = false, canSave = true }: { rows: ManualRow[]; startNew?: boolean; canSave?: boolean }) {
  const [q, setQ] = React.useState("");
  // File › New manual in the editor lands here with the form already open.
  const [newOpen, setNewOpen] = React.useState(startNew);
  const [deleting, setDeleting] = React.useState<ManualRow | null>(null);
  const shown = rows
    .filter((r) => !q || `${r.title} ${r.subtitle ?? ""} ${r.slug}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => (b.modified ?? "").localeCompare(a.modified ?? ""));
  return (
    <>
      <div className="mt-8 flex items-center gap-3">
        <label className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search manuals"
            className="h-9 w-full rounded-lg border border-border bg-background pl-9 pr-3 text-[14px] outline-none placeholder:text-muted-foreground focus:border-foreground/40"
          />
        </label>
        <Popover
          align="end"
          width={300}
          open={newOpen}
          onOpenChange={setNewOpen}
          trigger={({ toggle, open }) => (
            <Button variant="primary" onClick={toggle} aria-expanded={open} className="h-9">
              <Plus /> New manual
            </Button>
          )}
        >
          {() => <NewManual taken={rows.map((r) => r.slug)} canSave={canSave} />}
        </Popover>
      </div>
      <table className="mt-4 w-full text-left text-[14px]">
        <thead>
          <tr className="border-b border-border text-[12.5px] text-muted-foreground">
            <th className="py-2 pr-4 font-medium">Title</th>
            <th className="hidden py-2 pr-4 font-medium sm:table-cell">Contents</th>
            <th className="hidden py-2 pr-4 font-medium sm:table-cell">Version</th>
            <th className="py-2 font-medium">Last changed</th>
            <th className="w-10" />
          </tr>
        </thead>
        <tbody>
          {shown.map((r) => (
            <tr key={r.slug} className="group border-b border-border hover:bg-muted/60">
              <td className="py-0 pr-4">
                <Link href={`/manual/${r.slug}`} className="block py-3 font-medium">
                  {r.title}
                  {r.subtitle && <span className="ml-2 font-normal text-muted-foreground">{r.subtitle}</span>}
                </Link>
              </td>
              <td className="hidden pr-4 text-muted-foreground sm:table-cell">
                {r.scenes ? `${r.scenes} scenes · ` : ""}
                {r.chapters} chapters
              </td>
              <td className="hidden pr-4 tabular-nums text-muted-foreground sm:table-cell">{r.version ?? "–"}</td>
              <td className="tabular-nums text-muted-foreground">{ago(r.modified)}</td>
              <td className="text-right">
                <RowMenu row={r} canSave={canSave} onDelete={() => setDeleting(r)} />
              </td>
            </tr>
          ))}
          {!shown.length && (
            <tr>
              <td colSpan={5} className="py-6 text-[13px] text-muted-foreground">
                No manual matches “{q}”.
              </td>
            </tr>
          )}
        </tbody>
      </table>
      <DeleteManual row={deleting} onClose={() => setDeleting(null)} />
    </>
  );
}

/** Per-manual actions: share a link, download the PDF, delete. */
function RowMenu({ row, canSave, onDelete }: { row: ManualRow; canSave: boolean; onDelete: () => void }) {
  const [copied, setCopied] = React.useState(false);
  return (
    <Popover
      align="end"
      width={220}
      trigger={({ toggle, open }) => (
        <IconButton label="More" onClick={toggle} aria-expanded={open} className="opacity-60 group-hover:opacity-100 aria-expanded:opacity-100">
          <Ellipsis />
        </IconButton>
      )}
    >
      {(close) => (
        <div className="grid p-1">
          <MenuItem
            icon={<Link2 />}
            label={copied ? "Link copied" : "Copy link"}
            onClick={() => {
              navigator.clipboard.writeText(new URL(`/manual/${row.slug}`, location.href).toString());
              setCopied(true);
              setTimeout(() => {
                setCopied(false);
                close();
              }, 900);
            }}
          />
          <MenuItem
            icon={<Download />}
            label="Download PDF"
            onClick={() => {
              // The server makes the file; the browser downloads it and stays on this page.
              const a = Object.assign(document.createElement("a"), { href: `/api/manual/${row.slug}/pdf?variant=playtest`, download: "" });
              a.click();
              close();
            }}
          />
          <MenuItem
            icon={<Trash2 />}
            label="Delete…"
            danger
            disabled={!canSave}
            onClick={() => {
              close();
              onDelete();
            }}
          />
        </div>
      )}
    </Popover>
  );
}

function DeleteManual({ row, onClose }: { row: ManualRow | null; onClose: () => void }) {
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const remove = async () => {
    if (!row) return;
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/manual/${row.slug}`, { method: "DELETE" });
    setBusy(false);
    if (!res.ok) {
      setError((await res.json().catch(() => ({}))).error ?? "Could not delete the manual.");
      return;
    }
    onClose();
    router.refresh();
  };
  return (
    <Dialog
      open={!!row}
      title="Delete manual"
      onClose={onClose}
      width={420}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" onClick={remove} disabled={busy}>
            {busy ? "Deleting…" : "Delete"}
          </Button>
        </>
      }
    >
      <p className="text-[14px]">
        Delete <strong>{row?.title}</strong> with all its chapters and pictures? It stays in the site&apos;s history, so it can be brought back.
      </p>
      {error && <p className="mt-2 text-[12.5px] text-primary">{error}</p>}
    </Dialog>
  );
}

const slugify = (t: string) =>
  t
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);

/** Makes a new manual with the Sagas defaults: a title page and a first chapter. */
function NewManual({ taken, canSave }: { taken: string[]; canSave: boolean }) {
  const router = useRouter();
  const [title, setTitle] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<{ message: string; detail?: string } | null>(null);
  const slug = slugify(title);
  const clash = taken.includes(slug);
  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!slug || clash) return;
    setBusy(true);
    setError(null);
    const files: [string, string][] = [
      ["manual.yml", `title: ${JSON.stringify(title.trim())}\nsubtitle: DM manual\nplayers: 3–6\nversion: "0.1"\n`],
      ["01-introduction.md", "# Introduction\n\nWhat this Saga is about, in two or three sentences.\n"],
      ["99-credits.md", CREDITS_STARTER],
    ];
    try {
      for (const [file, source] of files) {
        const res = await fetch(`/api/manual/${slug}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ file, source }) });
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw Object.assign(new Error(data.error ?? "Could not create the manual."), { detail: data.detail });
        }
      }
      router.push(`/manual/${slug}`);
    } catch (err) {
      setError({ message: (err as Error).message, detail: (err as { detail?: string }).detail });
      setBusy(false);
    }
  };
  return (
    <form onSubmit={create} className="grid gap-2 p-2">
      {!canSave && (
        <div className="rounded-md bg-muted px-2.5 py-2 text-[12px]">
          <p>Saving isn&apos;t set up on this site yet, so new manuals can&apos;t be created here.</p>
          <details className="mt-1 text-muted-foreground">
            <summary className="cursor-pointer select-none">Details</summary>
            <p className="mt-1">Set MANUAL_GITHUB_TOKEN (a fine-grained GitHub token with Contents: read and write on this repository) and MANUAL_PASSWORD in the Vercel project settings, then redeploy.</p>
          </details>
        </div>
      )}
      <label className="text-[12.5px] font-medium" htmlFor="new-manual-title">
        Title
      </label>
      <input
        id="new-manual-title"
        autoFocus
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Nine Days Dead"
        className="h-9 rounded-lg border border-border bg-background px-3 text-[14px] outline-none placeholder:text-muted-foreground focus:border-foreground/40"
      />
      {clash && <p className="text-[12px] text-primary">A manual with that name already exists.</p>}
      {error && (
        <div className="text-[12px]">
          <p className="text-primary">{error.message}</p>
          {error.detail && (
            <details className="mt-1 text-muted-foreground">
              <summary className="cursor-pointer select-none">Details</summary>
              <p className="mt-1">{error.detail}</p>
            </details>
          )}
        </div>
      )}
      <Button variant="primary" type="submit" disabled={!canSave || !slug || clash || busy} className="mt-1 justify-center">
        {busy ? "Creating…" : "Create"}
      </Button>
    </form>
  );
}
