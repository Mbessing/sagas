# SRD 5.2 text with its tables, from the Open5e project (github.com/open5e/open5e-api, data/v2/wizards-of-the-coast/srd-2024).
#
# The 5e-database 2024 files carry the SRD 5.2 text as extracted from the PDF: tables are flattened into the
# paragraph ("...Levers table.Apparatus of the Crab LeversLever Up  Down2 ...") and rows go missing. Open5e has the
# same SRD 5.2 text as Markdown with real tables, so the importer takes item and spell text from there.
# The SRD text is by Wizards of the Coast, CC-BY 4.0 (the attribution is added to every manual that uses it).
import json, re, urllib.request

O5 = "https://raw.githubusercontent.com/open5e/open5e-api/staging/data/v2/wizards-of-the-coast/srd-2024/{f}.json"


def load(*files):
    """Name (lower case) -> Markdown text, for the given Open5e files."""
    out = {}
    for f in files:
        with urllib.request.urlopen(O5.format(f=f)) as r:
            for x in json.load(r):
                out.setdefault(x["fields"]["name"].lower(), x["fields"].get("desc", ""))
    return out


def lookup(table, name):
    """The entry for a name, or for its first variant ("Armor of Resistance" -> "Armor of Resistance (Breastplate)")."""
    key = name.lower()
    if key in table:
        return table[key]
    for k, v in table.items():
        if k.startswith(key + " (") or k.startswith(key + " "):
            return v
    return None

def norm_md(t):
    """Open5e SRD 5.2 Markdown: put inline tables on their own lines, 'Table: X' -> bold title."""
    t = (t or "").replace("\r", "")
    out = []
    for para in re.split(r"\n{2,}", t):
        if "|---" in para.replace(" ", "") and "\n|" not in para and not para.lstrip().startswith("|"):
            para = fix_inline(para)
        elif "|-" in para.replace(" ", "") and para.count("\n") == 0:
            para = fix_inline(para)
        out.append(para)
    t = "\n\n".join(out)
    t = re.sub(r"(?m)^Table:\s*(.+?)\s*$", r"**\1**", t)
    # a title line glued right on top of a table needs a blank line
    t = re.sub(r"(\*\*[^\n]+\*\*)\n(\|)", r"\1\n\n\2", t)
    # bullet lists glued to the paragraph before them
    t = re.sub(r"([^\n])\n(- )", r"\1\n\n\2", t)
    return t.strip()

def fix_inline(p):
    m = re.search(r"\|\s*:?-{2,}", p)
    if not m: return p
    head_end = p.rfind("|", 0, m.start())  # pipe closing... the header row ends right before " |---"
    # header row starts at the first '|' before the separator that begins the row
    seg = p[:m.start()]
    # header = last run of "| a | b |" before separator
    hs = seg.rfind("| |") if False else None
    # find header start: first pipe of the header cells; the separator count tells the columns
    sep = re.match(r"(\|\s*:?-+:?\s*)+\|", p[m.start():])
    ncol = sep.group(0).count("|") - 1 if sep else 0
    if ncol < 1: return p
    pipes = [i for i, c in enumerate(seg) if c == "|"]
    if len(pipes) < ncol + 1: return p
    hstart = pipes[-(ncol + 1)]
    pre = seg[:hstart].rstrip()
    title = None
    tm = re.search(r"Table:\s*(.+)$", pre)
    if tm:
        title = tm.group(1).strip(); pre = pre[:tm.start()].rstrip()
    header = seg[hstart:].strip()
    rest = p[m.start() + len(sep.group(0)):]
    rows = []
    rest = rest.strip()
    while rest.startswith("|"):
        idx = [i for i, c in enumerate(rest) if c == "|"]
        if len(idx) < ncol + 1: break
        rows.append(rest[: idx[ncol] + 1].strip())
        rest = rest[idx[ncol] + 1:].strip()
    table = "\n".join([header, "|" + "|".join(["---"] * ncol) + "|"] + rows)
    if re.search(r"\|\s*:?-{2,}", rest): rest = fix_inline(rest)
    parts = [x for x in [pre, f"**{title}**" if title else None, table, rest] if x]
    return "\n\n".join(parts)
