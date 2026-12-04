import type { ManualSource } from "./types";

/**
 * A short made-up manual with every kind of block, so a theme can be judged on all of it at once.
 * The Themes page shows it next to the settings; clicking a part of it opens the setting that styles it.
 */
const note = (where: string) => `<p class="guide-note">Theme: ${where}</p>`;

const foundations = `# Foundations

Every page of a manual is built from four colours, a few fonts and three drawn lines (major, minor and hairline). Set them first: the boxes, scenes and brand that follow are made from them. Under each part is the theme setting that changes it.

## Colour

${note("Colour")}

<div class="guide-swatches">
<div class="gs-accent"><b>Accent</b><small>Drop caps, names, page numbers</small></div>
<div class="gs-head"><b>Headings</b><small>A darker shade of the accent</small></div>
<div class="gs-paper"><b>Paper</b><small>The page</small></div>
<div class="gs-box"><b>Boxes</b><small>A shade of the paper</small></div>
<div class="gs-ink"><b>Text</b><small>Everything you read</small></div>
<div class="gs-dark"><b>Cover</b><small>Behind the cover title</small></div>
</div>

## Type

${note("Type · Headings and Text")}

### A smaller heading

#### The smallest heading

Running text is set in the text font, with **bold** for a term to look up and *italic* for the name of a spell or a book. A new paragraph starts with a small indent, like a printed book.

The chapter title above, the headings and the short labels on boxes all use the headings font. The big first letter of each chapter uses the drop cap font.

:::read-aloud
Read-aloud text is the text font in italics, set in from both sides so the DM can find it at a glance.
:::

## Lines

${note("Lines")}

The line under the chapter title at the top of this page is the Major line. Section titles, boxes, tables and cards each pick one of the three lines, or none.

A divider between two entries of the same kind is a short space:

---

The text after it carries on as normal.
`;

const intro = `# Boxes

Boxes hold the things a DM looks up during play. They share one style: filled or outlined, square or rounded, and the rules above and below.

${note("Boxes · Style and Corners")}

:::read-aloud
Wind howls through the broken door. Salt crusts the stairs, and somewhere above you a shutter bangs, slow and steady, like a heartbeat.
:::

${note("Boxes · Rules (the lines above and below tips, sidebars, secrets and rewards)")}

:::tip Running long?
Skip the cellar and let the keeper's journal tell the players what they would have found there.
:::

:::sidebar The old light
The lamp was lit by the same family for two hundred years. Nobody in the village remembers it ever going out.
:::

:::rule Inspiration
A character with inspiration can spend it to gain advantage on one attack roll, saving throw or ability check.
:::

## Tables

| d6 | What washes up |
|---|---|
| 1 | A boot, still laced |
| 2 | A lantern with no glass |
| 3 | A gull feather tied with red thread |
| 4 | The keeper's hat |

## Clues and rewards

:::secrets
1. The keeper went down, not up.
2. The lamp oil was drained on purpose.
:::

:::rewards
- 50 gp from the harbour master
- The keeper's spyglass
:::

:::handout The last log entry
Lamp lit at dusk. Something on the stairs again. I will not go down.
:::

## Pictures

![The harbour road at night](/manual-assets/specimen/scene-1.jpg "The harbour road, the night the lamp went dark.")

## The evening

[scene table]

[scene flow]
`;

