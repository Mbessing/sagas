/** Ready-made blocks for the editor toolbar. "¦" marks the text that gets selected after inserting. */
export type Snippet = { id: string; label: string; hint: string; text: string };

export const BLOCKS: Snippet[] = [
  { id: "read-aloud", label: "Read-aloud", hint: "Boxed text the DM reads to the table", text: ":::read-aloud\n¦Describe what the characters see, hear and smell.¦\n:::\n" },
  { id: "tip", label: "DM tip", hint: "Advice for running the scene", text: ":::tip ¦Title¦\nWhat to do if the players go off the map.\n:::\n" },
  { id: "cue", label: "Soundtrack cue", hint: "Which track to start", text: ":::cue ¦Track name¦\nStart this track when…\n:::\n" },
  { id: "scene", label: "Scene settings", hint: "Time, type, map, music and where the scene leads", text: ":::wide\n```scene\ntime: ¦30 min¦\ntype: Social\nmap: Map 1 · Name\nsoundtrack: Scene name\n```\n:::\n" },
  { id: "npc", label: "NPC", hint: "A character card for someone the crew meets", text: "```npc\nname: ¦Name¦\nrole: Who they are in one line\nlook: What the players notice first.\nwants: What they want right now.\nvoice: How to play them at the table.\nsecret: What they are hiding.\n```\n" },
  { id: "character", label: "Pre-made character", hint: "A ready-to-play character: numbers, features and how to play them", text: "```character\nname: ¦Name¦\nsummary: Level 3 human fighter (soldier)\nac: 16 (chain mail)\nhp: 28\nspeed: 30 ft.\nstr: 16\ndex: 12\ncon: 14\nint: 10\nwis: 13\ncha: 8\nskills: Athletics +5, Perception +3\nequipment: Longsword, shield, explorer's pack\npersonality: Calm under pressure.\n```\n" },
  { id: "faction", label: "Faction", hint: "A group with a goal: leader, members, base, secret", text: "```faction\nname: ¦Name¦\ntype: Thieves' guild\ngoal: What they want.\nleader: Who leads them.\nbase: Where they meet.\nsecret: What only the DM knows.\n```\n" },
  { id: "trap", label: "Trap or hazard", hint: "Trigger, effect, and how to spot and beat it", text: "```trap\nname: ¦Name¦\ntype: Mechanical trap\nseverity: setback\ntrigger: A creature steps on the plate.\neffect: DC 13 Dexterity save, 2d6 piercing damage on a failure.\ndetect: DC 15 Wisdom (Perception).\ndisarm: DC 13 Dexterity (thieves' tools).\n```\n" },
  { id: "quickstats", label: "Quick stats", hint: "One line per creature: AC, HP and initiative filled in for you", text: "```quickstats\n- ¦Wolf ×3¦ | key: Pack Tactics, bite knocks prone\n```\n" },
  { id: "secrets", label: "Secrets and clues", hint: "Numbered facts the DM hands out for good questions", text: ":::secrets\n1. ¦A fact the players can discover.¦\n2. Another one.\n:::\n" },
  { id: "scale", label: "Scaling", hint: "What to change for 3, 4 and 5–6 players", text: "```scale\n3: ¦Fewer enemies¦\n4: As written\n5-6: More enemies\n```\n" },
  { id: "location", label: "Location", hint: "A place: one line to read out and two facts for the DM", text: "```location\nname: ¦Place¦\nmap: Map 1 · A\nread: One line to read out.\nfacts:\n  - A hazard.\n  - A use.\n```\n" },
  { id: "rewards", label: "Rewards", hint: "What the characters get", text: ":::rewards\n- ¦Gold, an item, a favour¦\n:::\n" },
  { id: "item", label: "Item", hint: "A treasure or magic item, with what players see and what only the DM knows", text: "```item\nname: ¦Item name¦\ntype: Wondrous item\nrarity: uncommon\nlook: What the players see.\ntext: What it does.\nsecret: What only the DM knows.\n```\n" },
  { id: "spell", label: "Spell", hint: "A spell card: level, casting time, range, what it does", text: "```spell\nname: ¦Spell name¦\nlevel: 1st-level evocation\ncasting: 1 action\nrange: 60 feet\ncomponents: V, S\nduration: Instantaneous\ntext: What it does.\n```\n" },
  { id: "handout", label: "Handout", hint: "Text the players get to read: a letter, a map note, a riddle", text: ":::handout ¦Title¦\nThe text on the handout.\n:::\n" },
  { id: "map", label: "Battle map", hint: "A printed map from the box, with lettered areas the scenes can point to", text: "```map\nname: ¦Map name¦\nnumber: 1\nsize: A2\nsquares: 24 × 16\nfile: /manual-images/map-1.jpg\nareas:\n  A: First area\n  B: Second area\n```\n" },
  { id: "evening", label: "Scene table", hint: "All scenes with times and maps, made from the scene chapters", text: "[scene table]\n" },
  { id: "sidebar", label: "Sidebar", hint: "Lore, background or a variant", text: ":::sidebar ¦Title¦\nText.\n:::\n" },
  { id: "rule", label: "Rule box", hint: "A rule explained in plain words", text: ":::rule ¦Rule name¦\nHow it works.\n:::\n" },
  { id: "divider", label: "Divider", hint: "A thin line with a hook, between entries", text: "\n---\n\n" },
  { id: "table", label: "Table", hint: "A simple table", text: "| ¦Roll¦ | Result |\n|---|---|\n| 1 | … |\n| 2 | … |\n" },
  { id: "image", label: "Image", hint: "An image with a caption (put files in public/manual-images)", text: '![Description](/manual-images/¦file.jpg¦ "Caption")\n' },
  { id: "wide", label: "Full width", hint: "Make a block span both columns", text: ":::wide\n¦Block or text¦\n:::\n" },
  { id: "column-break", label: "Column break", hint: "Continue in the next column", text: "[column break]\n" },
  { id: "page-break", label: "Page break", hint: "Continue on the next page", text: "[page break]\n" },
];

