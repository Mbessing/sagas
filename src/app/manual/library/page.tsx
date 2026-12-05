import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { MyLibrary } from "@/components/manual/my-library";

export const metadata = { title: "Library" };

/** The Library: SRD entries and the author's own (private to this browser) in one place. */
export default async function LibraryPage({ searchParams }: { searchParams: Promise<{ [key: string]: string | string[] | undefined }> }) {
  // /manual/library?cat=conditions&open=blinded opens one entry (term links from the editor and Play mode).
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  return (
    <main className="flex h-dvh flex-col bg-background font-sans text-foreground">
      <header className="flex h-12 shrink-0 items-center gap-2 border-b border-border px-2.5">
        <Link href="/manual" className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-[13px] font-medium text-muted-foreground hover:bg-muted">
          <ChevronLeft className="size-4" /> Manuals
        </Link>
        <span className="text-[14px] font-medium">Library</span>
      </header>
      <div className="flex min-h-0 w-full flex-1">
        <MyLibrary initialCat={one(sp.cat)} initialOpen={one(sp.open)} />
      </div>
    </main>
  );
}
