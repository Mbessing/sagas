# Imports the rest of the 5E System Reference Document into the Library: classes and subclasses, species,
# backgrounds, feats, equipment and the rules glossary, for SRD 5.1 (2014 rules) and SRD 5.2 (2024 rules).
#
# Source and licence as in scripts/srd-import.py: 5e-bits/5e-database (MIT compilation), SRD text by Wizards of
# the Coast under CC-BY 4.0 (render.ts adds the attribution to a manual that uses it).
#
# Entries are written as the builder's blocks: equipment as `item`, everything else as a `rule` box (name + text).
# "GM" is written "DM" to match the Sagas copy rules.
#
# Run: python3 scripts/srd-import-more.py   (needs network; writes public/srd/<2014|2024>/*.json)
import json, os, re, urllib.request

BASE = "https://raw.githubusercontent.com/5e-bits/5e-database/main/src/{v}/en/5e-SRD-{f}.json"
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "public", "srd")
SOURCE = {"2014": "SRD 5.1", "2024": "SRD 5.2"}
_cache = {}


def get(v, f):
    if (v, f) not in _cache:
        try:
            with urllib.request.urlopen(BASE.format(v=v, f=f)) as r:
                _cache[(v, f)] = json.load(r)
        except Exception:
            _cache[(v, f)] = []
    return _cache[(v, f)]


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
        t = "\n\n".join(x for x in t if isinstance(x, str))
    t = (t or "").replace("’", "'").replace("‘", "'").replace("\r", "")
    # Words split by a line-end hyphen in the source PDF ("ex- pended").
    t = re.sub(r"([a-z])- ([a-z])", r"\1\2", t)
    # 2024 text indents new paragraphs with spaces after a single newline.
    t = re.sub(r"\n[ \t]+", "\n\n", t)
    t = re.sub(r"\n{3,}", "\n\n", t)
    t = re.sub(r"\bGMs\b", "DMs", t)
    return re.sub(r"\bGM\b", "DM", t).strip()


def slash_tables(t):
    """2024 features write tables as "Druid Level / Circle Spells" lines: make them Markdown tables, title in bold."""
    out, i, L = [], 0, t.split("\n")
    while i < len(L):
        j = i
        while j < len(L) and " / " in L[j]:
            j += 1
        if j - i >= 2:
            if out and out[-1].strip() and len(out[-1]) < 40 and not out[-1].rstrip().endswith("."):
                out[-1:] = ["", f"**{out[-1].strip()}**"]
            rows = [[c.strip() for c in l.split(" / ")] for l in L[i:j]]
            n = len(rows[0])
            tbl = ["| " + " | ".join(rows[0]) + " |", "|" + "---|" * n] + ["| " + " | ".join((r + [""] * n)[:n]) + " |" for r in rows[1:]]
            out += ["", *tbl, ""]
            i = j
        else:
            out.append(L[i])
            i += 1
    return re.sub(r"\n{3,}", "\n\n", "\n".join(out)).strip()


def desc(o):
    raw = (o.get("description") or o.get("desc") or "")
    if isinstance(raw, str) and " / " in raw:
        raw = slash_tables(raw.replace("\r", ""))
    return fix(raw)


def names(lst, strip=""):
    # "Skill: Insight" → "Insight": the label in front says what kind it is.
    return ", ".join(re.sub(r"^(Skill|Tool|Saving Throw): ", "", (x.get("name") or "").replace(strip, "")) for x in lst or [] if x.get("name"))


def ordinal(n):
    return f"{n}{'th' if 10 <= n % 100 <= 20 else {1: 'st', 2: 'nd', 3: 'rd'}.get(n % 10, 'th')}"


def rule(id, name, meta, text, v, **extra):
    d = {"name": name, "text": text.strip(), "source": SOURCE[v], **extra}
    return {"id": id, "name": name, "meta": meta, "kind": "rule", "data": d}


def demote(t):
    # Markdown headings inside a rule box would join the manual's contents: make them bold lead-ins.
    t = re.sub(r"^#{1,2} .*\n+", "", t, count=1) if t.startswith("#") else t
    return re.sub(r"^#{1,6}\s+(.+)$", r"**\1**", t, flags=re.M)


# ---------- classes and subclasses ----------