const scene = `# Scene 1: The Tower

:::wide
\`\`\`scene
art: /manual-assets/specimen/scene-1.jpg
time: 30 min
type: Exploration
map: Map 1 · The tower
soundtrack: Storm at sea
leads-to: scene-2-the-lamp-room
\`\`\`
:::

The tower is narrow and wet. Each landing has one door, and the stairs creak loud enough to warn whatever waits at the top. Rain drums on the slates the whole way up.

${note("Scene art · Edge. The art above this title, and its torn edge")}

:::cue Storm at sea
Start **Storm at sea** as the characters reach the door.
:::

\`\`\`location
name: The lamp room
map: Map 1 · C
read: Glass on every side, and the sea black beyond it.
facts:
  - The lens is cracked from the inside.
  - A trapdoor leads to the gallery outside.
\`\`\`

\`\`\`npc
name: Maren Holt
role: The keeper's daughter
look: Soaked coat, a lantern she will not put down.
wants: To find her father before the tide turns.
voice: Short sentences. Never says his name.
secret: She drained the oil herself.
\`\`\`

\`\`\`quickstats
- Wolf ×2 | key: Pack Tactics
\`\`\`

\`\`\`scale
3: One wolf
4: As written
5-6: Three wolves
\`\`\`

\`\`\`statblock
name: Wolf
size: Medium
type: beast
alignment: unaligned
ac: 13 (natural armor)
hp: 11 (2d8 + 2)
speed: 40 ft.
str: 12
dex: 15
con: 12
int: 3
wis: 12
cha: 6
senses: passive Perception 13
cr: 1/4 (50 XP)
traits:
  - name: Pack Tactics
    text: The wolf has advantage on an attack roll against a creature if at least one of the wolf's allies is within 5 feet of the creature.
actions:
  - name: Bite
    text: "*Melee Weapon Attack:* +4 to hit, reach 5 ft., one target. *Hit:* 7 (2d4 + 2) piercing damage."
source: SRD 5.1
\`\`\`

\`\`\`item
name: The keeper's spyglass
type: Wondrous item
rarity: uncommon
look: Brass, dented, warm to the touch.
text: Through it you can see in darkness as if it were dim light, out to 120 feet.
secret: It shows the drowned as they were in life.
\`\`\`
`;

const sceneEnd = `# Scene 2: The Lamp Room

:::wide
\`\`\`scene
art: /manual-assets/specimen/scene-2.jpg
art-at: bottom
time: 20 min
type: Social
map: Map 1 · C
soundtrack: Calm before
\`\`\`
:::

Maren waits in the lamp room with the lantern in both hands. She will talk, but only while the lamp stays dark. Light it, and she runs for the stairs.

${note("Scene art · Edge. Art can also close a scene, under the text")}

:::read-aloud
The glass on every side shows only black water. Maren does not turn round. "He told me never to light it," she says.
:::
`;

const back = `# Spells and maps

Spells and battle maps live in the back of the book. The scenes point to them.

\`\`\`spell
name: Still Water
level: 1st-level divination
casting: 1 action
range: Touch
components: V, S
duration: 10 minutes
text: You touch a pool or puddle. Until the spell ends, it shows what happened beside it during the last hour, as if seen from the water.
\`\`\`

\`\`\`map
name: The tower
number: 1
size: A2
squares: 23 × 16
areas:
  A: The door
  B: The stairs
  C: The lamp room
\`\`\`
`;

const brand = `# Brand

Your name, logo and the small lines that sign the book. They sit on the cover and here, on the last page.

${note("Brand · Name, Logo, Last-page line and Cover badge. The font of the name is under Type")}
`;

export const SPECIMEN: ManualSource = {
  slug: "specimen",
  settings: `title: The Specimen
subtitle: DM manual
series: A one-shot
tagline: The lighthouse went dark three nights ago. Someone has to climb the tower.
players: 3–6
level: "3"
length: 3 hours
version: "0.1"
sections:
  - title: Foundations
    chapters: [00-foundations.md]
  - title: Blocks
    chapters: [01-specimen.md, 02-scene-1.md, 03-scene-2.md, 035-back.md]
  - title: Brand
    chapters: [04-brand.md]
`,
  chapters: [
    { name: "00-foundations.md", source: foundations },
    { name: "01-specimen.md", source: intro },
    { name: "02-scene-1.md", source: scene },
    { name: "03-scene-2.md", source: sceneEnd },
    { name: "035-back.md", source: back },
    { name: "04-brand.md", source: brand },
  ],
};
