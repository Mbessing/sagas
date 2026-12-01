import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { SITE } from "@/lib/site";

export const metadata: Metadata = pageMeta({ title: "Privacy policy", description: "How Sagas collects, uses and protects your email and data, and how to ask us to delete it.", path: "/privacy" });

const SECTIONS: [string, React.ReactNode][] = [
  ["Who we are", <>This site is run by {SITE.privacyController}. We are the data controller for the information you give us here.</>],
  ["What we collect", <>When you sign up we store your email address, the part of the site you signed up from, the style of the site you were viewing and, on the product page, the edition you chose. We don&apos;t ask for your name, address or payment details.</>],
  ["Why we use it", <>To send you the launch email for Day Zero and, if you signed up for news, a few emails a year about new one-shots and playtests. We use the sign-up details to see which parts of the site work. The legal basis is your consent.</>],
  ["Who handles it for us", <>The site is hosted by Vercel. Emails are sent with Klaviyo once our list is connected. Page visits are counted with Vercel Web Analytics, which doesn&apos;t use cookies and doesn&apos;t identify you. We never sell your data.</>],
  ["Stored on your device", <>Your browser remembers your chosen currency and site style in local storage. Nothing is sent to us from it, and you can clear it any time in your browser settings.</>],
  ["How long we keep it", <>Until you unsubscribe. Every email has an unsubscribe link, and we delete your details within 30 days after that.</>],
  ["Your rights", <>You can ask to see, correct or delete your data, or withdraw your consent at any time. If you think we handle your data wrongly, you can complain to Datatilsynet, the Danish Data Protection Agency (datatilsynet.dk).</>],
  ["Contact", SITE.contactEmail ? <>Write to {SITE.contactEmail}.</> : <>A contact email will be added here before launch.</>],
];

export default function Privacy() {
  return (
    <>
      <SiteHeader />
      <main className="gutter">
        <article className="shell flex max-w-3xl flex-col gap-8 py-14">
          <header className="flex flex-col gap-3">
            <p className="label text-primary">Privacy policy</p>
            <h1 className="display text-5xl">Your email, and nothing else.</h1>
            <p className="text-muted-foreground">Last updated 28 November 2026.</p>
          </header>
          {SECTIONS.map(([title, body]) => (
            <section key={title} className="flex flex-col gap-2 border-t pt-5">
              <h2 className="display text-2xl">{title}</h2>
              <p className="max-w-prose text-muted-foreground">{body}</p>
            </section>
          ))}
        </article>
      </main>
      <SiteFooter />
    </>
  );
}
