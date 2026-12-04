# Scene 2: Nørreport 

:::wide
```scene
id: scene-norreport
time: 35 min
type: Combat
map: Map 1 · B
soundtrack: Horror
place: norreport
art: /api/manual/day-zero/images/norreport-platform.jpg
art-y: 25%
leads-to: scene-the-choice
```
:::

The train brakes hard under Nørreport. The doors open and will not close. The platform is full of the dead, and they come in a few at a time. The group has three ways out, and the longer they fight, the louder it gets.

:::read-aloud
The train brakes hard. The lights die, and only the emergency lighting glows red. With a sigh the doors slide open, and they do not close again. Out on the platform a hundred faces turn slowly towards the light.
:::

```location
id: the-metro-car
name: The metro car
map: Map 1 · A
read: Two rows of seats, steel poles, and red emergency light. The doors on the platform side stand open.
facts:
  - Cramped. Only two creatures can stand side by side in the aisle.
  - The hatch at the front hides the manual controls.
  - The front window can be smashed (AC 13, 10 hit points). Noise +3.
```

```location
id: the-platform
name: Nørreport platform
map: Map 1 · B
read: Wet tiles, a dropped suitcase, stopped escalators, and the dead standing very still.
facts:
  - The escalators at the far end lead up to the street.
  - Anyone who steps onto the platform is in the open. Runners come from the sides.
```

## The rounds

| Round | What happens |
|---|---|
| 1 | 2 walkers come in through the open doors. |
| 2 | 2 more walkers. A screamer on the platform screams on its first turn if it is still alive. |
| 3 | 1 more walker. Then the stream stops, unless Noise calls more. |
| Noise 4 | 1d4 extra walkers next round. |
| Scream | Noise +2, and 1d4 walkers at the end of the next round. |

```quickstats
- Walker ×5 | key: Grabs, then bites a grappled target
- Screamer | key: Scream (recharge 5–6) calls 1d4 walkers
```

```scale
3: 4 walkers and the screamer. Leave out the walker in round 3.
4: As written.
5-6: One extra walker in round 1 for each character over four.
```

## Ways out

Tell the players what they can see, not what to do.

- **Hold the doors.** DC 13 Strength (Athletics) per door per round. While both doors are held, nothing more comes in.
- **The control panel** behind the hatch. DC 14 with electrician's tools (the Electrician has +8). The doors close and the train rolls on into the tunnel.
- **Smash the front window** and walk the tunnel back to the street. Noise +3, but nothing follows them into the dark.

:::tip Remember the bites
Any zombie can bite a grappled target. Ella cries: Noise +1 this scene unless someone calms her. Let Signe shout useful things mid-fight: "They follow the sound!"
:::

## Up into the rain

However they get out, end the scene on the stopped escalators.

:::read-aloud
You stumble up the dead escalators and out into the rain. Behind you, you can still hear them: the dragging steps and the moaning. The little girl is shaking in her mother's arms. Her cheeks are red with fever.

The woman looks at you. "My name is Signe. I'm a virologist at Panum. There's a serum in my lab." She holds her daughter closer. "Please."
:::

**Infection +1** for everyone who was bitten. Ella is now at 2: fever, and disadvantage on Wisdom checks.
