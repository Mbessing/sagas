# Manual data model

A Sagas manual is written once and published many ways: the print PDF, a digital PDF, a Foundry VTT module, an Obsidian vault and a Notion import. Every format reads the same **model**, never the printed HTML. This page is the contract the exporters build on.

- Source: `content/manuals/<saga>/` (Markdown chapters + `manual.yml`). The text is the truth.
- Model: `buildModel()` in `src/lib/manual/model.ts`. Live JSON at `/manual/<saga>/model` (schema version `1`).
- Status: print PDF done. The digital PDF, Foundry, Obsidian and Notion exporters come later and only read the model.

## Rules every block follows

1. **Stable id.** Every entity has an `id`: lower-case letters, digits and dashes (`thryms-sister`). It is written in the block, so renaming "Thrym's sister" to "Gerd" keeps every link. The editor writes missing ids when you save. Never change an id after a manual has been exported.
2. **Structured fields, not prose.** Numbers and choices live in fields (`ac`, `hp`, `rarity`, `number`, `squares`), so Foundry can build actors, items and scenes from them.
3. **Links by id.** `[[thrym]]` or `[[thrym|the groom]]` anywhere in the text. Fields point at ids or names (`stats: frost-giant`, `map: Map 2 · B`). Broken links show as problems in the editor.
4. **Player text vs DM text.** Each entity splits its text into `player` (read-aloud, how someone looks, a handout) and `dm` (motives, secrets, tactics). Exports that reach players use `player` only.

## Entities

| Kind | Written as | Id from | Player text | DM text | Structured data | Links |
|---|---|---|---|---|---|---|
| scene | `# Scene N: Title` + ```` ```scene ```` | `id:` in the scene block | all `:::read-aloud` in the chapter | the chapter text | number, time, type, map, soundtrack, art | map |
| npc | ```` ```npc ```` | `id:` | `role`, `look` | `wants`, `voice`, `secret`, any other field | `stats`, `portrait` | creature (stats), scene |
| creature | ```` ```statblock ```` | `id:` | – | – | the full stat block (SRD 5.1 field names) | – |
| location | ```` ```location ```` | `id:` | `read` | `facts` | `map` | map, scene |
| item | ```` ```item ```` | `id:` | `look`, `text` | `secret` | `type`, `rarity`, `attunement`, `value` | scene |
| handout | `:::handout Title {#id}` | `{#id}` or the title | the body | – | – | scene |
| map | ```` ```map ```` | `id:` | – | – | `number`, `size`, `squares`, `file`, `areas`, `tokens` | npc/creature (tokens) |
| cue | `:::cue Pocket Bard scene {#id}` | `{#id}` or the title | – | the body | `pocketBardScene` | scene |

Field rules: `look`, `read`, `text` and `description` are always player text. `role` is player text on NPCs. Everything else that is text is DM text. Map tokens are `tokens: [{ ref: thryms-herald, x: 12, y: 4 }]` in grid squares from the top left.

Maps are referenced by their number: `map: Map 3 · B` resolves to the map with `number: 3`, area B.

SRD creatures that are not printed in the manual still exist in the model (`data.srdOnly: true`), so NPCs and quick stats can point at them.

## Mapping to each format

### Print PDF (done)
Chapters in order, each entity drawn as its box. `[[links]]` print as the name plus "p. N". Player and DM text are both printed; boxes show which is which (read-aloud, secrets).

### Digital PDF (next)
Same pages as print, plus: clickable contents and `[[links]]` (already real anchors), PDF bookmarks per chapter and scene (Playwright `page.pdf({ outline: true, tagged: true })`), no bleed, RGB.

### Foundry VTT module (target: Foundry v14, dnd5e system)
One module with one **Adventure** compendium, so a DM imports everything in one click.

| Model | Foundry document |
|---|---|
| chapter / scene | JournalEntry with text pages; read-aloud as styled blockquotes; DM text in `<section class="secret">` so the DM can reveal it block by block |
| npc | Actor (type `npc`) with portrait, biography from player + DM text, prototype token; stats copied from its creature |
| creature | Actor (type `npc`): `system.abilities.*.value`, `system.attributes.ac`, `hp` (value, max, formula), `movement`, `senses`, `details.cr`, `details.type`, `traits.size`; traits and actions as embedded feature/weapon items. Unchanged SRD creatures can point at the dnd5e SRD compendium instead |
| item | Item (`loot`, `consumable` or `equipment`), description = player text, DM text in a secret block |
| map | Scene: background = `file`, grid from `squares` and the image size, a note pin per area, tokens from `tokens` |
| handout | JournalEntry page with Observer permission for players, plus an image if it has one |
| location | Journal page linked from its map's area pin |
| cue | Journal page with the Pocket Bard scene name (Pocket Bard plays outside Foundry) |
| `[[id]]` | `@UUID[…]{label}` content links |

Foundry document `_id`s must be 16 letters and digits. The exporter derives them from our ids with a fixed hash, so a re-export updates the same documents instead of making copies.

### Obsidian vault
One folder per kind (`Scenes/`, `NPCs/`, `Creatures/`, `Locations/`, `Items/`, `Handouts/`, `Maps/`), one note per entity named after its name. Front matter holds `id`, `kind`, `aliases` and the structured fields as properties. `[[id|label]]` becomes `[[Note name|label]]`. Read-aloud and other player text become `> [!quote]` callouts, DM-only text `> [!warning] DM only`. Stat blocks keep their YAML in a ```` ```statblock ```` fence, which the Fantasy Statblocks plugin can draw. Chapters become notes too, in reading order.

### Notion
A zip Notion's importer reads: one Markdown page per chapter, and one CSV per kind that becomes a database (columns: id, name, scene, the structured fields, player text, DM text). Notion's CSV import does not create relation properties, so links arrive as ids in a text column. Real relations need the Notion API; that exporter can come later and reuse the same ids.

## Changing the model
- Add new fields to the table above and to `buildModel()` in the same change.
- Bump `schema` in `/manual/<saga>/model` when a field changes meaning, so older exports can be told apart.