COLS = {
    "rage_count": "Rages", "rage_damage_bonus": "Rage Damage", "weapon_mastery": "Weapon Mastery", "brutal_critical_dice": "Brutal Critical",
    "bardic_inspiration_die": "Bardic Die", "cantrips_known": "Cantrips", "spells_known": "Spells Known", "prepared_spells": "Prepared Spells",
    "channel_divinity_charges": "Channel Divinity", "wild_shape_max_cr": "Wild Shape CR", "action_surges": "Action Surges", "indomitable_uses": "Indomitable",
    "extra_attacks": "Extra Attacks", "martial_arts": "Martial Arts", "ki_points": "Ki", "focus_points": "Focus", "unarmored_movement": "Unarmored Movement",
    "aura_range": "Aura Range", "favored_enemies": "Favored Enemies", "favored_terrain": "Favored Terrain", "sneak_attack": "Sneak Attack",
    "sorcery_points": "Sorcery Points", "invocations_known": "Invocations", "invocations": "Invocations", "mystic_arcanum_level_6": "Arcanum 6",
    "arcane_recovery_levels": "Arcane Recovery", "spell_slots_level_1": None,
}


def cs_value(v):
    if isinstance(v, dict):
        if "dice_count" in v:
            return f"{v['dice_count']}d{v['dice_value']}"
        return ""
    if isinstance(v, bool):
        return "Yes" if v else "—"
    if v == 9999:
        return "Unlimited"
    return str(v)


def level_table(levels, feats_by_level):
    rows = sorted((l for l in levels if not l.get("subclass")), key=lambda l: l["level"])
    if not rows:
        return ""
    keys = []
    for l in rows:
        for k, val in (l.get("class_specific") or {}).items():
            if k in COLS and COLS[k] and k not in keys and not isinstance(val, (list,)):
                keys.append(k)
    slots = any(l.get("spellcasting") for l in rows)
    slot_n = 0
    if slots:
        for l in rows:
            for k in (l.get("spellcasting") or {}):
                m = re.match(r"spell_slots_level_(\d)", k)
                if m and (l["spellcasting"][k] or 0) > 0:
                    slot_n = max(slot_n, int(m.group(1)))
    head = ["Level", "PB", "Features"] + [COLS[k] for k in keys]
    if slots:
        cantrips = any((l.get("spellcasting") or {}).get("cantrips_known") for l in rows)
        if cantrips and "cantrips_known" not in keys:
            head.append("Cantrips")
        head += [ordinal(i) for i in range(1, slot_n + 1)]
    out = ["| " + " | ".join(head) + " |", "|" + "---|" * len(head)]
    for l in rows:
        n = l["level"]
        feats = feats_by_level.get(n) or names(l.get("features"))
        cells = [str(n), f"+{l.get('prof_bonus', '')}", feats or "—"]
        cells += [cs_value((l.get("class_specific") or {}).get(k, "—")) for k in keys]
        if slots:
            sc = l.get("spellcasting") or {}
            if "Cantrips" in head and "cantrips_known" not in keys:
                cells.append(str(sc.get("cantrips_known", "—")))
            cells += [str(sc.get(f"spell_slots_level_{i}", 0) or "—") for i in range(1, slot_n + 1)]
        out.append("| " + " | ".join(cells) + " |")
    return "\n".join(out)


