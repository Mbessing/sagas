---
short: Last train
template: at-a-glance
keywords:
  - test clance
---
# Scene 1: The Last Train

:::wide
```scene
id: scene-the-last-train
time: 25 min
type: Social, Combat
map: Map 1 · A
soundtrack: Dark city
place: norreport
leads-to: scene-norreport
art: /api/manual/day-zero/images/metro.jpg
```
:::

The characters meet on the last metro towards Kongens Nytorv. A man in a suit coughs blood, dies, and gets up again. By the end of the scene Ella has been bitten, the players have learned that the dead go for the head, and the train is pulling into Nørreport.

:::cue Dark city
Dim the lights before you read. Switch to **Horror** when the man lifts his head.
:::

## The alert (5 min)

Read the story so far from *Before you play* slowly, pausing after each time. Then put the emergency alert on the table and give the players a moment to read it. Remind them: Kastellet, six o'clock, the sick are turned away.

## The metro car (10 min)

:::read-aloud
The metro is still running. It has no driver who can run away. You have all taken the first train towards Kongens Nytorv to get to Kastellet. The car is full of backpacks and frightened eyes. Nobody talks. Someone coughs.

Across from you sits a man in a dark suit. He is pale and sweating, and he coughs into a white handkerchief that is slowly turning red. Next to him a woman holds a little girl in a yellow raincoat. The girl stares at the man. Her mother pulls her a little closer.

It is ten past midnight. Who are you, and what did you see tonight?
:::

Let two or three players introduce their characters, about a minute each. Then the man collapses.

```npc
id: signe-holm
name: Signe Holm
role: Virologist at the Panum Institute, 41
look: Wet coat, a lab badge on a lanyard, and both arms around her daughter.
stats: none
wants: Get Ella to the serum in her lab, then to Kastellet.
voice: Sharp and dry. Gives orders like someone used to being right.
offers: She knows how it spreads, can tell how far an infection has gone, and has the lab code, the serum, a van and her name on the evacuation list.
secret: Her lab received the sample from patient zero first. She is afraid she started this.
```

```npc
id: ella-holm
name: Ella Holm
role: Signe's daughter, 7
look: A yellow raincoat, a small yellow keyring, and very big eyes.
stats: none
wants: Her mum. To go home.
voice: Asks questions nobody wants to answer. Goes quiet when the fever rises.
noise: Scared and feverish, she adds Noise +1 each scene unless someone calms her (DC 12 Wisdom (Medicine) or Charisma (Persuasion)).
portrait: /api/manual/day-zero/images/ella-holm-mx9350ra.jpg
```

## He goes still

:::read-aloud
The man in the suit coughs again, deeper now, and the handkerchief is soaked. Then he goes quiet. His head drops to his chest and his arm slides off the seat.

A woman screams. Someone presses the emergency button. Nothing happens. The train runs on into the dark, and a calm voice from the speaker says: "Next station: Nørreport."

The woman with the little girl stares at him. She does not look shocked. She looks afraid.
:::

The other players introduce their characters. Then ask "What do you do?" Each player gets one action before he rises.

| Action | Check | What they get |
|---|---|---|
| Examine the man | Medicine DC 10 | No pulse. He is dead. |
| Talk to Signe | None | "Get away from him. Now." She knows something. |
| Search the car | Investigation DC 12 | A hatch at the front: *Manual operation*. |
| Look out of the window | Perception DC 12 | Light ahead. The platform. Figures standing very still. |
| Calm the passengers | Persuasion DC 12 | People pull back and make room. |

## He gets up

:::read-aloud
His fingers twitch. Then the whole arm. He lifts his head, and his eyes are red, completely red, with nothing human left in them. He turns towards the little girl.
:::

Roll initiative. The man is a [[walker]] with 13 hit points.

- **His first action** is a grab on Ella. If a character throws themselves in the way, that character takes the grab and the bite instead.
- **Ella is bitten** on his first turn unless someone saves her. She starts at infection 1.
- **The car is cramped.** Passengers scream and get in the way. Only two characters can stand side by side.
- **Signe shouts:** "The head! Aim for the head!" This is how the players learn headshots.

```quickstats
- Walker | key: The man in the suit. 13 HP. Grabs Ella first
```

```scale
3: As written.
4: As written.
5-6: A second passenger turns in round 2, at the far end of the car.
```

:::tip Ella's bite is the story
If the dice save Ella, the second passenger is already turning behind her. The bite can come late, but it should come: without it there is no reason to go to Panum.
:::
