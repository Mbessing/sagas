# Scene 5: Panum

:::wide
```scene
id: scene-panum
time: 45 min
type: Social
map: Map 3
soundtrack: Tension
place: panum
leads-to: scene-kastellet
art: /api/manual/day-zero/images/panum.jpg
art-size: tall
```
:::

Route A. A guard and a dozen survivors hold the Panum Institute. Kasper wants Ella left outside. In the middle of the argument the back barricade gives way. Afterwards the lab has the serum, the samples and Signe's van, and maybe a choice nobody wants to make.

:::read-aloud
Behind the glass doors: barricades of lab benches and chairs. A man with a fire axe steps into the beam of a flashlight. "Not one step closer."
:::

```npc
id: kasper-thomsen
name: Kasper Thomsen
role: Security guard, holding Panum with about 12 survivors
look: Soaked uniform, a red fire axe, and the face of a man who hasn't sat down since six.
stats: Thug
wants: To keep his people alive. Trades for guns, ammo and medicine.
voice: Tired, stubborn, protective. Hates being told what to do.
conflict: He sees Ella's arm. "The kid stays outside."
```

## Getting in

- **Talk:** DC 13 Charisma (Persuasion or Intimidation). A plan that also helps his people gives advantage.
- **Trade:** guns, ammo or a medicine kit count as much as the dice. The first aid kit from the van is enough for him to listen.
- **The Researcher's card** opens the side door, but Kasper's people see it on the cameras.

## The barricade breaks

In the middle of the negotiation, however it is going, the back barricade gives way.

| Round | What happens |
|---|---|
| 1 | 3 walkers stagger in through the gap. |
| 2 | 1 walker and 1 runner. |
| 3 | Kasper's people fall back. Kasper fights beside the group. |

```quickstats
- Walker ×4 | key: Grabs, then bites a grappled target
- Runner | key: Pounce knocks prone, then bites
- Kasper Thomsen | as: Thug | key: On the group's side from round 3
```

```scale
3: 3 walkers and the runner.
4: As written.
5-6: 1 more walker and 1 more runner in round 2.
```

After the fight Kasper lets them in. If Ella was the problem, she no longer is: he saw them fight for his people.

```location
id: the-generator
name: The basement generator
map: Map 3 · C
read: A dark basement, a yellow generator, and three figures in lab coats standing among the shelves.
facts:
  - Optional. Starting it takes three tries with electrician's tools, DC 14. Each failure is Noise +1.
  - 3 walkers in lab coats wait in the dark.
  - Power on, the lab freezer holds 2 good doses of serum. No power, only 1.
```

```location
id: signes-lab
name: Signe's lab
map: Map 3 · B
read: Red emergency light, papers on a wet floor, and a freezer humming in the corner.
facts:
  - Signe's card and code open the door. Nothing else does.
  - In the freezer, the serum and the samples from patient zero.
  - In the cupboard, 3 medicine kits and 2 adrenaline shots.
  - On Signe's desk, her lab notes.
  - On a hook, the keys to Signe's van in the underground garage.
```

:::handout Signe's lab notes {#signes-lab-notes}
*Sample RF-0 received Fri 14:20. Unusual affinity for the brain stem. Sent to Rigshospitalet 16:00 for clinical comparison. My signature. S.H.*
:::

A player who reads the notes can work out the secret: patient zero's sample came through Signe's lab first, two hours before the first patients reached Rigshospitalet. If they ask her, she answers honestly, and it is the only time she cries.

## What the lab holds

```item
id: serum
name: Serum dose
type: Key item, single use
card: true
look: A small vial of clear liquid, cold to the touch.
text: 'Action: inject yourself or a creature you can touch. Its infection drops to 0. Only works on the living.'
```
---
```item
id: panum-samples
name: The Panum samples
type: Key item
card: true
look: A sealed cooler with samples from patient zero. Heavier than it looks.
text: Show it at the gate at Kastellet. Whoever delivers it gets priority boarding.
```
---
```item
id: adrenaline-shot
name: Adrenaline shot
type: Healing, single use
card: true
look: An auto-injector from the Panum supply room.
text: 'Bonus action, on yourself or a creature next to you: regain 2d4 + 2 hit points and end the frightened condition.'
```
---
```item
id: medicine-kit
name: Medicine kit
type: Healing
card: true
look: Proper hospital gear from the supply room.
text: 'The Nurse can use a charge to restore 5 hit points or lower infection by 1 (DC 15, never below 1). Anyone can use a charge to let a creature spend Hit Dice on a short rest. Three charges.'
```
---
```item
id: van-keys
name: Van keys
type: Key item
card: true
look: Signe's white van, in the underground garage. A small yellow keyring hangs from it. Ella's.
text: Seats everyone. Gets the group to Kastellet.
```

## The dilemma

If there is only one dose and a character is bitten too, the group must choose between that character and Ella. Signe never asks for the dose herself. Let the players decide, and give them time.

:::rewards
- The serum: 1 or 2 doses.
- The samples, worth priority boarding.
- 3 medicine kits, 2 adrenaline shots and the van.
:::

## On to Kastellet

Signe's van through Østerbro. Narrate it in a few lines: dark streets, a burning bus, a soldier waving them through. They reach Kastellet at about 05:15, late. In the finale the zombies are already inside.
