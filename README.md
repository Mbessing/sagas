# Sagas

Website and design system for **Sagas**, complete one-night D&D 5e compatible adventures in a box.

Stack: Next.js 16 (App Router), TypeScript, Tailwind CSS 4, shadcn/ui-style components, deployed on Vercel.

## Run it

```bash
npm install
npm run dev
```

- `/` landing page draft
- `/design-system` every colour, font, button, form, badge, card and packaging token, live

## Styles

Five complete styles share one set of token names (`src/styles/themes.css`). Colour tokens use the shadcn/ui names, so any shadcn component picks them up.

| id | Style |
| --- | --- |
| `raw` | Raw Saga (default) |
| `woodcut` | Woodcut |
| `midnight` | Midnight Atlas |
| `hearth` | Hearthlight |
| `quiet` | Nordic Quiet |

Switch with the bar at the bottom of every page, or share a link like `/?style=woodcut`. The choice is remembered in the browser. Remove `StyleSwitcher` from `src/app/layout.tsx` once a style is chosen.

## Where things live

- `src/styles/themes.css` design tokens per style
- `src/app/globals.css` Tailwind theme mapping and `.display` / `.label` type helpers
- `src/components/ui/*` Button, Badge, Input, Card
- `src/components/box-lid.tsx` box lid drawn from the lid tokens
- `src/lib/content.ts` page copy, prices and FAQ

## Launch funnel

- `/` pre-launch page: email capture in the hero, problem/solution, what's inside, playtest invite (switches to quotes once `TESTIMONIALS` in `src/lib/content.ts` has entries), editions with early-bird pricing, FAQ, final CTA.
- `/one-shots/day-zero` product page (Saga I): edition picker, reserve flow, specs, sticky buy bar on phones.
- `POST /api/subscribe` sends sign-ups to Klaviyo when `KLAVIYO_PRIVATE_KEY` and `KLAVIYO_LIST_ID` are set in Vercel. Without them it accepts the sign-up and only logs it.
- Each sign-up is tagged with where it came from and which style was showing, so styles can be compared.
- `src/lib/site.ts` holds the Kickstarter link (buttons appear once it is set) and the launch wording.

## Images

Every photo on the site is a slot in `src/lib/images.ts`. To try an image:

Homepage visuals: `spread` (the whole box fanned out, transparent PNG), `heroBackdrop` (dark photo behind the hero) and `tablePhoto1–3` (real playtest photos only). The three Saga lids have their own slots: `lidDayZero`, `lidMjolnir`, `lidNineDaysDead` (square, front-on lid art). The line-up itself lives in `SAGAS` in `src/lib/products.ts`.

1. Save it in `public/images/` with the slot's file name (for example `hero-box.jpg`).
2. Set that slot's `src` to `"/images/hero-box.jpg"`.

Until `src` is set, the site shows the drawn box lid or a striped placeholder. Full-width slots (`tableNight`, `flatlay`) only appear once they have an image.

## Settings to fill in before sharing

All in `src/lib/site.ts` unless noted:

- `contactEmail`: shown on the privacy page.
- `PROOF.rating` / `PROOF.listSize`: the proof line under the hero button. Hidden until set. Only real numbers.
- `FREE_SAMPLE.enabled`: turns on the free-sample section once the PDF exists and Klaviyo sends it.
- `headline`: uses "D&D"; switch to "5e" if the trademark check says so.
- `HERO_VIDEO.src` and `FOUNDER_PHOTO.src` in `src/lib/images.ts`.
- Prices per currency: `src/lib/currency.ts`.

## Manual builder (/manual)

Write the DM manuals in the browser and get print-ready A4 pages as you type.

- Content: `content/manuals/<saga>/` — `manual.yml` (title page) plus one Markdown file per chapter. Writing guide: `/manual/guide` (source `content/manuals/GUIDE.md`).
- Pages: Paged.js lays out `public/manual-assets/manual.css` (two columns, running heads, page numbers, contents with page numbers, hyphenation).
- Access: set `MANUAL_PASSWORD` on Vercel (browser asks for it). Without it, /manual is open locally and on previews and returns 404 on production.
- Saving on Vercel: set `MANUAL_GITHUB_TOKEN` (fine-grained token, Contents read/write on this repo; optional `MANUAL_GITHUB_BRANCH`, default `main`). Each save is a commit. Without a token, saving only works with `npm run dev`; drafts are kept in the browser.
- PDFs: `npm run manual:pdf -- stealing-mjolnir` → `manual-output/stealing-mjolnir/`: playtest PDF, print PDF (3 mm bleed, crop marks, TrimBox), CMYK print PDF (needs Ghostscript; black text on K only; `CMYK_PROFILE=/path/profile.icc` for the factory's profile) and a preflight report (block errors, image ppi).
