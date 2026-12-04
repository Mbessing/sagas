# Writing guide

The manual builder turns plain text into finished A4 pages in the Sagas style. You write on the left, the pages appear on the right, and the same pages become the PDF for playtests and for the factory.

## The basics

- Each **chapter** is one file. Chapters sit in **sections** in the sidebar (a new manual starts with Getting started, Scenes and Reference). The sidebar order is the book order: drag a chapter, or use its ⋯ menu (Move up, Move down, Move to). Rename, add, reorder or delete sections from the ⋯ next to a section name; the + next to it adds a chapter there. The sections are saved in `manual.yml`.
- A line starting with `# ` is the **chapter title**. It starts a new page and becomes the running head at the top of right-hand pages.
- `## ` is a section heading, `### ` a smaller red heading. Sections show up in the table of contents.
- `**bold**`, `*italic*`, lists with `- ` or `1. `.
- The title page, contents page and page numbers are made for you. Change the title page under **File › Title page**.

You never need to type the blocks below by hand: put the cursor where you want one and click it in the toolbar.

## Blocks

### Read-aloud

```
:::read-aloud
Rain hammers the turf roof. The fire is low.
:::
```

### DM tip

```
:::tip Running long?
Cut the wolves and start at the hall doors.
:::
```

### Soundtrack cue (Pocket Bard)

```
:::cue Feast
Switch to the Feast scene when the doors open.
:::
```

### Scene facts

Put this straight under a scene's title. `:::wide` makes it span both columns.

```
:::wide
```scene
time: 50 min
type: Social
map: Map 2 · Thrym's hall
soundtrack: Feast
art: /manual-assets/art/wedding-feast.jpg
```
:::
```

`art:` is the picture across the top of the scene's first page (full width, into the bleed, about 56 mm tall, at least 300 dpi: 2,550 × 700 px). Leave it out and the page shows a dark "Art to come" band.

### NPC card

`look:` is printed in italics so you can read it out. `stats:` names the stat block to use and adds its page number. `portrait:` shows a round picture. Any other line you add (`fears:`, `knows:`) becomes another row.

```
```npc
name: Loki
role: Trickster, your employer
look: Thin, red-haired, a smile that arrives before the rest of him.
stats: none
wants: The hammer back.
voice: Fast and warm.
secret: He told Thrym where to hide it.
```
```

### Stat block

Pick a creature from **Stat block** in the toolbar, or fill in the blank one. Ability modifiers are worked out for you. Only use creatures from the SRD 5.1.

### Quick stats

