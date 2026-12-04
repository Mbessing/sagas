import type { ManualSource } from "./types";

/**
 * A short made-up manual with every kind of block, so a theme can be judged on all of it at once.
 * The Themes page shows it next to the settings; clicking a part of it opens the setting that styles it.
 */
const intro = `# The Specimen

The lighthouse at Gull Point went dark three nights ago. The keeper is missing, the lamp is cold, and the ships that rely on it are already turning back. Someone has to climb the tower and find out why.

:::read-aloud
Wind howls through the broken door. Salt crusts the stairs, and somewhere above you a shutter bangs, slow and steady, like a heartbeat.
:::

## How to run it

Read each scene once before play. Every scene opens with a short summary, the facts the table needs, and the music to start.

:::tip Running long?
Skip the cellar and let the keeper's journal tell the players what they would have found there.
:::

:::sidebar The old light
The lamp was lit by the same family for two hundred years. Nobody in the village remembers it ever going out.
:::

:::rule Inspiration
A character with inspiration can spend it to gain advantage on one attack roll, saving throw or ability check.
:::

| d6 | What washes up |
|---|---|
| 1 | A boot, still laced |
| 2 | A lantern with no glass |
| 3 | A gull feather tied with red thread |
| 4 | The keeper's hat |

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
`;

const scene = `# Scene 1: The Tower

:::wide
\`\`\`scene
time: 30 min
type: Exploration
map: Map 1 · The tower
soundtrack: Storm at sea
\`\`\`
:::

The tower is narrow and wet. Each landing has one door, and the stairs creak loud enough to warn whatever waits at the top.

:::cue Storm at sea
Start **Storm at sea** in Pocket Bard as the characters reach the door.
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
  - title: Before play
    chapters: [01-specimen.md]
  - title: Scenes
    chapters: [02-scene-1.md]
`,
  chapters: [
    { name: "01-specimen.md", source: intro },
    { name: "02-scene-1.md", source: scene },
  ],
};
