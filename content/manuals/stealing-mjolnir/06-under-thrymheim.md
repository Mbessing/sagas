# Scene 4: Under Thrymheim

:::wide
```scene
id: scene-under-thrymheim
time: 50 min
type: Exploration
map: Map 3 · The caverns
soundtrack: Deep caves
```
:::

The heist. Under the hall, the crew finds a rune-lock door, a frozen river and a sleeping guardian. The vault holds the hammer's iron gloves and its belt of strength, but the hammer itself is gone.

```location
id: the-rune-lock-door
name: The rune-lock door
map: Map 3 · A
read: Twelve runes glow faintly blue across a door of black ice.
facts:
  - It opens to a woman's voice speaking Thrym's name (clue 3), or a DC 15 Intelligence (Arcana) check.
  - A failed check sounds a low horn in the hall above. Suspicion +1.
  - A [[knock]] spell opens it too, but the knock booms through the hall above. Suspicion +1.
```

```location
id: the-frozen-river
name: The frozen river
map: Map 3 · B
read: A river of ice runs through the cavern, groaning as something moves beneath it.
facts:
  - Crossing in a hurry: DC 12 Dexterity (Acrobatics) or fall through into freezing water (2d6 cold damage).
  - The troll sleeps on the far bank.
```

```location
id: the-vault
name: The vault
map: Map 3 · C
read: An empty iron cradle, a pair of iron gloves, a heavy belt, and fresh tracks leading back up.
facts:
  - The gloves and belt are here. Only someone wearing the gloves can lift Mjölnir.
  - A note in runes only Grímr can read: "Tomorrow, brother."
```

```quickstats
- Troll | key: Regenerates unless burned. Wakes on a loud noise
```

```scale
3: The troll starts at half hit points.
4: As written.
5-6: The troll wakes at the first noise and fights at once.
```
