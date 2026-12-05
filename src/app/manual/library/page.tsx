import Link from "next/link";
import { ChevronLeft, Library } from "lucide-react";
import { MyLibrary } from "@/components/manual/my-library";

export const metadata = { title: "My library" };

/** The author's own creatures, NPCs, spells and items, beside the SRD reference. Private to this browser. */
export default function LibraryPage() {
  return (
    <main className="flex h-dvh flex-col bg-background font-sans text-foreground">
      <header className="flex h-12 shrink-0 items-center gap-2 border-b border-border px-2.5">
        <Link href="/manual" className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-[13px] font-medium text-muted-foreground hover:bg-muted">
          <ChevronLeft className="size-4" /> Manuals
        </Link>
        <span className="text-[14px] font-medium">My library</span>
        <Link href="/manual/srd" className="ml-auto inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-[13px] font-medium hover:bg-muted">
          <Library className="size-4" />
          SRD reference
        </Link>
      </header>
      <div className="mx-auto flex min-h-0 w-full max-w-7xl flex-1 flex-col border-x border-border">
        <MyLibrary />
      </div>
    </main>
  );
}
