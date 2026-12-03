import Link from "next/link";
import { ArrowRight, FileText, Plus } from "lucide-react";
import { RavenMark } from "@/components/raven-mark";
import { parseSettings } from "@/lib/manual/render";
import { listManuals, readManual } from "@/lib/manual/store";

export const dynamic = "force-dynamic";

export default async function ManualsPage() {
  const slugs = await listManuals();
  const manuals = (await Promise.all(slugs.map(readManual))).filter((m) => m !== null);
  return (
    <main className="min-h-dvh bg-background font-sans text-foreground">
      <header className="flex h-12 items-center gap-2 border-b border-border px-2.5">
        <span className="flex size-8 items-center justify-center">
          <RavenMark className="size-5 text-primary" />
        </span>
        <span className="text-[14px] font-medium">Manuals</span>
        <Link href="/manual/guide" className="ml-auto inline-flex h-8 items-center gap-1.5 rounded-lg border border-border px-3 text-[13px] font-medium hover:bg-muted">
          <FileText className="size-4" /> Writing guide
        </Link>
      </header>

      <div className="mx-auto max-w-5xl px-5 py-12">
        <h1 className="display text-4xl">DM manuals.</h1>

        <ul className="mt-8 grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-4">
          {manuals.map((m) => {
            const s = parseSettings(m.settings).settings;
            const scenes = m.chapters.filter((c) => /^#\s+Scene\s+\d+/im.test(c.source)).length;
            return (
              <li key={m.slug}>
                <Link href={`/manual/${m.slug}`} className="group block">
                  {/* A small version of the title page. */}
                  <div className="relative flex aspect-[210/297] flex-col justify-between overflow-hidden bg-[#0b0b0c] p-4 text-white shadow-[0_1px_2px_rgb(0_0_0/0.12),0_14px_30px_-14px_rgb(0_0_0/0.45)] transition-transform group-hover:-translate-y-0.5">
                    <RavenMark className="size-6 text-primary" />
                    <div>
                      {s.series && <p className="label text-[0.55rem] text-white/60">{s.series}</p>}
                      <p className="display mt-1 text-[1.6rem] leading-[0.95]">{s.title}</p>
                      {s.subtitle && <p className="label mt-2 text-[0.6rem] text-primary">{s.subtitle}</p>}
                    </div>
                  </div>
                  <p className="mt-3 flex items-center gap-1 text-[14px] font-medium">
                    {s.title} <ArrowRight className="size-3.5 opacity-0 transition-opacity group-hover:opacity-100" />
                  </p>
                  <p className="text-[12.5px] text-muted-foreground">
                    {scenes ? `${scenes} scenes · ` : ""}
                    {m.chapters.length} chapters{s.version ? ` · v${s.version}` : ""}
                  </p>
                </Link>
              </li>
            );
          })}
          <li
            title="Copy a folder in content/manuals and rename it"
            className="flex aspect-[210/297] flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border text-[13px] text-muted-foreground"
          >
            <Plus className="size-5" />
            New Saga
          </li>
        </ul>
      </div>
    </main>
  );
}
