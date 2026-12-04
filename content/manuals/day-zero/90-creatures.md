# Creatures

Every creature in Day Zero. The quick stats in each scene point here. The zombies are built on the Zombie from the SRD 5.1, with the bite and infection rules of this book. The Thug is from the SRD 5.1. Soldiers and officers are new.

All zombies share three things: they are immune to poison damage and to the charmed, frightened and poisoned conditions; they have darkvision; and any of them can bite a creature it has grappled.

```statblock
id: walker
name: Walker
size: Medium
type: undead
alignment: unaligned
ac: "8"
hp: 13 (2d8 + 4)
speed: 20 ft.
str: 13
dex: 6
con: 16
int: 3
wis: 6
cha: 5
immunities: poison
conditions: charmed, frightened, poisoned
senses: darkvision 60 ft., passive Perception 8
languages: —
cr: 1/8 (25 XP)
traits:
  - name: Undead Fortitude
    text: If damage reduces the walker to 0 hit points, it makes a Constitution saving throw with a DC of 5 + the damage taken, unless the damage is from a critical hit or a headshot. On a success, it drops to 1 hit point instead.
  - name: Drawn to Noise
    text: The walker moves towards the loudest noise it can hear.
actions:
  - name: Grab
    text: "*Melee Weapon Attack:* +3 to hit, reach 5 ft., one target. *Hit:* 4 (1d4 + 1) bludgeoning damage, and the target is grappled (escape DC 11)."
  - name: Bite
    text: "*Melee Weapon Attack:* +3 to hit, reach 5 ft., one creature grappled by the walker. *Hit:* 4 (1d4 + 1) piercing damage, and the target must succeed on a DC 12 Constitution saving throw or its infection goes up by 1."
```

```statblock
id: screamer
name: Screamer
size: Medium
type: undead
alignment: unaligned
ac: "10"
hp: 13 (2d8 + 4)
speed: 30 ft.
str: 10
dex: 12
con: 10
int: 3
wis: 8
cha: 5
immunities: poison
conditions: charmed, frightened, poisoned
senses: darkvision 60 ft., passive Perception 9
languages: —
cr: 1/4 (50 XP)
actions:
  - name: Scream (Recharge 5–6)
    text: Noise +2. Each creature within 30 feet that can hear it must succeed on a DC 11 Charisma saving throw or be frightened until the end of its next turn. 1d4 walkers arrive at the end of the next round.
  - name: Grab
    text: "*Melee Weapon Attack:* +2 to hit, reach 5 ft., one target. *Hit:* 2 (1d4) bludgeoning damage, and the target is grappled (escape DC 10)."
  - name: Bite
    text: "*Melee Weapon Attack:* +2 to hit, reach 5 ft., one creature grappled by the screamer. *Hit:* 2 (1d4) piercing damage, and the target must succeed on a DC 12 Constitution saving throw or its infection goes up by 1."
```

```statblock
id: runner
name: Runner
size: Medium
type: undead
alignment: unaligned
ac: "12"
hp: 22 (4d8 + 4)
speed: 40 ft.
str: 14
dex: 15
con: 12
int: 3
wis: 10
cha: 5
immunities: poison
conditions: charmed, frightened, poisoned
senses: darkvision 60 ft., passive Perception 10
languages: —
cr: 1/2 (100 XP)
traits:
  - name: Pounce
    text: If the runner moves at least 20 feet straight towards a creature and then hits it with a claw attack on the same turn, the target must succeed on a DC 12 Strength saving throw or be knocked prone. If the target is prone, the runner can make one bite attack against it as a bonus action.
actions:
  - name: Claw
    text: "*Melee Weapon Attack:* +4 to hit, reach 5 ft., one target. *Hit:* 5 (1d6 + 2) slashing damage."
  - name: Bite
    text: "*Melee Weapon Attack:* +4 to hit, reach 5 ft., one creature. *Hit:* 5 (1d6 + 2) piercing damage, and the target must succeed on a DC 12 Constitution saving throw or its infection goes up by 1."
```

```statblock
id: bloater
name: Bloater
size: Medium
type: undead
alignment: unaligned
ac: "8"
hp: 22 (3d8 + 9)
speed: 15 ft.
str: 15
dex: 4
con: 16
int: 2
wis: 6
cha: 3
immunities: poison
conditions: charmed, frightened, poisoned
senses: darkvision 60 ft., passive Perception 8
languages: —
cr: 1/2 (100 XP)
traits:
  - name: Burst
    text: When the bloater dies, each creature within 10 feet of it must make a DC 12 Dexterity saving throw. On a failure, a creature takes 7 (2d6) acid damage and must succeed on a DC 10 Constitution saving throw or its infection goes up by 1. On a success, it takes half as much damage and is not infected.
  - name: Flammable
    text: Fire damage makes the bloater burst at once.
actions:
  - name: Slam
    text: "*Melee Weapon Attack:* +4 to hit, reach 5 ft., one target. *Hit:* 6 (1d8 + 2) bludgeoning damage."
```

