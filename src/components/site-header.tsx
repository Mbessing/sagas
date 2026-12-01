import Link from "next/link";
import { RavenMark } from "./raven-mark";
import { ArrowRight } from "lucide-react";
import { KS, KS_TARGET, PRE, SHOP } from "@/lib/site";
import { CartButton } from "@/components/cart";
import { Staged } from "@/components/staged";
import { MobileMenu } from "./mobile-menu";
import { NavDropdown } from "./nav-dropdown";
import { SagaPoster } from "./sections";
import { Button } from "./ui/button";
import { NAV } from "@/lib/nav";
import { SAGAS } from "@/lib/products";

const BANNER = "shell label flex min-h-9 items-center justify-center gap-2 py-2 text-center text-[0.7rem] hover:underline";

export function AnnouncementBar() {
  return (
    <div className="first-screen-zoom gutter bg-primary text-primary-foreground">
      <Staged
        pre={<Link href={PRE.bannerHref} className={BANNER}><span>{PRE.launchLabel}</span> <ArrowRight className="size-3.5 shrink-0" /></Link>}
        ks={<Link href={KS.bannerHref} {...KS_TARGET} className={BANNER}><span>{KS.launchLabel}</span> <ArrowRight className="size-3.5 shrink-0" /></Link>}
        shop={<Link href={SHOP.bannerHref} className={BANNER}><span>{SHOP.launchLabel}</span> <ArrowRight className="size-3.5 shrink-0" /></Link>}
      />
    </div>
  );
}

/** The dropdown panel: the three Sagas as cards (poster, theme, title, hook), each linking to its page. */
function SagasPanel() {
  return (
    <div className="surface grid w-[40rem] grid-cols-3 gap-3 p-3 shadow-2xl">
      {SAGAS.map((s) => (
        <Link key={s.handle} href={`/one-shots/${s.handle}`} className="group flex flex-col gap-2 rounded-md p-2 hover:bg-muted">
          <div className="overflow-hidden rounded-sm">
            <div className="transition-transform duration-300 group-hover:scale-[1.03]"><SagaPoster saga={s} crop sizes="200px" /></div>
          </div>
          <span className="label text-[0.65rem] text-primary">{s.theme}</span>
          <span className="display text-xl leading-none group-hover:text-primary">{s.title}</span>
          <span className="text-xs leading-snug text-muted-foreground">{s.hook}</span>
        </Link>
      ))}
    </div>
  );
}

/** The same three Sagas as compact rows for the phone menu. */
function SagasList() {
  return (
    <ul className="flex flex-col gap-2">
      {SAGAS.map((s) => (
        <li key={s.handle}>
          <Link href={`/one-shots/${s.handle}`} className="flex items-center gap-3 rounded-md border p-2 active:bg-muted">
            <div className="w-14 shrink-0 overflow-hidden rounded-sm"><SagaPoster saga={s} crop sizes="56px" /></div>
            <div className="min-w-0">
              <span className="label block text-[0.65rem] text-primary">{s.theme}</span>
              <span className="display block text-2xl leading-none">{s.title}</span>
            </div>
          </Link>
        </li>
      ))}
    </ul>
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
          <div className="flex items-center gap-6">
            <nav aria-label="Main" className="hidden items-center gap-6 md:flex">
              {NAV.map((item) =>
                "dropdown" in item ? (
                  <NavDropdown key={item.href} href={item.href} label={item.label}><SagasPanel /></NavDropdown>
                ) : (
                  <Link key={item.href} href={item.href} className="label hover:text-primary">{item.label}</Link>
                ),
              )}
            </nav>
            {/* Always visible, phones too (Countdown keeps "Book" in the bar for the same reason). */}
            <div className="flex items-center gap-1">
              <Staged
                pre={<Button asChild size="sm" className="md:h-10 md:px-4"><Link href="/#signup">{PRE.ctaShort}</Link></Button>}
                ks={<Button asChild size="sm" className="md:h-10 md:px-4"><a href={KS.kickstarterUrl!} {...KS_TARGET}>{KS.ctaShort}</a></Button>}
                shop={<><CartButton /><Button asChild size="sm" className="md:h-10 md:px-4"><Link href="/#whats-in-the-box">{SHOP.ctaShort}</Link></Button></>}
              />
              <MobileMenu sagas={<SagasList />} />
            </div>
          </div>
        </div>
      </header>
    </>
  );
}