def classes(v):
    feats = get(v, "Features")
    levels = get(v, "Levels")
    subs = get(v, "Subclasses")
    out = []
    for c in get(v, "Classes"):
        ci = c["index"]
        mine = [f for f in feats if (f.get("class") or {}).get("index") == ci and not f.get("subclass") and not f.get("parent")]
        mine.sort(key=lambda f: (f.get("level") if isinstance(f.get("level"), int) else (f.get("level") or {}).get("index", "")))

        def lvl(f):
            l = f.get("level")
            if isinstance(l, int):
                return l
            m = re.search(r"(\d+)$", (l or {}).get("index", ""))
            return int(m.group(1)) if m else 0

        mine.sort(key=lambda f: (lvl(f), f["name"]))
        by_level = {}
        for f in mine:
            by_level.setdefault(lvl(f), []).append(f["name"])
        clv = [l for l in levels if (l.get("class") or {}).get("index") == ci]
        lines = []
        prim = (c.get("primary_ability") or {}).get("desc")
        if prim:
            lines.append(f"**Primary ability.** {prim}")
        lines.append(f"**Hit Point Die.** d{c['hit_die']} per {c['name']} level")
        if c.get("saving_throws"):
            lines.append(f"**Saving throws.** {names(c['saving_throws'])}")
        for pc in c.get("proficiency_choices") or []:
            if pc.get("desc"):
                lines.append(f"**Skills.** {fix(pc['desc'])}")
                break
        profs = [p["name"] for p in c.get("proficiencies") or [] if not p["name"].startswith("Saving Throw")]
        if profs:
            lines.append(f"**Proficiencies.** {', '.join(profs)}")
        eq = [o.get("desc") for o in c.get("starting_equipment_options") or [] if o.get("desc")]
        if eq:
            lines.append(f"**Starting equipment.** {'; '.join(fix(e) for e in eq)}")
        text = "\n\n".join(lines)
        table = level_table(clv, {k: ", ".join(vv) for k, vv in by_level.items()})
        if table:
            text += "\n\n" + table
        for f in mine:
            text += f"\n\n**{f['name']} (level {lvl(f)}).** {desc(f)}"
        sub_names = names(c.get("subclasses"))
        if sub_names:
            text += f"\n\n**Subclasses in the SRD.** {sub_names}"
        out.append(rule(f"class-{ci}", c["name"], f"Class, d{c['hit_die']}" + (f", {prim}" if prim else ""), text, v, group="Class", class_name=c["name"]))
    for s in subs:
        cls = (s.get("class") or {}).get("name", "")
        text = desc(s)
        if s.get("summary"):
            text = f"*{fix(s['summary'])}*\n\n" + text
        fl = s.get("features")
        own = [f for f in feats if (f.get("subclass") or {}).get("index") == s["index"]]
        if fl and not own:
            for f in sorted(fl, key=lambda f: f.get("level", 0)):
                text += f"\n\n**{f['name']} (level {f.get('level')}).** {desc(f)}"
        else:
            def flv(f):
                l = f.get("level")
                if isinstance(l, int):
                    return l
                m = re.search(r"(\d+)$", (l or {}).get("index", ""))
                return int(m.group(1)) if m else 0
            own.sort(key=lambda f: (flv(f), f["name"]))
            for f in own:
                text += f"\n\n**{f['name']} (level {flv(f)}).** {desc(f)}"
        flavor = s.get("subclass_flavor")
        out.append(rule(f"subclass-{s['index']}", s["name"], f"{cls} subclass" + (f" ({flavor})" if flavor else ""), text, v, group="Subclass", class_name=cls))
    return out


# ---------- species ----------

def species(v):
    out = []
    traits = get(v, "Traits")
    tmap = {t["index"]: t for t in traits}
    if v == "2014":
        for r in get(v, "Races"):
            lines = []
            ab = ", ".join(f"{a['ability_score']['name']} +{a['bonus']}" for a in r.get("ability_bonuses") or [])
            if ab:
                lines.append(f"**Ability score increase.** {ab}")
            for k, label in (("age", "Age"), ("alignment", "Alignment"), ("size_description", "Size")):
                if r.get(k):
                    lines.append(f"**{label}.** {fix(r[k])}")
            lines.append(f"**Speed.** {r.get('speed')} feet")
            if r.get("language_desc"):
                lines.append(f"**Languages.** {fix(r['language_desc'])}")
            for t in r.get("traits") or []:
                full = tmap.get(t["index"], {})
                lines.append(f"**{t['name']}.** {desc(full)}")
            for sr in get(v, "Subraces"):
                if (sr.get("race") or {}).get("index") != r["index"]:
                    continue
                sub = [f"**{sr['name']}.** {desc(sr)}"]
                ab = ", ".join(f"{a['ability_score']['name']} +{a['bonus']}" for a in sr.get("ability_bonuses") or [])
                if ab:
                    sub.append(f"*Ability score increase.* {ab}")
                for t in sr.get("racial_traits") or []:
                    sub.append(f"*{t['name']}.* {desc(tmap.get(t['index'], {}))}")
                lines.append(" ".join(sub))
            out.append(rule(f"species-{r['index']}", r["name"], f"{r.get('size', '')} species, speed {r.get('speed')} ft.", "\n\n".join(lines), v, group="Species"))
    else:
        subs = get(v, "Subspecies")
        for s in get(v, "Species"):
            lines = [f"**Creature type.** {s.get('type', 'Humanoid')}", f"**Size.** {s.get('size', '')}", f"**Speed.** {s.get('speed')} feet"]
            lineage = {t["index"] for x in subs for t in x.get("traits") or []}
            own = [t for t in traits if t["index"] not in lineage and any(x.get("index") == s["index"] for x in t.get("species") or [])]
            for t in own:
                lines.append(f"**{t['name']}.** {desc(t)}")
            mine = [x for x in subs if (x.get("species") or {}).get("index") == s["index"]]
            if mine:
                rows = []
                for x in mine:
                    tn = names(x.get("traits"))
                    extra = (x.get("damage_type") or {}).get("name", "")
                    rows.append(f"- **{x['name']}**" + (f" ({extra})" if extra else "") + (f": {tn}" if tn else ""))
                lines.append("**Lineages.**\n\n" + "\n".join(rows))
            out.append(rule(f"species-{s['index']}", s["name"], f"{s.get('size', '')} {s.get('type', 'Humanoid').lower()}, speed {s.get('speed')} ft.", "\n\n".join(lines), v, group="Species"))
    return out


