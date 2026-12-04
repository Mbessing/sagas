# Scene 1: The Tower

:::wide
```scene
id: cat-scene-tower
time: 30 min
type: Exploration
map: Map 1 · The tower
soundtrack: Storm at sea
```
:::

The tower is narrow and wet. Each landing has one door, and the stairs creak loud enough to warn whatever waits at the top. This opening paragraph gets the drop cap.

:::read-aloud
The door hangs open. Inside, a spiral of wet stone stairs climbs into the dark.
:::

### Soundtrack cue

:::cue Storm at sea
Start **Storm at sea** as the characters reach the door.
:::

### Quick stats and party size

```quickstats
- Wolf ×2 | key: Pack Tactics, bite knocks prone
```

```scale
3: One wolf
4: As written
5-6: Three wolves
```

### Location

```location
id: cat-lamp-room
name: The lamp room
map: Map 1 · C
read: Glass on every side, and the sea black beyond it.
facts:
  - The lens is cracked from the inside.
  - A trapdoor leads to the gallery outside.
```

```location
id: cat-cellar
name: The cellar
map: Map 2 · A
read: Barrels, and a smell of lamp oil far too strong.
facts:
  - The oil barrels are empty, their taps open.
```

### NPC

```npc
id: cat-maren
name: Maren Holt
role: The keeper's daughter
look: Soaked coat, a lantern she will not put down.
wants: To find her father before the tide turns.
voice: Short sentences. Never says his name.
stats: Commoner p. 9
secret: She drained the oil herself.
```

### Item

```item
id: cat-spyglass
name: The keeper's spyglass
type: Wondrous item
rarity: uncommon
look: Brass, dented, warm to the touch.
text: Through it you can see in darkness as if it were dim light, out to 120 feet.
secret: It shows the drowned as they were in life.
```

```item
id: cat-oil-flask
name: Flask of lamp oil
type: Trinket
card: true
look: A tin flask, half full.
text: Thrown, it splashes a 5-foot square. Fire there burns for 2 rounds.
```

### Spell named in the text

The keeper's journal mentions a [[cat-knock]] spell, which shows in italics and points to the back of the book.
