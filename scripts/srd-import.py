# Imports the 5E System Reference Document into the manual builder, one time, as plain JSON in the repo.
#
# Source: the 5e-bits/5e-database project (MIT licence for the compilation, see public/srd/LICENSE-5e-database.md),
# which carries the SRD 5.1 (2014 rules) and SRD 5.2 (2024 rules) text. The SRD itself is by Wizards of the Coast
# and licensed CC-BY 4.0; manuals that use it must carry the attribution (render.ts adds it to Credits).
#
# Changes made here: entries are converted to the builder's block fields (statblock, spell, item, rule), and
# "GM" is written "DM" to match the Sagas copy rules.
#
# Run: python3 scripts/srd-import.py   (needs network; writes public/srd/<2014|2024>/*.json)
import json, os, re, urllib.request

import srd_open5e as o5

BASE = "https://raw.githubusercontent.com/5e-bits/5e-database/main/src/{v}/en/5e-SRD-{f}.json"
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "public", "srd")
SOURCE = {"2014": "SRD 5.1", "2024": "SRD 5.2"}


def get(v, f):
    with urllib.request.urlopen(BASE.format(v=v, f=f)) as r:
        return json.load(r)


def join_paras(lines):
    """Paragraphs one per list item, but table rows ("| a | b |") stay together as one Markdown table."""
    out = []
    for x in lines:
        if out and x.lstrip().startswith("|") and out[-1].rstrip().endswith("|"):
            out[-1] += "\n" + x.strip()
        else:
            out.append(x)
    return "\n\n".join(out)


def fix(t):
    if isinstance(t, list) and all(isinstance(x, str) for x in t):
        t = join_paras(t)
    if isinstance(t, list):
        t = "\n\n".join(t)
    t = (t or "").replace("’", "'").replace("‘", "'")
    t = re.sub(r"\bGMs\b", "DMs", t)
    return re.sub(r"\bGM\b", "DM", t).strip()


def cr_text(cr, xp):
    frac = {0.125: "1/8", 0.25: "1/4", 0.5: "1/2"}.get(cr, str(int(cr)) if cr == int(cr) else str(cr))
    return f"{frac} ({xp:,} XP)" if xp is not None else frac


def attack_italics(t):
    # "Melee Weapon Attack: … Hit: …" / "Melee Attack Roll: … Hit: …" in italics, as printed in the books.
    t = re.sub(r"^((?:Melee|Ranged|Melee or Ranged) (?:Weapon |Spell )?Attack(?: Roll)?:)", r"*\1*", t)
    t = re.sub(r"\b(Hit:|Miss:|Failure:|Success:|Hit or Miss:|Failure or Success:)", r"*\1*", t)
    return re.sub(r"^([A-Z][a-z]+ Saving Throw:)", r"*\1*", t)


def named(items):
    out = []
    for a in items or []:
        name = a["name"]
        u = a.get("usage") or {}
        if u.get("type") == "per day":
            name += f" ({u.get('times')}/Day)"
        elif u.get("type") == "recharge on roll":
            name += f" (Recharge {u.get('min_value')}–6)" if u.get("min_value", 6) < 6 else " (Recharge 6)"
        elif u.get("type") == "recharge after rest":
            name += " (Recharges after a Short or Long Rest)"
        out.append({"name": name, "text": attack_italics(fix(a.get("desc", "")))})
    return out


def monster(m, v):
    ac = m["armor_class"][0] if m.get("armor_class") else {}
    ac_txt = str(ac.get("value", ""))
    kind = ac.get("type")
    if kind == "natural":
        ac_txt += " (natural armor)"
    elif kind == "armor" and ac.get("armor"):
        ac_txt += " (" + ", ".join(a["name"].lower() for a in ac["armor"]) + ")"
    roll = m.get("hit_points_roll") or m.get("hit_dice", "")
    roll = re.sub(r"\s*([+-])\s*", r" \1 ", roll)
    sp = m.get("speed", {})
    speed = ", ".join([sp["walk"]] if "walk" in sp else [] + [f"{k} {val}" for k, val in sp.items() if k not in ("walk", "hover")])
    if "walk" in sp:
        speed = ", ".join([sp["walk"]] + [f"{k} {val}" for k, val in sp.items() if k not in ("walk", "hover")])
    if sp.get("hover"):
        speed += " (hover)"
    saves, skills = [], []
    for p in m.get("proficiencies", []):
        n, val = p["proficiency"]["name"], p["value"]
        if n.startswith("Saving Throw: "):
            saves.append(f"{n[14:].title()} +{val}")
        elif n.startswith("Skill: "):
            skills.append(f"{n[7:]} +{val}")
    senses = ", ".join(f"{k.replace('_', ' ')} {val}" for k, val in m.get("senses", {}).items() if k != "passive_perception")
    senses = (senses + ", " if senses else "") + f"passive Perception {m.get('senses', {}).get('passive_perception', 10)}"
    typ = m["type"] + (f" ({m['subtype']})" if m.get("subtype") else "")
    d = {
        "name": m["name"], "size": m["size"], "type": typ, "alignment": m.get("alignment", ""),
        "ac": ac_txt, "hp": f"{m['hit_points']} ({roll})" if roll else m["hit_points"], "speed": speed,
        "str": m["strength"], "dex": m["dexterity"], "con": m["constitution"],
        "int": m["intelligence"], "wis": m["wisdom"], "cha": m["charisma"],
    }
    if saves: d["saves"] = ", ".join(saves)
    if skills: d["skills"] = ", ".join(skills)
    for key, src in (("vulnerabilities", "damage_vulnerabilities"), ("resistances", "damage_resistances"), ("immunities", "damage_immunities")):
        if m.get(src): d[key] = ", ".join(m[src])
    if m.get("condition_immunities"): d["conditions"] = ", ".join(c["name"].lower() for c in m["condition_immunities"])
    d["senses"] = senses
    langs = m.get("languages") or ""
    d["languages"] = "—" if langs in ("", "None", "none") else langs
    d["cr"] = cr_text(m["challenge_rating"], m.get("xp"))
    for key, src in (("traits", "special_abilities"), ("actions", "actions"), ("bonus", "bonus_actions"), ("reactions", "reactions"), ("legendary", "legendary_actions")):
        if m.get(src): d[key] = named(m[src])
    d["source"] = SOURCE[v]
    cr = d["cr"].split(" ")[0]
    return {"id": m["index"], "name": m["name"], "meta": f"CR {cr} {m['type']}", "kind": "statblock", "data": d}


