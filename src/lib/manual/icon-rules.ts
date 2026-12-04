/**
 * Which game-icons.net icon a creature, item, spell or condition gets. Rules are tried in order on the name,
 * then on the type (creature type, item type, spell school); the first match wins. Works for homebrew too:
 * a "Frost Wolf" matches the wolf rule, an unknown fiend falls back to the fiend icon.
 * The icon paths come from src/lib/manual/srd-icons.ts (made by scripts/srd-icons.mjs from @iconify-json/game-icons).
 */
export type IconKind = "creature" | "item" | "spell" | "condition";
type Rule = [RegExp, string];

const CREATURE: Rule[] = [
  [/werewolf/i, "werewolf"], [/wolf|worg/i, "wolf-head"], [/dragon|wyrmling|drake|dracolich/i, "dragon-head"], [/wyvern/i, "wyvern"],
  [/werebear|bear/i, "bear-head"], [/spider|ettercap|drider|phase spider/i, "spider-alt"], [/snake|serpent|viper|python|constrictor|cobra|naga|yuan-ti/i, "snake"],
  [/wererat|\brat/i, "rat"], [/bat\b/i, "bat"], [/troll/i, "troll"], [/ogre|oni/i, "ogre"], [/goblin|hobgoblin|bugbear/i, "goblin-head"], [/\borc\b/i, "orc-head"],
  [/kobold|lizardfolk|lizard/i, "lizardman"], [/zombie|ghoul|ghast/i, "shambling-zombie"], [/ghost|specter|wraith|banshee|poltergeist|will-o/i, "floating-ghost"],
  [/vampire/i, "vampire-dracula"], [/lich|demilich/i, "crowned-skull"], [/skeleton|minotaur skeleton/i, "skeleton"], [/mummy/i, "mummy-head"],
  [/imp\b|quasit/i, "imp"], [/deva|planetar|solar|couatl/i, "angel-wings"], [/golem|animated armor/i, "golem-head"], [/pudding|jelly|ooze|cube|slime/i, "slime"],
  [/kraken/i, "kraken-tentacle"], [/octopus/i, "octopus"], [/pegasus/i, "pegasus"], [/unicorn/i, "unicorn"], [/centaur/i, "centaur"], [/horse|pony|mule|nightmare/i, "horse-head"],
  [/eagle|roc\b/i, "eagle-head"], [/hawk|falcon/i, "hawk-emblem"], [/owlbear/i, "bear-head"], [/owl\b/i, "barn-owl"], [/raven|crow/i, "raven"], [/boar/i, "boar"],
  [/saber-toothed/i, "saber-toothed-cat-head"], [/lion|sphinx/i, "lion"], [/tiger|panther|leopard|jaguar/i, "tiger-head"], [/\bcat\b|displacer/i, "cat"],
  [/shark/i, "shark-jaws"], [/quipper|fish|eel/i, "fish-monster"], [/crab/i, "crab"], [/scorpion/i, "scorpion"], [/bee\b|wasp/i, "wasp-sting"], [/centipede/i, "centipede"],
  [/worm|remorhaz/i, "worm-mouth"], [/treant|tree|blight|shrub/i, "evil-tree"], [/shrieker|fung|myconid|mushroom/i, "mushrooms"], [/sprite|pixie|dryad|nymph|satyr/i, "fairy"],
  [/archmage|mage|wizard|apprentice/i, "wizard-face"], [/knight|paladin/i, "black-knight-helm"], [/bandit|thug|thief|spy|assassin/i, "bandit"],
  [/guard|veteran|soldier|gladiator|berserker|warrior|scout/i, "guards"], [/priest|acolyte/i, "sun-priest"], [/cult/i, "cultist"], [/hydra/i, "hydra"],
  [/griffon|griffin|hippogriff/i, "griffin-symbol"], [/minotaur/i, "minotaur"], [/harpy/i, "harpy"], [/medusa|gorgon/i, "medusa-head"], [/gargoyle/i, "gargoyle"],
  [/mimic/i, "mimic-chest"], [/ape|gorilla/i, "gorilla"], [/elephant/i, "elephant"], [/mammoth|mastodon/i, "mammoth"], [/crocodile|alligator/i, "croc-jaws"],
  [/frog|toad/i, "frog"], [/deer|elk|stag/i, "deer"], [/goat/i, "goat"], [/\box\b|bull|cattle|aurochs|cow/i, "bull"], [/hyena|jackal/i, "hyena-head"], [/mastiff|dog|hound/i, "sniffing-dog"],
  [/badger/i, "badger"], [/camel/i, "camel"], [/whale/i, "sperm-whale"], [/salamander/i, "salamander"], [/triceratops/i, "triceratops-head"], [/tyrannosaurus|dinosaur|allosaurus/i, "dinosaur-rex"],
  [/giant/i, "giant"], [/swarm/i, "bee"], [/beholder|spectator|eye/i, "beast-eye"],
];
/** Only for elementals, so a Frost Giant or an Ice Devil keeps its own icon. */
const ELEMENTAL: Rule[] = [[/fire|magma|flame/i, "flame"], [/water|ice|frost|steam/i, "water-drop"], [/air|wind|djinni|smoke|dust/i, "whirlwind"], [/earth|xorn|galeb|mud/i, "rock-golem"]];
const CREATURE_TYPE: Record<string, string> = {
  aberration: "brain-tentacle", beast: "paw", celestial: "angel-wings", construct: "golem-head", dragon: "dragon-head", elemental: "whirlwind",
  fey: "fairy", fiend: "devil-mask", giant: "giant", humanoid: "cowled", monstrosity: "fangs", ooze: "slime", plant: "carnivorous-plant", undead: "death-skull",
};