```statblock
id: colossus
name: Colossus
size: Large
type: undead
alignment: unaligned
ac: 14 (riot gear)
hp: 95 (10d10 + 40)
speed: 30 ft.
str: 20
dex: 10
con: 16
int: 3
wis: 10
cha: 5
resistances: piercing (until its riot gear cracks)
immunities: poison
conditions: charmed, frightened, poisoned
senses: darkvision 60 ft., passive Perception 10
languages: —
cr: 5 (1,800 XP)
traits:
  - name: Riot Gear
    text: Once the Colossus has taken 25 damage in total, its gear cracks. Its AC drops to 10 and it loses its resistance to piercing damage.
  - name: Unstoppable (1/Day)
    text: If the Colossus fails a saving throw, it can choose to succeed instead.
  - name: Undead Fortitude
    text: If damage reduces the Colossus to 0 hit points, it makes a Constitution saving throw with a DC of 5 + the damage taken, unless the damage is from a critical hit or a headshot. On a success, it drops to 1 hit point instead.
actions:
  - name: Multiattack
    text: The Colossus makes two slam attacks, or one slam and one bite.
  - name: Slam
    text: "*Melee Weapon Attack:* +7 to hit, reach 5 ft., one target. *Hit:* 10 (1d10 + 5) bludgeoning damage. Instead of dealing damage, the Colossus can grapple a Medium or smaller target (escape DC 15)."
  - name: Bite
    text: "*Melee Weapon Attack:* +7 to hit, reach 5 ft., one creature grappled by the Colossus. *Hit:* 10 (1d10 + 5) piercing damage, and the target must succeed on a DC 12 Constitution saving throw or its infection goes up by 1."
  - name: Throw
    text: The Colossus throws a creature it is grappling, or a car door, up to 20 feet. The target must succeed on a DC 15 Strength saving throw or take 7 (2d6) bludgeoning damage and be knocked prone.
  - name: Roar (Recharge 5–6)
    text: Noise +3. Every walker within 60 feet moves up to its speed towards the Colossus's target.
bonus:
  - name: Bulldozer (Recharge 5–6)
    text: The Colossus moves 15 feet in a straight line. Each creature in its path must succeed on a DC 14 Strength saving throw or be knocked prone.
```

```statblock
id: creature
name: Creature
size: Medium
type: humanoid
alignment: neutral
ac: 12
hp: 11 (2d8 + 2)
speed: 30 ft.
str: 10
dex: 10
con: 10
int: 10
wis: 10
cha: 10
senses: passive Perception 10
languages: Common
cr: 1/4 (50 XP)
traits:
  - name: Trait
    text: What it does.
actions:
  - name: Attack
    text: "*Melee Weapon Attack:* +2 to hit, reach 5 ft., one target. *Hit:* 3 (1d6) bludgeoning damage."
```

:::rule The horde
A horde is hundreds of zombies filling an area, such as a street, the bridge, or the King's Gate and 30 feet around it. It cannot be killed. Run it as a moving danger, not a monster: it moves 10 feet towards the loudest noise every round, and its area is difficult terrain.

- **On initiative 20:** everyone in the area makes a DC 10 Charisma saving throw or panics for 1 minute.
- **On initiative 8:** everyone in the area makes a DC 13 Dexterity saving throw. On a failure they take 10 (3d6) piercing damage, and on a failure by 5 or more they also make an infection save.
- **Dodge** gives advantage on the Dexterity save. **Hide** (DC 14 Stealth) means automatic success while hidden. **Fire,** a Molotov or the fuel trap, pushes it back 10 feet and stops it for a round.
:::

```statblock
id: soldier
name: Soldier
size: Medium
type: humanoid (human)
alignment: any alignment
ac: 15 (tactical vest)
hp: 16 (3d8 + 3)
speed: 30 ft.
str: 12
dex: 13
con: 12
int: 10
wis: 10
cha: 10
skills: Perception +2
senses: passive Perception 12
languages: Danish, English
cr: 1/2 (100 XP)
traits:
  - name: Scared
    text: The soldier has disadvantage on attack rolls while it can see three or more zombies.
actions:
  - name: Rifle
    text: "*Ranged Weapon Attack:* +4 to hit, range 150/600 ft., one target. *Hit:* 9 (2d8) piercing damage. Noise +2."
```

```statblock
id: officer
name: Officer
size: Medium
type: humanoid (human)
alignment: any alignment
ac: 15 (tactical vest)
hp: 45 (7d8 + 14)
speed: 30 ft.
str: 13
dex: 14
con: 14
int: 11
wis: 13
cha: 12
skills: Insight +3, Perception +3
senses: passive Perception 13
languages: Danish, English
cr: 2 (450 XP)
actions:
  - name: Multiattack
    text: The officer makes two attacks.
  - name: Pistol or Rifle
    text: "*Ranged Weapon Attack:* +5 to hit, range 50/150 ft. (pistol) or 150/600 ft. (rifle), one target. *Hit:* 9 (2d6 + 2) piercing damage. Noise +2."
  - name: Baton
    text: "*Melee Weapon Attack:* +4 to hit, reach 5 ft., one target. *Hit:* 4 (1d6 + 1) bludgeoning damage."
```
[column break]
```statblock
id: thug
name: Thug
size: Medium
type: humanoid (any race)
alignment: any non-good alignment
ac: 11 (leather armor)
hp: 32 (5d8 + 10)
speed: 30 ft.
str: 15
dex: 11
con: 14
int: 10
wis: 10
cha: 11
skills: Intimidation +2
senses: passive Perception 10
languages: any one language (usually Common)
cr: 1/2 (100 XP)
traits:
  - name: Pack Tactics
    text: The thug has advantage on an attack roll against a creature if at least one of the thug's allies is within 5 ft. of the creature and the ally isn't incapacitated.
actions:
  - name: Multiattack
    text: The thug makes two melee attacks.
  - name: Mace
    text: "*Melee Weapon Attack:* +4 to hit, reach 5 ft., one creature. *Hit:* 5 (1d6 + 2) bludgeoning damage."
  - name: Heavy Crossbow
    text: "*Ranged Weapon Attack:* +2 to hit, range 100/400 ft., one target. *Hit:* 5 (1d10) piercing damage."
source: SRD 5.1
```
