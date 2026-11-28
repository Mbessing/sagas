import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";

export function SiteHeader() {
  return (
    <header
      className="sticky z-40 border-b bg-background/90 backdrop-blur"
      style={{ top: "env(safe-area-inset-top, 0px)" }}
    >
      <div className="shell gutter flex h-16 items-center justify-between gap-4">
        <Link href="/" className="display text-3xl" aria-label="Sagas home">
          Sagas
        </Link>
        <nav aria-label="Main" className="hidden items-center gap-6 md:flex">
          <Link href="/#inside" className="label hover:text-primary">What&apos;s inside</Link>
          <Link href="/#editions" className="label hover:text-primary">Editions</Link>
          <Link href="/#outfitter" className="label hover:text-primary">Outfitter</Link>
          <Link href="/#faq" className="label hover:text-primary">FAQ</Link>
        </nav>
        <div className="flex items-center gap-2">
          <Button asChild size="sm" className="hidden sm:inline-flex">
            <Link href="/#signup">Join the list</Link>
          </Button>
          <Button variant="ghost" size="icon" aria-label="Basket (empty)">
            <ShoppingBag />
          </Button>
        </div>
      </div>
    </header>
  );
}
