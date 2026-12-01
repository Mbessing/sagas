import type { Metadata } from "next";
import { ArrowRight, Dice5, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { BoxLid } from "@/components/box-lid";
import { ExplainerVideo } from "@/components/explainer-video";
import { SiteHeader } from "@/components/site-header";
import { ColorSwatches, LidSwatches, StyleCards, TokenCode } from "@/components/token-swatches";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { Input, Label, Textarea } from "@/components/ui/input";

/** Internal tool: kept out of search results. */
export const metadata: Metadata = { title: "Design system", robots: { index: false, follow: false }, alternates: { canonical: "/design-system" } };

const NAV = [
  ["styles", "Styles"],
  ["colour", "Colour"],
  ["type", "Type"],
  ["shape", "Shape"],
  ["buttons", "Buttons"],
  ["forms", "Forms"],
  ["badges", "Badges"],
  ["cards", "Cards"],
  ["packaging", "Packaging"],
  ["voice", "Voice"],
  ["tokens", "Tokens"],
] as const;

function Block({ id, title, intro, children }: { id: string; title: string; intro?: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-24 border-t py-12">
      <div className="mb-8 flex max-w-2xl flex-col gap-2">
        <h2 className="display text-4xl">{title}</h2>
        {intro && <p className="text-muted-foreground">{intro}</p>}
      </div>
      {children}
    </section>
  );
}

function Spec({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-3 border-b py-5 md:grid-cols-[180px_1fr] md:items-center">
      <p className="label text-muted-foreground">{label}</p>
      <div className="flex min-w-0 flex-wrap items-center gap-3">{children}</div>
    </div>
  );
}

const TYPE_SCALE = [
  ["Display XL", "display text-6xl sm:text-7xl", "Hero headline"],
  ["Display L", "display text-5xl", "Section titles"],
  ["Display M", "display text-3xl", "Card and product titles"],
  ["Display S", "display text-2xl", "Small headings, FAQ"],
  ["Body L", "text-lg", "Intros"],
  ["Body", "text-base", "Running text"],
  ["Body S", "text-sm", "Notes and help text"],
  ["Label", "label", "Buttons, eyebrows, meta"],
] as const;

export default function DesignSystem() {
  return (
    <>
      <SiteHeader />
      <main className="gutter pb-32">
        <div className="shell">
          <header className="flex flex-col gap-4 py-12">
            <p className="label text-primary">Sagas · Design system · v0.1</p>
            <h1 className="display text-5xl sm:text-7xl">Every part of Sagas, in one place.</h1>
            <p className="max-w-2xl text-lg text-muted-foreground">
              Colours, type, buttons, forms and packaging, drawn live from the same tokens as the website. Switch
              style in the bar at the bottom and everything on this page changes with it.
            </p>
            <nav aria-label="Sections" className="flex flex-wrap gap-2 pt-2">
              {NAV.map(([id, name]) => (
                <Button key={id} asChild size="sm" variant="ghost" className="border">
                  <a href={`#${id}`}>{name}</a>
                </Button>
              ))}
            </nav>
          </header>

          <Block id="styles" title="Styles" intro="Four complete looks built on one set of token names. Vanguard Day is the default.">
            <StyleCards />
          </Block>

          <Block id="colour" title="Colour" intro="Token names match shadcn/ui, so every shadcn component works with any Sagas style.">
            <ColorSwatches />
          </Block>

          <Block id="type" title="Type" intro="One display face for headlines and one body face for everything you read. Labels carry buttons and small caps text.">
            <div className="flex flex-col">
              {TYPE_SCALE.map(([name, cls, use]) => (
                <div key={name} className="grid gap-2 border-b py-5 md:grid-cols-[180px_1fr] md:items-baseline">
                  <div>
                    <p className="label">{name}</p>
                    <p className="text-xs text-muted-foreground">{use}</p>
                  </div>
                  <p className={`${cls} min-w-0 break-words`}>Get to Kastellet before six</p>
                </div>
              ))}
            </div>
          </Block>

          <Block id="shape" title="Shape" intro="Corner radius, borders and shadow come from the style, so a card is sharp in Vanguard and softer in Red Dragon.">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div className="flex flex-col gap-2"><div className="h-20 rounded-sm border-2 border-foreground" /><p className="label">radius-sm</p></div>
              <div className="flex flex-col gap-2"><div className="h-20 rounded-lg border-2 border-foreground" /><p className="label">radius</p></div>
              <div className="flex flex-col gap-2"><div className="h-20 rounded-xl border-2 border-foreground" /><p className="label">radius-xl</p></div>
              <div className="flex flex-col gap-2"><div className="surface h-20" /><p className="label">surface + shadow</p></div>
            </div>
          </Block>

          <Block id="sections" title="Sections" intro="One rule for page backgrounds, so every page has the same rhythm.">
            <div className="flex flex-col gap-4">
              <ol className="flex flex-col overflow-hidden rounded-md border text-sm">
                {[
                  ["Hero", "The only gradient on the page.", "bg-[radial-gradient(ellipse_at_top,var(--primary)_-60%,transparent_70%)]"],
                  ["Section", "Base: bg-background.", "bg-background"],
                  ["Section", "Raised: bg-muted/40.", "bg-muted/40"],
                  ["Section", "Base again, and so on.", "bg-background"],
                  ["Signup band", "The only accent band: bg-primary. Always last before the footer.", "bg-primary text-primary-foreground"],
                ].map(([name, rule, cls], i) => (
                  <li key={i} className={`flex items-baseline justify-between gap-4 px-4 py-4 ${cls}`}>
                    <span className="label">{name}</span>
                    <span className="opacity-80">{rule}</span>
                  </li>
                ))}
              </ol>
              <ul className="flex list-disc flex-col gap-1 pl-5 text-sm text-muted-foreground">
                <li>After the hero, sections alternate base and raised. Never two raised in a row.</li>
                <li>No hairline borders between sections. The background change is the divider.</li>
                <li>A strip that belongs to a section (like the quick facts under the hero) takes that section&apos;s background.</li>
              </ul>
              <div className="doodles grid h-40 place-items-center overflow-hidden rounded-md border bg-muted/40">
                <span className="label text-xs text-muted-foreground">.doodles: faint Lucide line icons, 3% of the text colour</span>
              </div>
              <p className="text-sm text-muted-foreground">Add <code>.doodles</code> to the raised sections and the footer, so it alternates with the plain ones. Never on the hero or the red signup band.</p>
            </div>
          </Block>

          <Block id="buttons" title="Buttons" intro="Six variants in four sizes. Use one primary button per view; everything else steps down.">
            <Spec label="Default (primary)">
              <Button>Back Day Zero</Button>
              <Button>Add to basket <ShoppingBag /></Button>
            </Spec>
            <Spec label="Secondary"><Button variant="secondary">What&apos;s inside</Button></Spec>
            <Spec label="Outline"><Button variant="outline">See the maps <ArrowRight /></Button></Spec>
            <Spec label="Ghost"><Button variant="ghost">Cancel</Button></Spec>
            <Spec label="Link"><Button variant="link">Read the first page</Button></Spec>
            <Spec label="Destructive"><Button variant="destructive"><Trash2 /> Remove</Button></Spec>
            <Spec label="Sizes">
              <Button size="sm">Small</Button>
              <Button>Default</Button>
              <Button size="lg">Large</Button>
              <Button size="icon" aria-label="Add"><Plus /></Button>
              <Button size="icon" variant="outline" aria-label="Roll dice"><Dice5 /></Button>
            </Spec>
            <Spec label="States">
              <Button loading>Reserving</Button>
              <Button disabled>Sold out</Button>
              <Button variant="outline" disabled>Unavailable</Button>
            </Spec>
          </Block>

          <Block id="forms" title="Forms" intro="Labels always sit above the field. Errors say what went wrong and how to fix it.">
            <div className="grid max-w-3xl gap-6 md:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label htmlFor="ds-name">Name</Label>
                <Input id="ds-name" placeholder="Astrid Halvorsen" />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="ds-email">Email</Label>
                <Input id="ds-email" defaultValue="astrid@" aria-invalid aria-describedby="ds-email-err" />
                <p id="ds-email-err" className="text-sm text-destructive">Add the part after @, like astrid@example.com.</p>
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="ds-country">Ship to</Label>
                <select id="ds-country" className="h-11 rounded-md border-2 border-input bg-card px-3 text-card-foreground">
                  <option>Denmark</option>
                  <option>Germany</option>
                  <option>United Kingdom</option>
                  <option>United States</option>
                </select>
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="ds-disabled">Gift code</Label>
                <Input id="ds-disabled" placeholder="Not open yet" disabled />
              </div>
              <div className="flex flex-col gap-2 md:col-span-2">
                <Label htmlFor="ds-note">Note for the DM</Label>
                <Textarea id="ds-note" placeholder="Birthday game for Laura, five players" />
              </div>
              <label className="flex items-center gap-3 md:col-span-2">
                <input type="checkbox" defaultChecked className="size-5 accent-[var(--primary)]" />
                <span>Email me when Stealing Mjölnir is announced</span>
              </label>
            </div>
          </Block>

          <Block id="badges" title="Badges" intro="Short status words on products and cards. Never more than two on one item.">
            <div className="flex flex-wrap gap-3">
              <Badge>Kickstarter</Badge>
              <Badge variant="secondary">New</Badge>
              <Badge variant="accent">Best value</Badge>
              <Badge variant="outline">5e compatible</Badge>
              <Badge variant="destructive">Sold out</Badge>
            </div>
          </Block>

          <Block id="cards" title="Cards" intro="Product tiles for the shop, info cards for content.">
            <div className="grid gap-5 md:grid-cols-3">
              <Card>
                <div className="flex items-start justify-between gap-3">
                  <CardTitle className="text-3xl">Day Zero box</CardTitle>
                  <Badge>Kickstarter</Badge>
                </div>
                <CardDescription>Everything for one complete night, for 3–6 players and one DM.</CardDescription>
                <div className="mt-auto flex items-end justify-between gap-3 border-t pt-4">
                  <p className="display text-3xl tabular-nums">DKK 599</p>
                  <Button size="sm">Reserve</Button>
                </div>
              </Card>
              <Card>
                <div className="aspect-[4/3] rounded-md" style={{ background: "repeating-linear-gradient(135deg, var(--muted) 0 10px, var(--secondary) 10px 20px)" }} aria-hidden />
                <CardTitle>Fold-flat dice tray</CardTitle>
                <div className="flex items-center justify-between">
                  <span className="label tabular-nums">DKK 199</span>
                  <Button size="sm" variant="secondary">Add</Button>
                </div>
              </Card>
              <Card className="bg-primary text-primary-foreground">
                <p className="label opacity-80">Notice</p>
                <CardTitle>Kickstarter opens soon</CardTitle>
                <p className="opacity-85">Early backers save DKK 100 on Day Zero. (Live pages show the visitor’s currency.)</p>
                <Button variant="secondary" className="mt-auto self-start">Join the list</Button>
              </Card>
            </div>
          </Block>

          <Block id="packaging" title="Packaging" intro="The box lid reads the same tokens as the website. Each new one-shot swaps its title and, later, its own spot colour.">
            <div className="grid items-start gap-8 md:grid-cols-[minmax(0,320px)_1fr]">
              <BoxLid />
              <div className="flex min-w-0 flex-col gap-6">
                <LidSwatches />
                <div className="flex flex-col gap-2">
                  <p className="label">Spines on a shelf</p>
                  <div className="flex gap-1.5">
                    {["Day Zero", "Stealing Mjölnir", "Nine Days Dead"].map((n) => (
                      <div key={n} className="flex h-56 w-12 flex-col items-center justify-between py-3" style={{ background: "var(--lid-bg)", color: "var(--lid-text)", boxShadow: "inset 0 0 0 1px var(--border)" }}>
                        <span className="display text-lg">S</span>
                        <span className="display text-xl [writing-mode:vertical-rl]">{n}</span>
                        <span className="h-2 w-6" style={{ background: "var(--lid-band)" }} />
                      </div>
                    ))}
                  </div>
                </div>
                <Spec label="Box">Square two-piece, about 23 × 23 cm, under 1 kg packed.</Spec>
                <Spec label="Print">Lid art in two spot colours plus the band colour. No photos on packaging.</Spec>
              </div>
            </div>
          </Block>

          <Block id="video" title="Video frames" intro="Three ways to frame the How it works video, all from the style's tokens. The site uses VIDEO_FRAME in explainer-video.tsx.">
            <div className="grid gap-10">
              {(["mount", "cut", "poster"] as const).map((f, i) => (
                <div key={f} className="flex flex-col gap-3">
                  <p className="label text-sm">{["A · Mount", "B · Cut corners", "C · Poster"][i]}</p>
                  <ExplainerVideo frame={f} />
                </div>
              ))}
            </div>
          </Block>

          <Block id="voice" title="Voice" intro="How Sagas talks, whatever the style.">
            <div className="grid gap-5 md:grid-cols-2">
              <Card>
                <p className="label text-primary">Say it like this</p>
                <ul className="flex list-disc flex-col gap-2 pl-5">
                  <li>&ldquo;Open it at seven, finish by midnight.&rdquo;</li>
                  <li>&ldquo;Everyone takes a ready-made character. No homework.&rdquo;</li>
                  <li>Short sentences. Plain words. Talk to the person holding the box.</li>
                </ul>
              </Card>
              <Card>
                <p className="label text-destructive">Not like this</p>
                <ul className="flex list-disc flex-col gap-2 pl-5 text-muted-foreground">
                  <li>&ldquo;Unleash an epic, immersive, next-level fantasy experience!&rdquo;</li>
                  <li>Rules jargon on the front of the box.</li>
                  <li>Exclamation marks in buttons.</li>
                </ul>
              </Card>
            </div>
          </Block>

          <Block id="tokens" title="Tokens" intro="The full token set for the selected style. Paste it into any shadcn project.">
            <TokenCode />
          </Block>
        </div>
      </main>
    </>
  );
}
