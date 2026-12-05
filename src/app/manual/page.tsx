import Link from "next/link";
import { BookUser, FileText, Library, Palette } from "lucide-react";
import { RavenMark } from "@/components/raven-mark";
import { parseSettings } from "@/lib/manual/render";
import { lastModified, listManuals, readManual, storeKind } from "@/lib/manual/store";
import { ManualList, type ManualRow } from "@/components/manual/manual-list";

export const dynamic = "force-dynamic";

export default async function ManualsPage({ searchParams }: { searchParams: Promise<{ new?: string }> }) {
  const startNew = (await searchParams).new === "1";
  const slugs = await listManuals();
  const manuals = (await Promise.all(slugs.map(readManual))).filter((m) => m !== null);
  const rows: ManualRow[] = await Promise.all(
    manuals.map(async (m) => {
      const s = parseSettings(m.settings).settings;
      return {
        slug: m.slug,
        title: s.title,
        subtitle: s.subtitle,
        scenes: m.chapters.filter((c) => /^#\s+Scene\s+\d+/im.test(c.source)).length,
        chapters: m.chapters.length,
        version: s.version ? String(s.version) : undefined,
        modified: await lastModified(m.slug),
      };
    }),
  );
  return (
    <main className="min-h-dvh bg-background font-sans text-foreground">
      <header className="flex h-12 items-center gap-2 border-b border-border px-2.5">
        <span className="flex size-8 items-center justify-center">
          <RavenMark className="size-5 text-primary" />
        </span>
        <span className="text-[14px] font-medium">Manuals</span>
        <Link href="/manual/themes" className="ml-auto inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-[13px] font-medium hover:bg-muted">
          <Palette className="size-4" /> Themes
        </Link>
        <Link href="/manual/srd" className=" inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-[13px] font-medium hover:bg-muted">
          <Library className="size-4" /> SRD reference
        </Link>
        <Link href="/manual/library" className=" inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-[13px] font-medium hover:bg-muted">
          <BookUser className="size-4" /> My library
        </Link>
        <Link href="/manual/guide" className=" inline-flex h-8 items-center gap-1.5 rounded-lg border border-border px-3 text-[13px] font-medium hover:bg-muted">
          <FileText className="size-4" /> Writing guide
        </Link>
      </header>

      <div className="mx-auto max-w-3xl px-5 py-12">
        <h1 className="display text-4xl">DM manuals.</h1>

        <ManualList rows={rows} startNew={startNew} canSave={storeKind() !== "read-only"} />
      </div>
    </main>
  );
}
