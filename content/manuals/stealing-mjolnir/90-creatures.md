# Creatures

Every creature in this Saga, from the SRD 5.1. The quick stats tables in each scene point here.

```statblock
id: frost-giant
name: Frost Giant
size: Huge
type: giant
alignment: neutral evil
ac: 15 (patchwork armor)
hp: 138 (12d12 + 60)
speed: 40 ft.
str: 23
dex: 9
con: 21
int: 9
wis: 10
cha: 12
saves: Con +8, Wis +3, Cha +4
skills: Athletics +9, Perception +3
immunities: cold
senses: passive Perception 13
languages: Giant
cr: 8 (3,900 XP)
actions:
  - name: Multiattack
    text: The giant makes two greataxe attacks.
  - name: Greataxe
    text: "*Melee Weapon Attack:* +9 to hit, reach 10 ft., one target. *Hit:* 25 (3d12 + 6) slashing damage."
  - name: Rock
    text: "*Ranged Weapon Attack:* +9 to hit, range 60/240 ft., one target. *Hit:* 28 (4d10 + 6) bludgeoning damage."
source: SRD 5.1
```

```statblock
id: troll
name: Troll
size: Large
type: giant
alignment: chaotic evil
ac: 15 (natural armor)
hp: 84 (8d10 + 40)
speed: 30 ft.
str: 18
dex: 13
con: 20
int: 7
wis: 9
cha: 7
skills: Perception +2
senses: darkvision 60 ft., passive Perception 12
languages: Giant
cr: 5 (1,800 XP)
traits:
  - name: Keen Smell
    text: The troll has advantage on Wisdom (Perception) checks that rely on smell.
  - name: Regeneration
    text: The troll regains 10 hit points at the start of its turn. If the troll takes acid or fire damage, this trait doesn't function at the start of the troll's next turn. The troll dies only if it starts its turn with 0 hit points and doesn't regenerate.
actions:
  - name: Multiattack
    text: "The troll makes three attacks: one with its bite and two with its claws."
  - name: Bite
    text: "*Melee Weapon Attack:* +7 to hit, reach 5 ft., one target. *Hit:* 7 (1d6 + 4) piercing damage."
  - name: Claw
    text: "*Melee Weapon Attack:* +7 to hit, reach 5 ft., one target. *Hit:* 11 (2d6 + 4) slashing damage."
source: SRD 5.1
```

```statblock
id: veteran
name: Veteran
size: Medium
type: humanoid (any race)
alignment: any alignment
ac: 17 (splint)
hp: 58 (9d8 + 18)
speed: 30 ft.
str: 16
dex: 13
con: 14
int: 10
wis: 11
cha: 10
skills: Athletics +5, Perception +2
senses: passive Perception 12
languages: any one language (usually Common)
cr: 3 (700 XP)
actions:
  - name: Multiattack
    text: The veteran makes two longsword attacks. If it has a shortsword drawn, it can also make a shortsword attack.
  - name: Longsword
    text: "*Melee Weapon Attack:* +5 to hit, reach 5 ft., one target. *Hit:* 7 (1d8 + 3) slashing damage, or 8 (1d10 + 3) slashing damage if used with two hands."
  - name: Shortsword
    text: "*Melee Weapon Attack:* +5 to hit, reach 5 ft., one target. *Hit:* 6 (1d6 + 3) piercing damage."
  - name: Heavy Crossbow
    text: "*Ranged Weapon Attack:* +3 to hit, range 100/400 ft., one target. *Hit:* 6 (1d10 + 1) piercing damage."
source: SRD 5.1
```

```statblock
id: winter-wolf
name: Winter Wolf
size: Large
type: monstrosity
alignment: neutral evil
ac: 13 (natural armor)
hp: 75 (10d10 + 20)
speed: 50 ft.
str: 18
dex: 13
con: 14
int: 7
wis: 12
cha: 8
skills: Perception +5, Stealth +3
immunities: cold
senses: passive Perception 15
languages: Common, Giant, Winter Wolf
cr: 3 (700 XP)
traits:
  - name: Keen Hearing and Smell
    text: The wolf has advantage on Wisdom (Perception) checks that rely on hearing or smell.
  - name: Pack Tactics
    text: The wolf has advantage on an attack roll against a creature if at least one of the wolf's allies is within 5 feet of the creature and the ally isn't incapacitated.
  - name: Snow Camouflage
    text: The wolf has advantage on Dexterity (Stealth) checks made to hide in snowy terrain.
actions:
  - name: Bite
    text: "*Melee Weapon Attack:* +6 to hit, reach 5 ft., one target. *Hit:* 11 (2d6 + 4) piercing damage. If the target is a creature, it must succeed on a DC 14 Strength saving throw or be knocked prone."
  - name: Cold Breath (Recharge 5–6)
    text: The wolf exhales a blast of freezing wind in a 15-foot cone. Each creature in that area must make a DC 12 Dexterity saving throw, taking 18 (4d8) cold damage on a failed save, or half as much damage on a successful one.
source: SRD 5.1
```

```statblock
id: wolf
name: Wolf
size: Medium
type: beast
alignment: unaligned
ac: 13 (natural armor)
hp: 11 (2d8 + 2)
speed: 40 ft.
str: 12
dex: 15
con: 12
int: 3
wis: 12
cha: 6
skills: Perception +3, Stealth +4
senses: passive Perception 13
languages: "—"
cr: 1/4 (50 XP)
traits:
  - name: Keen Hearing and Smell
    text: The wolf has advantage on Wisdom (Perception) checks that rely on hearing or smell.
  - name: Pack Tactics
    text: The wolf has advantage on an attack roll against a creature if at least one of the wolf's allies is within 5 feet of the creature and the ally isn't incapacitated.
actions:
  - name: Bite
    text: "*Melee Weapon Attack:* +4 to hit, reach 5 ft., one target. *Hit:* 7 (2d4 + 2) piercing damage. If the target is a creature, it must succeed on a DC 11 Strength saving throw or be knocked prone."
source: SRD 5.1
```

## Spells

The spells named in this Saga, from the SRD 5.1.

```spell
name: Knock
level: 2nd-level transmutation
casting: 1 action
range: 60 feet
components: V
duration: Instantaneous
text: 'Choose an object that you can see within range. The object can be a door, a box, a chest, a set of manacles, a padlock, or another object that contains a mundane or magical means that prevents access.


  A target that is held shut by a mundane lock or that is stuck or barred becomes unlocked, unstuck, or unbarred. If the object has multiple locks, only one of them is unlocked.


  If you choose a target that is held shut with arcane lock, that spell is suppressed for 10 minutes, during which time the target can be opened and shut normally.


  When you cast the spell, a loud knock, audible from as far away as 300 feet, emanates from the target object.'
```

---

```spell
name: Thunderwave
level: 1st-level evocation
casting: 1 action
range: Self
components: V, S
duration: Instantaneous
text: 'A wave of thunderous force sweeps out from you. Each creature in a 15-foot cube originating from you must make a constitution saving throw. On a failed save, a creature takes 2d8 thunder damage and is pushed 10 feet away from you. On a successful save, the creature takes half as much damage and isn''t pushed.


  In addition, unsecured objects that are completely within the area of effect are automatically pushed 10 feet away from you by the spell''s effect, and the spell emits a thunderous boom audible out to 300 feet.'
```