const sb = (yaml: string) => "```statblock\n" + yaml.trim() + "\nsource: SRD 5.1\n```\n";

/** Creatures from the SRD 5.1 (CC-BY 4.0), ready to drop in. */
export const CREATURES: Snippet[] = [
  {
    id: "blank", label: "Stat block", hint: "A creature: fill it in, or start from the SRD",
    text: "```statblock\nname: ¦Creature¦\nsize: Medium\ntype: humanoid\nalignment: neutral\nac: 12\nhp: 11 (2d8 + 2)\nspeed: 30 ft.\nstr: 10\ndex: 10\ncon: 10\nint: 10\nwis: 10\ncha: 10\nsenses: passive Perception 10\nlanguages: Common\ncr: 1/4 (50 XP)\ntraits:\n  - name: Trait\n    text: What it does.\nactions:\n  - name: Attack\n    text: \"*Melee Weapon Attack:* +2 to hit, reach 5 ft., one target. *Hit:* 3 (1d6) bludgeoning damage.\"\n```\n",
  },
  {
    id: "wolf", label: "Wolf", hint: "CR 1/4 beast",
    text: sb(`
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
skills: Perception +3, Stealth +4
senses: passive Perception 13
languages: "—"
cr: 1/4 (50 XP)
traits:
  - name: Keen Hearing and Smell
    text: The wolf has advantage on Wisdom (Perception) checks that rely on hearing or smell.
  - name: Pack Tactics
    text: The wolf has advantage on an attack roll against a creature if at least one of the wolf's allies is within 5 feet of the creature and the ally isn't incapacitated.
actions:
  - name: Bite
    text: "*Melee Weapon Attack:* +4 to hit, reach 5 ft., one target. *Hit:* 7 (2d4 + 2) piercing damage. If the target is a creature, it must succeed on a DC 11 Strength saving throw or be knocked prone."`),
  },
  {
    id: "winter-wolf", label: "Winter Wolf", hint: "CR 3 monstrosity",
    text: sb(`
name: Winter Wolf
size: Large
type: monstrosity
alignment: neutral evil
ac: 13 (natural armor)
hp: 75 (10d10 + 20)
speed: 50 ft.
str: 18
dex: 13
con: 14
int: 7
wis: 12
cha: 8
skills: Perception +5, Stealth +3
immunities: cold
senses: passive Perception 15
languages: Common, Giant, Winter Wolf
cr: 3 (700 XP)
traits:
  - name: Keen Hearing and Smell
    text: The wolf has advantage on Wisdom (Perception) checks that rely on hearing or smell.
  - name: Pack Tactics
    text: The wolf has advantage on an attack roll against a creature if at least one of the wolf's allies is within 5 feet of the creature and the ally isn't incapacitated.
  - name: Snow Camouflage
    text: The wolf has advantage on Dexterity (Stealth) checks made to hide in snowy terrain.
actions:
  - name: Bite
    text: "*Melee Weapon Attack:* +6 to hit, reach 5 ft., one target. *Hit:* 11 (2d6 + 4) piercing damage. If the target is a creature, it must succeed on a DC 14 Strength saving throw or be knocked prone."
  - name: Cold Breath (Recharge 5–6)
    text: The wolf exhales a blast of freezing wind in a 15-foot cone. Each creature in that area must make a DC 12 Dexterity saving throw, taking 18 (4d8) cold damage on a failed save, or half as much damage on a successful one.`),
  },
  {
    id: "troll", label: "Troll", hint: "CR 5 giant",
    text: sb(`
name: Troll
size: Large
type: giant
alignment: chaotic evil
ac: 15 (natural armor)
hp: 84 (8d10 + 40)
speed: 30 ft.
str: 18
dex: 13
con: 20
int: 7
wis: 9
cha: 7
skills: Perception +2
senses: darkvision 60 ft., passive Perception 12
languages: Giant
cr: 5 (1,800 XP)
traits:
  - name: Keen Smell
    text: The troll has advantage on Wisdom (Perception) checks that rely on smell.
  - name: Regeneration
    text: The troll regains 10 hit points at the start of its turn. If the troll takes acid or fire damage, this trait doesn't function at the start of the troll's next turn. The troll dies only if it starts its turn with 0 hit points and doesn't regenerate.
actions:
  - name: Multiattack
    text: "The troll makes three attacks: one with its bite and two with its claws."
  - name: Bite
    text: "*Melee Weapon Attack:* +7 to hit, reach 5 ft., one target. *Hit:* 7 (1d6 + 4) piercing damage."
  - name: Claw
    text: "*Melee Weapon Attack:* +7 to hit, reach 5 ft., one target. *Hit:* 11 (2d6 + 4) slashing damage."`),
  },
  {
    id: "veteran", label: "Veteran", hint: "CR 3 humanoid (guards, heralds, captains)",
    text: sb(`
name: Veteran
size: Medium
type: humanoid (any race)
alignment: any alignment
ac: 17 (splint)
hp: 58 (9d8 + 18)
speed: 30 ft.
str: 16
dex: 13
con: 14
int: 10
wis: 11
cha: 10
skills: Athletics +5, Perception +2
senses: passive Perception 12
languages: any one language (usually Common)
cr: 3 (700 XP)
actions:
  - name: Multiattack
    text: The veteran makes two longsword attacks. If it has a shortsword drawn, it can also make a shortsword attack.
  - name: Longsword
    text: "*Melee Weapon Attack:* +5 to hit, reach 5 ft., one target. *Hit:* 7 (1d8 + 3) slashing damage, or 8 (1d10 + 3) slashing damage if used with two hands."
  - name: Shortsword
    text: "*Melee Weapon Attack:* +5 to hit, reach 5 ft., one target. *Hit:* 6 (1d6 + 3) piercing damage."
  - name: Heavy Crossbow
    text: "*Ranged Weapon Attack:* +3 to hit, range 100/400 ft., one target. *Hit:* 6 (1d10 + 1) piercing damage."`),
  },
  {
    id: "frost-giant", label: "Frost Giant", hint: "CR 8 giant",
    text: sb(`
name: Frost Giant
size: Huge
type: giant
alignment: neutral evil
ac: 15 (patchwork armor)
hp: 138 (12d12 + 60)
speed: 40 ft.
str: 23
dex: 9
con: 21
int: 9
wis: 10
cha: 12
saves: Con +8, Wis +3, Cha +4
skills: Athletics +9, Perception +3
immunities: cold
senses: passive Perception 13
languages: Giant
cr: 8 (3,900 XP)
actions:
  - name: Multiattack
    text: The giant makes two greataxe attacks.
  - name: Greataxe
    text: "*Melee Weapon Attack:* +9 to hit, reach 10 ft., one target. *Hit:* 25 (3d12 + 6) slashing damage."
  - name: Rock
    text: "*Ranged Weapon Attack:* +9 to hit, range 60/240 ft., one target. *Hit:* 28 (4d10 + 6) bludgeoning damage."`),
  },
];