# ---------- backgrounds and feats ----------

def backgrounds(v):
    out = []
    for b in get(v, "Backgrounds"):
        lines = []
        if b.get("ability_scores"):
            lines.append(f"**Ability scores.** {names(b['ability_scores'])}")
        if b.get("feat"):
            f = b["feat"]
            lines.append(f"**Feat.** {f['name']}" + (f" ({f['note']})" if f.get("note") else ""))
        profs = b.get("proficiencies") or b.get("starting_proficiencies")
        if profs:
            lines.append(f"**Proficiencies.** {names(profs)}")
        eq = [o.get("desc") for o in b.get("equipment_options") or [] if o.get("desc")]
        if eq:
            lines.append(f"**Equipment.** {'; '.join(fix(e) for e in eq)}")
        elif b.get("starting_equipment"):
            lines.append("**Equipment.** " + ", ".join(f"{e['equipment']['name']}" + (f" ×{e['quantity']}" if e.get("quantity", 1) > 1 else "") for e in b["starting_equipment"]))
        feat = b.get("feature")
        if feat:
            lines.append(f"**{feat['name']}.** {desc(feat)}")
        if desc(b):
            lines.insert(0, desc(b))
        out.append(rule(f"background-{b['index']}", b["name"], "Background", "\n\n".join(lines), v, group="Background"))
    return out


FEAT_TYPES = {"origin": "Origin feat", "general": "General feat", "fighting-style": "Fighting style feat", "epic-boon": "Epic boon"}


def feats(v):
    out = []
    for f in get(v, "Feats"):
        pre = []
        prq = f.get("prerequisites") or []
        if isinstance(prq, dict):
            prq = [prq]
        for p in prq:
            if isinstance(p, str):
                pre.append(fix(p))
                continue
            if p.get("minimum_level"):
                pre.append(f"Level {p['minimum_level']}+")
            if p.get("feature_named") or p.get("type") == "feature":
                pre.append(str(p.get("feature_named") or p.get("feature", {}).get("name", "")))
            a = (p.get("ability_score") or {}).get("name")
            if a:
                pre.append(f"{a} {p.get('minimum_score')}+")
        if f.get("prerequisite"):
            pre.append(fix(f["prerequisite"]))
        kind = FEAT_TYPES.get(f.get("type"), "Feat")
        text = (f"*Prerequisite: {', '.join(pre)}*\n\n" if pre else "") + desc(f)
        out.append(rule(f"feat-{f['index']}", f["name"], kind, text, v, group=kind))
    return out


# ---------- equipment ----------

def equipment(v):
    out = []
    for e in get(v, "Equipment"):
        cats = [c["name"] for c in e.get("equipment_categories") or []] or [(e.get("equipment_category") or {}).get("name", "Gear")]
        cat = cats[0]
        if e.get("category_range"):
            kind = f"{e['category_range']} weapon"
        elif e.get("armor_category"):
            kind = f"{e['armor_category']} armor" if e["armor_category"] != "Shield" else "Shield"
        else:
            kind = (e.get("gear_category") or {}).get("name") or (e.get("tool_category") or "") or (e.get("vehicle_category") or "") or cat
        facts = []
        cost = e.get("cost")
        if cost:
            facts.append(f"**Cost:** {cost['quantity']} {cost['unit'].upper() if v == '2024' else cost['unit']}")
        if e.get("weight"):
            facts.append(f"**Weight:** {e['weight']} lb.")
        dmg = e.get("damage")
        if dmg:
            facts.append(f"**Damage:** {dmg.get('damage_dice', '')} {(dmg.get('damage_type') or {}).get('name', '').lower()}")
        if e.get("two_handed_damage"):
            facts.append(f"**Two-handed:** {e['two_handed_damage'].get('damage_dice')}")
        rng = e.get("range") or {}
        if e.get("weapon_range") == "Ranged" and rng.get("normal"):
            facts.append(f"**Range:** {rng['normal']}/{rng.get('long', '')} ft.")
        if e.get("throw_range"):
            facts.append(f"**Thrown:** {e['throw_range']['normal']}/{e['throw_range'].get('long', '')} ft.")
        if e.get("properties"):
            facts.append(f"**Properties:** {names(e['properties'])}")
        if e.get("mastery"):
            facts.append(f"**Mastery:** {e['mastery'].get('name')}")
        ac = e.get("armor_class")
        if ac:
            a = f"{ac.get('base')}"
            if ac.get("dex_bonus"):
                a += " + Dex modifier" + (f" (max {ac['max_bonus']})" if ac.get("max_bonus") else "")
            facts.append(f"**Armor Class:** {a}")
        if e.get("str_minimum"):
            facts.append(f"**Strength:** {e['str_minimum']}")
        if e.get("stealth_disadvantage"):
            facts.append("**Stealth:** Disadvantage")
        if e.get("speed"):
            sp = e["speed"]
            facts.append(f"**Speed:** {sp.get('quantity')} {sp.get('unit')}")
        if e.get("capacity"):
            facts.append(f"**Carrying capacity:** {e['capacity']}")
        if e.get("contents"):
            facts.append("**Contains:** " + ", ".join(f"{x['item']['name']}" + (f" ×{x['quantity']}" if x.get("quantity", 1) > 1 else "") for x in e["contents"] if x.get("item")))
        body = desc(e)
        text = "  \n".join(facts) + (("\n\n" + body) if body else "")
        meta = kind + (f", {cost['quantity']} {cost['unit']}" if cost else "")
        d = {"name": e["name"], "type": kind, "text": text, "source": SOURCE[v], "category": cat}
        out.append({"id": f"eq-{e['index']}", "name": e["name"], "meta": meta, "kind": "item", "data": d})
    return out


