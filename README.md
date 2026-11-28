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
