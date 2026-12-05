import Link from "next/link";
import { BookUser, ChevronLeft } from "lucide-react";
import { SrdBrowser } from "@/components/manual/srd-library";

export const metadata = { title: "SRD reference" };

/** The whole SRD to look things up in, outside the editor. */
export default function SrdPage() {
  return (
    <main className="flex h-dvh flex-col bg-background font-sans text-foreground">
      <header className="flex h-12 shrink-0 items-center gap-2 border-b border-border px-2.5">
        <Link href="/manual" className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-[13px] font-medium text-muted-foreground hover:bg-muted">
          <ChevronLeft className="size-4" /> Manuals
        </Link>
        <span className="text-[14px] font-medium">SRD reference</span>
        <Link href="/manual/library" className="ml-auto inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-[13px] font-medium hover:bg-muted">
          <BookUser className="size-4" /> My library
        </Link>
      </header>
      <div className="mx-auto flex min-h-0 w-full max-w-6xl flex-1 flex-col border-x border-border">
        <SrdBrowser />
      </div>
    </main>
  );
}
