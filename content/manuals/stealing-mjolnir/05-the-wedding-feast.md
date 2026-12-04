# Scene 3: The Wedding Feast

:::wide
```scene
id: scene-the-wedding-feast
time: 50 min
type: Social
map: Map 2 · Thrym's hall
soundtrack: Feast
```
:::

Thrym's great hall. The bride eats a whole ox and eight salmon, the handmaid explains, and the crew mingles. Every slip moves the suspicion track; every good question earns a clue.

:::read-aloud
The hall is a cave of ice lit by whale-oil fires. A hundred giants turn to look at the bride. At the high table Thrym rises, spreads his arms, and laughs like a rockslide.

"At last! Bring the meat!"
:::

## Running the feast

- Let each character pick someone to work on: [[thrym|Thrym]], [[thryms-sister|his sister]], [[thryms-herald|the herald]], the guests or the kitchens.
- A good question, a clever lie or a high check earns the next secret below.
- A bad slip moves the suspicion track up 1. At 5, Thrym lifts the veil.

:::secrets Clues in the hall
1. The sister has not slept in the hall for three nights.
2. A servant mutters that the vault "has not needed guarding since Tuesday".
3. The rune-lock under the hall answers to a woman's voice.
:::

```npc
id: thrym
name: Thrym
role: Lord of the frost giants, the groom
look: A beard like a frozen waterfall, and a laugh that shakes snow from the rafters.
stats: Frost Giant
wants: Freyja, and the respect of the gods.
voice: Loud, delighted with himself, quick to anger when laughed at.
```

---

```npc
id: thryms-sister
name: Thrym's sister
role: Hostess, far too helpful
look: Taller than her brother, smiling with every tooth.
stats: Frost Giant
wants: The throne of Jötunheim.
secret: She already has the hammer.
```

:::rule The suspicion track
Start at 1 when the herald inspects the bride. Each slip adds 1. A good excuse from the bride's excuses table on the DM screen takes 1 off, once per excuse. At 5 the veil comes off and scene 5 starts early.
:::
