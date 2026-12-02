import * as React from "react";
import Link from "next/link";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { COMPANY, LEGAL_UPDATED, type Fact } from "@/lib/company";

export type LegalSection = { id: string; title: string; body: React.ReactNode };

/**
 * One fact from src/lib/company.ts. Placeholders are highlighted with a dashed outline
 * (hover says so) so a dummy value is never mistaken for a real one.
 */
export function F({ f }: { f: Fact | null | undefined }) {
  if (!f) return null;
  if (!f.placeholder) return <>{f.value}</>;
  return (
    <mark title="Placeholder: replace before the shop opens" className="rounded-sm bg-primary/10 px-1 text-foreground outline-1 outline-primary/50 outline-dashed">
      {f.value}
    </mark>
  );
}

/** Inline link styled like the rest of the legal text. */
export function L({ href, children }: { href: string; children: React.ReactNode }) {
  const cls = "text-foreground underline underline-offset-4 hover:text-primary";
  return href.startsWith("/") ? (
    <Link href={href} className={cls}>{children}</Link>
  ) : (
    <a href={href} className={cls} target="_blank" rel="noopener">{children}</a>
  );
}

export function Email() {
  return <a href={`mailto:${COMPANY.email.value}`} className="text-foreground underline underline-offset-4 hover:text-primary"><F f={COMPANY.email} /></a>;
}

/** Shared layout for Terms of sale, Returns, Privacy and Cookies. */
export function LegalPage({
  label,
  title,
  intro,
  sections,
  children,
  toc = true,
}: {
  label: string;
  title: string;
  intro: React.ReactNode;
  sections: LegalSection[];
  children?: React.ReactNode;
  toc?: boolean;
}) {
  return (
    <>
      <SiteHeader />
      <main className="gutter">
        <article className="shell flex max-w-3xl flex-col gap-8 py-14">
          <header className="flex flex-col gap-3">
            <p className="label text-primary">{label}</p>
            <h1 className="display text-5xl text-balance">{title}</h1>
            <p className="text-muted-foreground">Last updated {LEGAL_UPDATED}.</p>
            <div className="max-w-prose text-lg text-muted-foreground">{intro}</div>
          </header>
          {toc && sections.length > 4 && (
            <nav aria-label="On this page" className="surface flex flex-col gap-2 p-5">
              <p className="label">On this page</p>
              <ol className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
                {sections.map((s, i) => (
                  <li key={s.id}>
                    <a href={`#${s.id}`} className="text-muted-foreground hover:text-foreground">{i + 1}. {s.title}</a>
                  </li>
                ))}
              </ol>
            </nav>
          )}
          {sections.map((s, i) => (
            <section key={s.id} id={s.id} className="flex scroll-mt-24 flex-col gap-3 border-t pt-5">
              <h2 className="display text-2xl">{toc && sections.length > 4 ? `${i + 1}. ` : ""}{s.title}</h2>
              <div className="legal-body flex max-w-prose flex-col gap-3 text-muted-foreground">{s.body}</div>
            </section>
          ))}
          {children}
        </article>
      </main>
      <SiteFooter />
    </>
  );
}