# ---------- rules glossary ----------

def rules(v):
    out = []
    parents = {}
    for r in get(v, "Rules"):
        for s in r.get("subsections") or []:
            parents[s["index"]] = r["name"]
    for s in get(v, "Rule-Sections"):
        group = parents.get(s["index"], "Rules")
        out.append(rule(f"rule-{s['index']}", s["name"], group, demote(desc(s)), v, group=group))
    simple = [
        ("Ability-Scores", "Ability score", lambda x: x.get("full_name") or x["name"]),
        ("Skills", "Skill", None),
        ("Languages", "Language", None),
        ("Damage-Types", "Damage type", None),
        ("Weapon-Properties", "Weapon property", None),
        ("Weapon-Mastery-Properties", "Weapon mastery", None),
        ("Magic-Schools", "Magic school", None),
        ("Alignments", "Alignment", None),
        ("Conditions", None, None),
    ]
    for f, group, title in simple:
        if not group:
            continue
        for x in get(v, f):
            name = title(x) if title else x["name"]
            text = desc(x)
            extra = []
            if (x.get("ability_score") or {}).get("name"):
                extra.append(f"**Ability:** {x['ability_score']['name']}")
            if x.get("typical_speakers"):
                extra.append(f"**Typical speakers:** {', '.join(x['typical_speakers'])}")
            if x.get("script"):
                extra.append(f"**Script:** {x['script']}")
            if x.get("skills"):
                extra.append(f"**Skills:** {names(x['skills'])}")
            if extra:
                text = "  \n".join(extra) + ("\n\n" + text if text else "")
            if not text:
                continue
            out.append(rule(f"{group.lower().replace(' ', '-')}-{x['index']}", name, group, text, v, group=group))
    out += senses(v)
    return out


def senses(v):
    """Blindsight, darkvision, tremorsense and truesight, for the rules glossary and term links. The SRD 5.1 text
    has them under "The Environment"; the SRD 5.2 data we have doesn't carry its glossary entries, so 5.2 uses
    the 5.1 text, credited as SRD 5.1."""
    env = next((s for s in get("2014", "Rule-Sections") if s["index"] == "the-environment"), None)
    if not env:
        return []
    out = []
    for name in ("Blindsight", "Darkvision", "Tremorsense", "Truesight"):
        m = re.search(r"#### " + name + r"\n\n(.*?)(?=\n#{2,4} |\Z)", env["desc"], re.S)
        if m:
            d = {"name": name, "text": fix(m.group(1)), "source": "SRD 5.1", "group": "Sense"}
            out.append({"id": f"sense-{name.lower()}", "name": name, "meta": "Sense", "kind": "rule", "data": d})
    return out


for v in ("2014", "2024"):
    os.makedirs(os.path.join(OUT, v), exist_ok=True)
    sets = {
        "classes": classes(v),
        "species": species(v),
        "backgrounds": backgrounds(v),
        "feats": feats(v),
        "equipment": equipment(v),
        "rules": rules(v),
    }
    for name, rows in sets.items():
        rows.sort(key=lambda r: r["name"])
        with open(os.path.join(OUT, v, f"{name}.json"), "w") as f:
            json.dump(rows, f, ensure_ascii=False, separators=(",", ":"))
        print(v, name, len(rows))
