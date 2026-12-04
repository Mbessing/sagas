# Scene 7: Kastellet

:::wide
```scene
id: scene-kastellet
time: 15 min
type: Social
map: Map 4 · A
soundtrack: Rain
place: kastellet
leads-to: scene-the-bastion
art: /api/manual/day-zero/images/kastellet.jpg
```
:::

The gate at Kastellet. A captain checks everyone for fever by flashlight. Groups that come the long way through Panum get in on the samples. Groups that came by the checkpoint are early, and get time to prepare the bastion.

**Act 3 starts: infection +1** for everyone still infected. Anyone who reaches 4 turns at the end of their next turn. Give them one last heroic action first.

:::read-aloud
The red buildings of Kastellet glow in the floodlights. At the gate an exhausted officer waits with four soldiers and a flashlight. "Line up. I need to see your eyes."
:::

```npc
id: line-mortensen
name: Capt. Line Mortensen
role: Army officer, holding the gate at Kastellet
look: Rain on her helmet, a rifle across her chest, four soldiers left.
stats: Officer
wants: Everyone healthy on the helicopter by six. The sick do not board.
voice: Exhausted and by the book, kind underneath.
```

## The gate

Mortensen checks everyone for symptoms. Infection 3 means a fever she can see.

- **Getting a sick character in:** DC 14 Charisma (Deception) or DC 16 Charisma (Persuasion), or show her the serum or the samples. The Cop's badge gives advantage.
- **Signe vouches for them:** "They're my team." Advantage on the check.
- **Arriving from Panum with the samples:** skip the check. The samples get everyone in.

## Preparations (Route B only)

A group that came by the checkpoint arrives at about 02:30 and has three hours. They choose **three preparations**, one hour each.

| Preparation | Effect in the finale |
|---|---|
| Barricade the gate | The horde breaks through 2 rounds later. |
| Fuel trap | 4d6 fire in a 20-foot area, DC 13 Dexterity for half. Pushes the horde back. |
| Firing position on the mill | Advantage on ranged attacks. |
| A line of flares | Zombies cannot cross the line for 3 rounds. |

```item
id: flares
name: Flares
type: Gear
card: true
look: Red light and hissing smoke.
text: 'Action: light one and place it. Zombies will not come within 10 feet of it for 3 rounds. Noise +1 each. Four flares.'
```

:::tip Short on time?
A group that comes from Panum with the samples can skip this scene entirely. Read the box above, let Mortensen wave them through, and start the finale.
:::
