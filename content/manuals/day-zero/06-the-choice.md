# Scene 3: The Choice

:::wide
```scene
id: scene-the-choice
time: 15 min
type: Choice
map: None
soundtrack: Rain
place: norreport
leads-to:
  - scene-the-bridge: Help Signe
  - scene-the-checkpoint: Refuse
art: /api/manual/day-zero/images/norreport-street.jpg
```
:::

The street above Nørreport. A police van stands abandoned with its lights on. Its radio tells the group that the Panum samples are worth a seat on the helicopter, and Signe asks for help. The players choose the road.

:::read-aloud
Rain lashes Nørreport. A bus stands across the road, a car alarm wails, and people run in every direction. Shapes in the dark that move wrong. Twenty metres away an abandoned police van, a big personnel carrier, stands with its lights flashing and its doors open. The radio crackles.
:::

## The police van

- **Starting it:** DC 12 with electrician's tools, or the Cop's badge and know-how. Anyone else: DC 15 Dexterity.
- **In the glove box:** a [[police-pistol]] and a [[first-aid-kit]].

:::handout Police radio {#police-radio}
"All units: the Danish Health Authority requires the samples from the Panum Institute to be brought to Kastellet. Whoever delivers them gets priority boarding on the evacuation. Repeat: priority boarding…"
:::

On DR P1 in the cab: "Indre By is closed off. Fires on Gothersgade." To the east the sky glows orange over the rooftops.

```item
id: police-pistol
name: Police pistol
type: Weapon (ranged)
card: true
look: Found in the glove box of the abandoned police van.
text: 'Ranged, 50/150 ft, 2d6 piercing. Ammo die d4. Noise +2 every turn you shoot.'
```

```item
id: first-aid-kit
name: First aid kit
type: Healing
card: true
look: A red police-issue bag. Half the bandages are gone.
text: 'Action: a creature you can touch regains 2d4 + 2 hit points. Three uses.'
```

## Signe asks

:::read-aloud
Signe stands in the rain with Ella in her arms. "Panum is ten minutes from here. The lab is locked: my card and my code. But I can't get in there alone." She looks at her daughter. "There's a serum. It can save her. And anyone else who's been bitten."
:::

## The choice

| Choice | What happens |
|---|---|
| **Panum** | Over Dronning Louise's Bridge. Play scenes 4 and 5. |
| **Straight to Kastellet** | Down Gothersgade. Play scene 6. |
| **No thanks** | Signe takes Ella and walks off towards the bridge alone. Play scene 6. |

:::tip Make Panum the obvious choice
Panum is the main road through this adventure: the serum, the samples and the hardest choice of the night are there. Give the players every reason to go, but let them say no. Scene 6 makes them feel the price.
:::

If a character is already bitten, remind them quietly that the serum would help them too. If the Researcher is at the table, their Panum access card opens the front doors.
