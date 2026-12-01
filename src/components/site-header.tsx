import Link from "next/link";
import { RavenMark } from "./raven-mark";
import { ArrowRight } from "lucide-react";
import { SITE } from "@/lib/site";
import { MobileMenu } from "./mobile-menu";
import { NAV } from "@/lib/nav";

export function AnnouncementBar() {
  return (
    <div className="first-screen-zoom gutter bg-primary text-primary-foreground">
      <Link href="/#signup" className="shell label flex min-h-9 items-center justify-center gap-2 py-2 text-center text-[0.7rem] hover:underline">
        <span>{SITE.launchLabel}</span> <ArrowRight className="size-3.5 shrink-0" />
      </Link>
    </div>
  );
}

export function SiteHeader() {
  return (
    <>
      <AnnouncementBar />
      <header className="first-screen-zoom gutter sticky z-40 border-b bg-background/90 backdrop-blur" style={{ top: "env(safe-area-inset-top, 0px)" }}>
        <div className="shell flex h-16 items-center justify-between gap-4">
          <Link href="/" className="logo flex items-center gap-2 text-3xl" aria-label="Sagas home">
            <RavenMark className="size-[1.05em] shrink-0 text-primary" />
            Sagas
          </Link>
          <nav aria-label="Main" className="hidden items-center gap-6 md:flex">
            {NAV.map((item) => (
              <Link key={item.href} href={item.href} className="label hover:text-primary">{item.label}</Link>
            ))}
          </nav>
          <div className="flex items-center gap-1">
            <MobileMenu />
          </div>
        </div>
      </header>
    </>
  );
}
