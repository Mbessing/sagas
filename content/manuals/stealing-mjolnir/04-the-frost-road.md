# Scene 2: The Frost Road

:::wide
```scene
id: scene-the-frost-road
art-at: bottom
time: 35 min
type: Combat
map: Map 1 · The ice bridge
soundtrack: Frozen wilds
```
:::

The bridal cart crosses the ice bridge into Jötunheim. A troll wants a kiss from the bride as a toll, and a pack of winter wolves has followed the cart since dawn.

:::read-aloud
The bridge is a single arch of blue ice, wide enough for the cart and nothing else. Below it there is only fog. At the far end a shape the size of a haystack unfolds itself and holds out a hand.

"Toll," it says. "One kiss. From the pretty one."
:::

```location
id: the-ice-bridge
name: The ice bridge
map: Map 1 · A
read: A single arch of blue ice, slick as glass, over a drop you cannot see the bottom of.
facts:
  - A creature knocked prone within 5 feet of the edge must succeed on a DC 12 Dexterity saving throw or slide off. It hangs from the edge until someone pulls it up with an action.
  - The fog hides the drop. Anything that falls is gone.
```

## The toll

- The troll wants a kiss, not a fight.
- A character who talks it down, bribes it or distracts it moves things along.
- If the bride kisses it, that player gets inspiration on the spot.
- If anyone draws steel, it smashes the bridge rail and the fight starts with the troll on the wolves' side.

## The wolves

When the cart reaches the middle of the bridge, the wolves attack from behind.

```quickstats
- Winter Wolf | key: Cold Breath (15 ft. cone), bite knocks prone
- Wolf ×3 | key: Pack Tactics, bite knocks prone
- Troll | key: Only if provoked. Regenerates unless burned
```

```scale
3: 1 winter wolf, 2 wolves
4: 1 winter wolf, 3 wolves
5-6: 2 winter wolves, 4 wolves
```

:::tip The bridge is the enemy
Wolves fall too. Let the players knock them off the edge: it is faster and funnier than grinding down hit points.
:::

## The herald

At the far side, Thrym's herald inspects the bride. Ask the bride's player how she greets him, and let the handmaid explain anything strange. Every slip here starts the **suspicion track** on the DM screen at 1.

```npc
id: thryms-herald
name: Thrym's herald
role: Gatekeeper, pompous, easily flattered
look: His beard is plaited with icicles that chime when he bows.
stats: Veteran
wants: A bride worthy of his lord, and credit for finding her.
voice: Announces everything, including his own entrances.
```