const ITEM: Rule[] = [
  [/mead|\bale\b|wine|cask|drink|tankard/i, "beer-horn"],
  [/potion|philter|oil of|elixir/i, "standing-potion"], [/scroll/i, "scroll-unfurled"], [/ring\b|ring of/i, "diamond-ring"], [/wand/i, "crystal-wand"],
  [/staff/i, "wizard-staff"], [/\brod\b|rod of/i, "orb-wand"], [/cloak|cape|mantle|robe/i, "cloak"], [/boots|slippers/i, "boots"], [/gloves|gauntlets|bracers/i, "gloves"],
  [/belt|girdle/i, "belt"], [/bag|sack|pouch|haversack|portable hole/i, "knapsack"], [/amulet|periapt|medallion|scarab|brooch|talisman/i, "gem-pendant"], [/necklace/i, "necklace"],
  [/horn|pipes|instrument|lyre|lute|drum/i, "hunting-horn"], [/lantern|candle|lamp/i, "lantern"], [/rope/i, "rope-coil"], [/carpet|broom/i, "magic-broom"],
  [/crystal ball|orb|sphere|stone|ioun|gem|jewel/i, "crystal-ball"], [/book|manual|tome|libram/i, "spell-book"], [/helm|circlet|crown|headband|hat/i, "crested-helmet"],
  [/shield/i, "crossed-swords"], [/armor|mail|plate|breastplate/i, "chest-armor"], [/arrow|bow\b|longbow|crossbow/i, "bow-arrow"], [/axe/i, "battle-axe"],
  [/hammer|maul/i, "warhammer"], [/dagger/i, "plain-dagger"], [/mace|flail|morningstar/i, "spiked-mace"], [/spear|trident|javelin|lance/i, "barbed-spear"],
  [/sword|blade|scimitar|rapier|vorpal|brand/i, "broadsword"], [/mirror/i, "mirror-mirror"], [/key/i, "key"], [/cube|box|chest|deck|figurine/i, "open-treasure-chest"],
];
const ITEM_TYPE: Rule[] = [
  [/potion/i, "standing-potion"], [/scroll/i, "scroll-unfurled"], [/ring/i, "diamond-ring"], [/wand/i, "crystal-wand"], [/staff/i, "wizard-staff"], [/rod/i, "orb-wand"],
  [/armor|shield/i, "chest-armor"], [/weapon/i, "broadsword"],
];

