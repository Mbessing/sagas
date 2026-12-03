import { promises as fs } from "node:fs";
import path from "node:path";
import Link from "next/link";
import MarkdownIt from "markdown-it";
import { RavenMark } from "@/components/raven-mark";

export default async function GuidePage() {
  const src = await fs.readFile(path.join(process.cwd(), "content", "manuals", "GUIDE.md"), "utf8");
  const html = new MarkdownIt({ typographer: true }).render(src);
  return (
    <main className="mx-auto max-w-2xl px-5 py-12" style={{ fontFamily: "var(--font-inter), system-ui, sans-serif" }}>
      <Link href="/manual" className="flex items-center gap-2 text-[13px] font-semibold uppercase tracking-[0.14em]" style={{ fontFamily: "var(--font-barlow)" }}>
        <RavenMark className="size-5 text-[#c8102e]" /> Manual builder
      </Link>
      <article
        className="mt-6 text-[15px] leading-relaxed text-[#111] [&_code]:rounded [&_code]:bg-[#f2f1ef] [&_code]:px-1 [&_code]:text-[13px] [&_h1]:mb-4 [&_h1]:text-5xl [&_h1]:font-bold [&_h1]:uppercase [&_h1]:[font-family:var(--font-barlow)] [&_h2]:mb-2 [&_h2]:mt-10 [&_h2]:border-b-2 [&_h2]:border-[#c8102e] [&_h2]:pb-1 [&_h2]:text-2xl [&_h2]:font-bold [&_h2]:uppercase [&_h2]:[font-family:var(--font-barlow)] [&_h3]:mb-1 [&_h3]:mt-6 [&_h3]:font-semibold [&_h3]:text-[#c8102e] [&_li]:my-1 [&_p]:my-3 [&_pre]:my-3 [&_pre]:overflow-x-auto [&_pre]:rounded [&_pre]:bg-[#f7f6f4] [&_pre]:p-3 [&_pre_code]:bg-transparent [&_pre_code]:p-0 [&_ul]:list-disc [&_ul]:pl-5"
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </main>
  );
}