One line per creature. AC, HP and initiative are filled in from the stat block, and the last column says which page the full stat block is on (or "DM screen" if it isn't in the manual). Put full stat blocks in a Creatures chapter at the back.

```
```quickstats
- Winter Wolf | key: Cold Breath, bite knocks prone
- Wolf ×3 | key: Pack Tactics
- Thrym | as: Frost Giant | key: Two greataxe hits a turn
```
```

`as:` uses another creature's stats for a named character. `ac:`, `hp:`, `init:` and `where:` override the numbers.

### Secrets and clues

A numbered list in a dotted box. The DM hands one out for any good question or high roll.

```
:::secrets
1. Thrym's sister has not slept in the hall for three nights.
2. The rune-lock answers to a woman's voice.
:::
```

### Scaling (players)

```
```scale
3: 1 winter wolf, 2 wolves
4: 1 winter wolf, 3 wolves
5-6: 2 winter wolves, 4 wolves
```
```

### Location

```
```location
name: The ice bridge
map: Map 1 · A
read: A single arch of blue ice over a drop you cannot see.
facts:
  - "Prone near the edge: DC 12 Dexterity or slide off."
  - The fog hides the drop.
```
```

### Rewards

```
:::rewards
- Loki's favour, repaid once.
:::
```

### Item

Tool cards, treasure and magic items. `look` and `text` are what players may see; `secret` is for the DM only and never reaches a player export.

```
```item
id: feather-cloak
name: The feather cloak
type: Tool card
rarity: rare
look: Freyja's falcon cloak, grey and soft as smoke.
text: The wearer can fly at a speed of 60 feet for 1 minute, once.
secret: Thrym's sister knows it by sight.
```
```

### Handout

Text the players read for themselves. `{#id}` is optional.

```
:::handout Loki's note {#lokis-note}
Meet me at the mead hall. Bring a veil.
:::
```

### Battle map

One block per map in the box, usually in a "Battle maps" chapter at the back. Scenes and locations point at it with `map: Map 2 · B`. The Foundry module turns each one into a scene.

```
```map
id: map-2
name: Thrym's hall
number: 2
size: A2
squares: 23 × 16
file: /manual-images/map-2-thryms-hall.jpg
areas:
  A: The high table
  B: The long fire
```
```

### Sidebar and rule box

```
:::sidebar The poem behind the game
Lore, background or an optional variant.
:::

:::rule Inspiration
A rule explained in plain words.
:::
```

### Tables, images and breaks

- Tables: use the **Table** button.
- Images: put the file in `public/manual-images/` and write `![What it shows](/manual-images/file.jpg "Caption")`. For print, an image must be at least 300 ppi at the size it is printed: a full-column image needs to be about 1,000 px wide, a full-page-width one about 2,000 px.
- `[column break]` and `[page break]` on their own line push what follows to the next column or page.
- `[one column]` anywhere in a chapter sets the whole chapter in one column (good for credits and legal text).
- `:::wide` (full width across both columns) works best right under the chapter title, like the scene facts.

## IDs and links

Every NPC, creature, location, item, map and scene has an `id:` line. It is how the manual finds things, and how the Foundry module, an Obsidian vault and a Notion import keep their links. You don't have to write it: the builder adds one when you save. Once a manual has been exported, leave ids as they are.

Link to anything with `[[id]]`, or `[[id|other words]]`: "talk to [[thrym|the groom]]" prints as *the groom p. 14*. Copy a block's link from the ID field in the block panel. A link to an id that doesn't exist shows up as a problem.

Text is player-facing or DM-only: read-aloud, handouts, and the `look`, `read` and `text` fields can be shown to players. Everything else is for the DM. See `docs/manual-data-model.md` for the full model.

## Saga at a glance

The two-page run-sheet that opens every manual. A DM who reads only this spread can run the game. Start a chapter file with:

```
---
template: at-a-glance
keywords: [Heist, Retrieval, Jötunheim]
---
# Stealing Mjölnir at a glance
```

It always lands on pages 2–3 so it lies open flat, gets a red title banner and a keyword bar, and can use every block. `[scene table]` on its own line (or the older `[evening]`) makes the scene table (number, title, type, map, time) from the scene chapters.

## Scenes, timeline and tabs

A chapter whose title starts with `# Scene 3: …` is a scene. Scenes get a numbered red tab on the outer page edge, and with `footer: timeline` in the settings every page shows all scenes along the bottom with the current one highlighted. Short names come from the title without "The"; set your own with `short: Feast` in the chapter's top settings.

## House rules (checked as you type)

The bar under the editor flags these:

- Say **DM**, never GM or Game Master.
- Say **characters**, never heroes.
- Say **5E-compatible**. Never write D&D or Dungeons & Dragons.
- Only SRD 5.1 creatures and rules. Named Wizards of the Coast monsters and worlds (beholder, mind flayer, Forgotten Realms…) are flagged.
- The SRD attribution stays in the credits chapter.

## Saving

- **On the website:** changes save by themselves a few seconds after you stop typing (Ctrl/⌘ S saves at once). The cloud icon next to the manual's name shows whether everything is saved; hover it for details. Each save is a GitHub commit, so **File › Version history** can bring any version back.
- **On your computer** (`npm run dev`): Save writes straight to the files.

## Getting PDFs

**PDF → Playtest PDF** opens the print dialog. Choose *Save as PDF*. It is A4 with a draft label in the footer, made for printing at home.

**PDF → Print PDF** adds 3 mm bleed and crop marks. That is the layout the factory wants, but still in screen colours (RGB).

**The factory file (CMYK):** on your computer run

```
npm run manual:pdf -- stealing-mjolnir
```

It makes `manual-output/stealing-mjolnir/` with the playtest PDF, the print PDF, a CMYK print PDF and a preflight report (page count, block errors, image resolution). Black text is set to 100% black ink only, so small text stays sharp. Ask Panda which colour profile they want and set it with `CMYK_PROFILE=/path/to/profile.icc`.

**Paper.** Pages print with a light bone tint by default (about 1% cyan, 3% magenta, 7% yellow on every page). If the factory offers cream paper, use a theme with **Paper: White** on the Themes page and let the paper give the warmth instead: cheaper ink, no risk of an uneven tint.

## Page look and themes

The look of a manual comes from its **theme**: accent colour, ornaments (Norse interlace and runes, or simple rules), paper (bone tint or white), page footer, scene tabs and the frames where scene art will go. Pick the theme under **File › Settings**. Type, sizes and layout are fixed, so every Saga stays in the house style.

Make and change themes on the **Themes** page (File › Themes, or Themes on the manuals list). New, duplicate, rename and delete are there, and the pages of a manual show every change as you make it. A theme only changes once you press Save. A theme can't be deleted while a manual uses it.

Themes are saved in `content/manual-themes/`, and a manual names its theme with `theme: norse` in `manual.yml`. Older look settings written straight into `manual.yml` (`accent`, `ornaments`, `paper`, `footer`, `tabs`, `artPlaceholders`) still win over the theme; File › Settings offers to remove them.

## Finding your way around

The top bar has the menus (File, Edit, Insert, Format, View, Help), the cloud save icon and Export. Insert adds things (blocks, images, breaks); Format changes what is there (headings, bold, Full width). Version history and Settings (theme, light or dark, Visual or Code, follow the cursor, spreads) are in File; settings apply at once. The bar under it holds only editing tools, and the small bar on the pages only changes how you look at them (one page or spreads, zoom). Bleed and crop marks can be shown from View. The book icon on the right edge opens the **SRD reference** as a drawer over the pages. Search the list, click an entry to read it in full, and press **Insert** (on the row or the entry) to put it in at the cursor. Esc goes back, then closes.
