# Writing guide

The manual builder turns plain text into finished A4 pages in the Sagas style. You write on the left, the pages appear on the right, and the same pages become the PDF for playtests and for the factory.

## The basics

- Each **chapter** is one file. The number in front of the name sets the order (`03-the-job.md` comes before `04-the-frost-road.md`).
- A line starting with `# ` is the **chapter title**. It starts a new page and becomes the running head at the top of right-hand pages.
- `## ` is a section heading, `### ` a smaller red heading. Sections show up in the table of contents.
- `**bold**`, `*italic*`, lists with `- ` or `1. `.
- The title page, contents page and page numbers are made for you. Change the title page under **Title page and settings**.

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
```
:::
```

### NPC card

Any line you add (`fears:`, `knows:`) becomes another row.

```
```npc
name: Loki
role: Trickster, your employer
look: Thin, red-haired.
wants: The hammer back.
voice: Fast and warm.
secret: He told Thrym where to hide it.
```
```

### Stat block

Pick a creature from **Stat block** in the toolbar, or fill in the blank one. Ability modifiers are worked out for you. Only use creatures from the SRD 5.1.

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

## House rules (checked as you type)

The bar under the editor flags these:

- Say **DM**, never GM or Game Master.
- Say **characters**, never heroes.
- Say **5E-compatible**. Never write D&D or Dungeons & Dragons.
- Only SRD 5.1 creatures and rules. Named Wizards of the Coast monsters and worlds (beholder, mind flayer, Forgotten Realms…) are flagged.
- The SRD attribution stays in the credits chapter.

## Saving

- **On the website:** your changes are kept in your browser as you type. **Save** (or Ctrl/⌘ S) commits them to GitHub, so every save can be undone.
- **On your computer** (`npm run dev`): Save writes straight to the files.

## Getting PDFs

**PDF → Playtest PDF** opens the print dialog. Choose *Save as PDF*. It is A4 with a draft label in the footer, made for printing at home.

**PDF → Print PDF** adds 3 mm bleed and crop marks. That is the layout the factory wants, but still in screen colours (RGB).

**The factory file (CMYK):** on your computer run

```
npm run manual:pdf -- stealing-mjolnir
```

It makes `manual-output/stealing-mjolnir/` with the playtest PDF, the print PDF, a CMYK print PDF and a preflight report (page count, block errors, image resolution). Black text is set to 100% black ink only, so small text stays sharp. Ask Panda which colour profile they want and set it with `CMYK_PROFILE=/path/to/profile.icc`.