const SPELL: Rule[] = [
  [/cure|heal|revivify|resurrection|raise dead|regenerate|aid|lesser restoration|greater restoration|spare the dying/i, "healing"],
  [/fire|flame|burning|scorching|meteor|incendiary|delayed blast|sunburst|sunbeam/i, "fire-spell-cast"], [/lightning|thunder|shocking|call lightning|storm/i, "lightning-branches"],
  [/cold|ice|frost|freezing|sleet|cone of cold/i, "ice-spell-cast"], [/acid/i, "acid-blob"], [/poison|cloudkill|stinking/i, "poison-cloud"],
  [/light|daylight|dancing lights|faerie fire|guiding bolt|sacred flame/i, "sun"], [/darkness|shadow/i, "moon"], [/invisib|blur|mirror image|disguise|illusion/i, "invisible-face"],
  [/teleport|dimension door|misty step|gate|plane shift|blink|word of recall/i, "teleport"], [/shield|sanctuary|armor|protection|ward|globe/i, "magic-shield"],
  [/charm|suggestion|command|dominate|geas|hold person|hold monster|sleep|hypnotic/i, "charm"], [/fear|cause fear|phantasmal/i, "terror"],
  [/web/i, "spider-web"], [/fog|cloud|mist/i, "fog"], [/wall of/i, "stone-wall"], [/animate dead|create undead|finger of death|vampiric|inflict|blight|harm|chill touch/i, "death-skull"],
  [/summon|conjure|find familiar|find steed|planar ally/i, "magic-portal"], [/detect|identify|scrying|clairvoyance|true seeing|commune|divination|augury|locate|legend lore/i, "crystal-ball"],
  [/speak with|tongues|comprehend|message|sending/i, "talk"], [/magic missile|eldritch|force|bolt/i, "bolt-spell-cast"], [/plant|entangle|thorn|grow|druid/i, "vine-whip"],
];
const SCHOOL: Rule[] = [
  [/abjuration/i, "magic-shield"], [/conjuration/i, "magic-portal"], [/divination/i, "crystal-ball"], [/enchantment/i, "charm"], [/evocation/i, "bolt-spell-cast"],
  [/illusion/i, "invisible-face"], [/necromancy/i, "death-skull"], [/transmutation/i, "magic-swirl"],
];

const CONDITION: Record<string, string> = {
  blinded: "blindfold", charmed: "charm", deafened: "silenced", exhaustion: "tired-eye", frightened: "terror", grappled: "grapple", incapacitated: "knockout",
  invisible: "invisible", paralyzed: "frozen-body", petrified: "stone-bust", poisoned: "poison-bottle", prone: "falling", restrained: "crossed-chains",
  stunned: "stars-stack", unconscious: "night-sleep",
};

const FALLBACK: Record<IconKind, string> = { creature: "fangs", item: "open-treasure-chest", spell: "spell-book", condition: "knockout" };

/** The icon for an element: its name first, then its type (creature type, item type, or spell level/school line). */
export function pickIcon(kind: IconKind, name: string, type = ""): string {
  const first = (rules: Rule[], s: string) => rules.find(([re]) => re.test(s))?.[1];
  if (kind === "creature") return first(CREATURE, name) ?? (/elemental/i.test(type) ? first(ELEMENTAL, name) : undefined) ?? CREATURE_TYPE[(type.match(/aberration|beast|celestial|construct|dragon|elemental|fey|fiend|giant|humanoid|monstrosity|ooze|plant|undead/i)?.[0] ?? "").toLowerCase()] ?? FALLBACK.creature;
  if (kind === "item") return first(ITEM, name) ?? first(ITEM_TYPE, type) ?? FALLBACK.item;
  if (kind === "spell") return first(SPELL, name) ?? first(SCHOOL, type) ?? FALLBACK.spell;
  return CONDITION[name.toLowerCase()] ?? FALLBACK.condition;
}

/** Every icon a rule can give, so the icon file holds exactly these. */
export const RULE_ICONS = [
  ...new Set([...CREATURE, ...ELEMENTAL, ...ITEM, ...ITEM_TYPE, ...SPELL, ...SCHOOL].map((r) => r[1]).concat(Object.values(CREATURE_TYPE), Object.values(CONDITION), Object.values(FALLBACK))),
];
