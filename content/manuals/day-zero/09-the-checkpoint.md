---
short: Checkpoint
---
# Scene 6: The Checkpoint

:::wide
```scene
id: scene-the-checkpoint
time: 60 min
type: Social, Combat
map: Map 5
soundtrack: Tension
place: gothersgade-checkpoint
leads-to: scene-kastellet
```
:::

Route B, only if the group said no to Signe or went straight for Kastellet. Play it instead of scenes 4 and 5. The players should feel the price of their choice: chaos on Gothersgade, a bite check at gunpoint, and a fight that comes to them.

## Gothersgade (10 min)

:::read-aloud
Burning cars line Gothersgade. At the crossing by Kongens Have, blue light flashes from a side street. An ambulance, sirens screaming, coming straight at you.
:::

- Everyone makes a DC 13 Dexterity saving throw: 2d6 bludgeoning damage on a failure, half on a success.
- The police van is wrecked. **Noise +3.**
- The ambulance's back doors swing open. Something inside is moving.
- Fifty metres ahead: floodlights and razor wire at the gate into Kongens Have.

## The checkpoint (20 min)

:::read-aloud
"Hands up! Walk slowly into the light!" Floodlights, razor wire and four young soldiers in uniform. By the gate, three bodies lie under tarpaulins.
:::

```npc
id: rasmus-krogh
name: Officer Rasmus Krogh
role: Police officer, holding the gate into Kongens Have
look: Exhausted and shaking, a flashlight in one hand and a pistol in the other.
stats: Officer
wants: To follow the rule. Nobody with a bite gets through.
voice: By the book, until it breaks.
secret: He does not want to shoot anyone else tonight (Insight DC 13).
```

Krogh checks everyone for bites with his flashlight, one at a time.

- **A bitten character** has to hide it: DC 13 Charisma (Deception), or someone makes a distraction. The Cop's badge gives advantage.
- **If the bite is found,** he raises his pistol. "Step away from him." Everyone freezes.

## The fight comes (30 min)

In the middle of the inspection, however it is going:

| Round | What happens |
|---|---|
| 1 | 3 walkers in paramedic uniforms and hospital gowns stagger out of the ambulance. |
| 2 | A runner comes over the fence from Kongens Have. |
| 3 | A screamer climbs onto the ambulance roof. |
| 4 | A soldier is bitten right in front of Krogh. Now he has to follow his own rule. |

```quickstats
- Walker ×3 | key: Grabs, then bites a grappled target
- Runner | key: Pounce knocks prone, then bites
- Screamer | key: Scream calls 1d4 walkers
- Soldier ×4 | key: Fights with the group. Scared, misses often
- Rasmus Krogh | as: Officer | key: Pistol. Hesitates in round 4
```

```scale
3: Two walkers from the ambulance.
4: As written.
5-6: Four walkers from the ambulance, and a second runner in round 3.
```

## After the fight

- **If they saved Krogh:** "I saw nothing. Go." He gives them 2 [[tactical-vest|tactical vests]] and a [[box-of-ammo]].
- **If it went wrong:** they climb the fence and cross the dark Kongens Have on foot.

```item
id: tactical-vest
name: Tactical vest
type: Armor
card: true
look: Still warm. Someone's name is written on the collar.
text: +2 AC while worn. 1 minute to put on or take off.
```

```item
id: box-of-ammo
name: Box of ammo
type: Gear, single use
card: true
look: 9 mm, an army stamp on the lid.
text: Raise one ammo die by one step (to a maximum of d6).
```

**Infection +1** for everyone bitten when they reach the checkpoint.

## On to Kastellet

They reach Kastellet at about 02:30, early. Captain Mortensen asks at the gate: "Dr Signe Holm from Panum? She was meant to bring the samples." The group gets three preparations for the finale (scene 7), but no cure.
