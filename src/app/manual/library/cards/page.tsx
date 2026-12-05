import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { PrintCards } from "@/components/manual/print-cards";

export const metadata = { title: "Print cards" };

/** Print-and-play cards from the Library: spells, items and conditions, nine to a sheet. */
export default function PrintCardsPage() {
  return (
    <main className="flex h-dvh flex-col bg-background font-sans text-foreground">
      <header className="flex h-12 shrink-0 items-center gap-2 border-b border-border px-2.5">
        <Link href="/manual/library" className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-[13px] font-medium text-muted-foreground hover:bg-muted">
          <ChevronLeft className="size-4" /> Library
        </Link>
        <span className="text-[14px] font-medium">Print cards</span>
      </header>
      <PrintCards />
    </main>
  );
}