def spell(s, v):
    lvl = s["level"]
    school = s["school"]["name"]
    level = f"{school} cantrip" if lvl == 0 else (f"Level {lvl} {school}" if v == "2024" else f"{['1st','2nd','3rd'][lvl-1] if lvl < 4 else f'{lvl}th'}-level {school.lower()}")
    if s.get("ritual"): level += " (ritual)"
    comp = ", ".join(s.get("components", []))
    if s.get("material"): comp += f" ({fix(s['material']).rstrip('.')})"
    dur = s.get("duration", "")
    if s.get("concentration") and not dur.lower().startswith("concentration"):
        dur = f"Concentration, {dur[0].lower() + dur[1:]}"
    text = o5.lookup(O5_SPELLS, s["name"]) if v == "2024" else None
    d = {"name": s["name"], "level": level, "casting": s.get("casting_time", ""), "range": s.get("range", ""), "components": comp, "duration": dur,
         "text": fix(o5.norm_md(text) if text else (s.get("description") or s.get("desc", "")))}
    hl = s.get("higher_level")
    if hl: d["higher"] = fix(hl)
    d["source"] = SOURCE[v]
    return {"id": s["index"], "name": s["name"], "meta": level, "kind": "spell", "data": d}


RARITY = re.compile(r"^(.*?),\s*((?:common|uncommon|rare|very rare|legendary|artifact|rarity varies|varies)\b.*?)(?:\s*\(requires attunement\s*(.*?)\))?$", re.I)


def split_rarity(d):
    # SRD 5.1 writes "Wondrous item, rare (requires attunement)" in one line: split it into the item block's fields.
    m = RARITY.match(d["type"])
    if not m:
        return
    d["type"], d["rarity"] = m.group(1).strip(), m.group(2).strip()
    if m.group(0).find("requires attunement") >= 0:
        d["attunement"] = m.group(3).strip() or True


def item(i, v):
    desc = i.get("desc", "")
    lines = desc if isinstance(desc, list) else [l.strip() for l in re.split(r"\s*\n\s*", desc) if l.strip()]
    head, body = (lines[0], lines[1:]) if lines else ("", [])
    rarity = i.get("rarity", {}).get("name", "")
    text = o5.lookup(O5_ITEMS, i["name"]) if v == "2024" else None
    d = {"name": i["name"], "type": fix(head), "text": fix(o5.norm_md(text) if text else body)}
    if v == "2024":
        d["rarity"] = rarity.lower()
        if i.get("attunement"): d["attunement"] = True
    else:
        split_rarity(d)
    d["source"] = SOURCE[v]
    meta = head if v == "2014" else f"{head}, {rarity.lower()}"
    return {"id": i["index"], "name": i["name"], "meta": re.sub(r"\s+", " ", meta)[:80], "kind": "item", "data": d}


def condition(c, v):
    text = fix(c.get("description") or c.get("desc", ""))
    return {"id": c["index"], "name": c["name"], "meta": "Condition", "kind": "rule", "data": {"name": c["name"], "text": text, "source": SOURCE[v]}}


O5_ITEMS = o5.load("MagicItem", "Item")
O5_SPELLS = o5.load("Spell")

for v in ("2014", "2024"):
    os.makedirs(os.path.join(OUT, v), exist_ok=True)
    sets = {
        "monsters": [monster(m, v) for m in get(v, "Monsters")],
        "spells": [spell(s, v) for s in get(v, "Spells")],
        "items": [item(i, v) for i in get(v, "Magic-Items") if not i.get("variant")],
        "conditions": [condition(c, v) for c in get(v, "Conditions")],
    }
    for name, rows in sets.items():
        rows.sort(key=lambda r: r["name"])
        with open(os.path.join(OUT, v, f"{name}.json"), "w") as f:
            json.dump(rows, f, ensure_ascii=False, separators=(",", ":"))
        print(v, name, len(rows))
