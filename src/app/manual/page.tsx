import Link from "next/link";
import { BookOpen, FileText } from "lucide-react";
import { RavenMark } from "@/components/raven-mark";
import { parseSettings } from "@/lib/manual/render";
import { listManuals, readManual, storeKind } from "@/lib/manual/store";

export const dynamic = "force-dynamic";

export default async function ManualsPage() {
  const slugs = await listManuals();
  const manuals = (await Promise.all(slugs.map(readManual))).filter((m) => m !== null);
  const store = storeKind();
  return (
    <main className="mx-auto min-h-dvh max-w-3xl px-5 py-12" style={{ fontFamily: "var(--font-inter), system-ui, sans-serif" }}>
      <div className="flex items-center gap-3">
        <RavenMark className="size-9 text-[#c8102e]" />
        <h1 className="text-4xl font-bold uppercase tracking-tight" style={{ fontFamily: "var(--font-barlow)" }}>Manual builder</h1>
      </div>
      <p className="mt-3 max-w-xl text-[15px] text-[#5c5c5c]">
        Write the DM manuals for each Saga and get print-ready A4 pages as you type.{" "}
        {store === "github" ? "Saving commits to GitHub." : store === "files" ? "Saving writes to the files on this computer." : "Saving is off on this site, so drafts stay in your browser."}
      </p>
      <ul className="mt-8 grid gap-3">
        {manuals.map((m) => {
          const s = parseSettings(m.settings).settings;
          return (
            <li key={m.slug}>
              <Link href={`/manual/${m.slug}`} className="flex items-center gap-4 rounded border border-[#e3e1de] p-4 hover:border-[#111]">
                <BookOpen className="size-6 text-[#c8102e]" />
                <div className="min-w-0 flex-1">
                  <p className="text-xl font-bold uppercase" style={{ fontFamily: "var(--font-barlow)" }}>{s.title}</p>
                  <p className="text-[13px] text-[#5c5c5c]">{s.subtitle} · {m.chapters.length} chapters{s.version ? ` · version ${s.version}` : ""}</p>
                </div>
                <span className="text-[13px] font-semibold text-[#c8102e]">Open →</span>
              </Link>
            </li>
          );
        })}
      </ul>
      <Link href="/manual/guide" className="mt-6 inline-flex items-center gap-2 text-[14px] font-semibold underline underline-offset-4">
        <FileText className="size-4" /> Writing guide: every block and how to use it
      </Link>
      <p className="mt-10 text-[12.5px] text-[#8a8a8a]">To start a new Saga, copy the folder content/manuals/stealing-mjolnir and rename it.</p>
    </main>
  );
}
