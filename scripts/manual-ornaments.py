# Generates the Sagas manual ornaments as small vector SVGs (print-safe: no filters, no raster).
# Draws the manual ornaments (braid bands, rules, rune divider, frames, ring knot) as plain vector SVG.
# Run: python3 scripts/manual-ornaments.py
import math, os
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "public", "manual-assets", "ornaments")
RED = "#c8102e"; INK = "#1a1714"

def save(name, svg):
    open(os.path.join(OUT, name), "w").write(svg.strip() + "\n")

def braid(width, height, period, color, halo, strands_w):
    """Two-strand interlace band: two sine strands that cross, alternating over/under, between two edge lines."""
    mid = height / 2; amp = height * 0.27
    n = int(width // period)
    width = n * period
    pts = lambda sign: " ".join(f"{x/4:.2f},{mid + sign*amp*math.sin(2*math.pi*(x/4)/period):.2f}" for x in range(0, int(width*4)+1))
    s = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} {height}" preserveAspectRatio="none">'
    s += f'<g fill="none" stroke-linecap="butt">'
    s += f'<polyline points="{pts(1)}" stroke="{color}" stroke-width="{strands_w}"/>'
    s += f'<polyline points="{pts(-1)}" stroke="{color}" stroke-width="{strands_w}"/>'
    # Over-crossings: redraw a short piece of the "over" strand with a halo so the other strand looks tucked under.
    for k in range(0, n * 2 + 1):
        x0 = k * period / 2
        sign = 1 if k % 2 == 0 else -1
        seg = " ".join(f"{x:.2f},{mid + sign*amp*math.sin(2*math.pi*x/period):.2f}" for x in [x0 + d/10 for d in range(-12, 13)] if 0 <= x <= width)
        if not seg: continue
        s += f'<polyline points="{seg}" stroke="{halo}" stroke-width="{strands_w*2.6}"/>'
        s += f'<polyline points="{seg}" stroke="{color}" stroke-width="{strands_w}"/>'
    s += f'<line x1="0" y1="{strands_w/2}" x2="{width}" y2="{strands_w/2}" stroke="{color}" stroke-width="{strands_w*0.7}"/>'
    s += f'<line x1="0" y1="{height-strands_w/2}" x2="{width}" y2="{height-strands_w/2}" stroke="{color}" stroke-width="{strands_w*0.7}"/>'
    s += '</g></svg>'
    return s

# Header band (sits on the paper colour) and a white-halo version for boxes.
save("braid-paper.svg", braid(400, 5, 14, INK, "#f6f1e7", 0.5))
save("braid-red.svg", braid(400, 5, 14, RED, "#000000", 0.55))
save("braid-box.svg", braid(400, 5, 14, INK, "#ebe4d6", 0.5))
save("braid-box-red.svg", braid(400, 5, 14, RED, "#ebe4d6", 0.55))
save("braid-dark.svg", braid(400, 5, 14, "#3a332c", "#1b1713", 0.5))
save("braid-head.svg", braid(400, 5, 14, "#9a9186", "#f6f1e7", 0.4))

# Tapered rule (classic stat-block rule): thick at the left, a point at the right.
save("taper.svg", f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 4" preserveAspectRatio="none"><polygon points="0,0 100,2 0,4" fill="{RED}"/></svg>')
# Chapter rule: tapered both ways with a knot diamond in the middle.
save("rule-diamond.svg", f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 700 12" preserveAspectRatio="xMinYMid meet">
<g fill="none" stroke="{RED}" stroke-width="1.3"><rect x="1.5" y="1" width="10" height="10" transform="rotate(45 6.5 6)"/></g>
<circle cx="6.5" cy="6" r="1.6" fill="{RED}"/><polygon points="17,4.3 700,6 17,7.7" fill="{RED}"/></svg>''')
save("rule-center.svg", f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 12">
<polygon points="0,6 186,4.4 186,7.6" fill="{RED}"/><polygon points="400,6 214,4.4 214,7.6" fill="{RED}"/>
<g fill="none" stroke="{RED}" stroke-width="1.3"><rect x="193" y="-1" width="14" height="14" transform="rotate(45 200 6)"/><rect x="196.5" y="2.5" width="7" height="7" transform="rotate(45 200 6)"/></g>
<circle cx="200" cy="6" r="1.3" fill="{RED}"/></svg>''')
# Rune divider: the first six runes of the Elder Futhark (f u th a r k), between two thin rules.
R = {  # strokes in a 2 x 6 box
 "f": [[(0,0),(0,6)],[(0,1.6),(2,0.2)],[(0,3.2),(2,1.8)]],
 "u": [[(0,6),(0,0),(2,1.6),(2,6)]],
 "th": [[(0,0),(0,6)],[(0,1.6),(1.7,3),(0,4.4)]],
 "a": [[(0,0),(0,6)],[(0,0),(2,1.4)],[(0,1.7),(2,3.1)]],
 "r": [[(0,0),(0,6)],[(0,0),(1.8,1.5),(0,3),(1.8,6)]],
 "k": [[(1.6,1.2),(0,2.8),(1.6,4.4)]],
}
def runes(seq, color, total=160, h=10):
    gw, gap = 2.0, 2.6
    word = len(seq)*gw + (len(seq)-1)*gap
    x0 = (total - word) / 2; y0 = (h - 6) / 2
    s = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {total} {h}"><g fill="none" stroke="{color}" stroke-width="0.55" stroke-linecap="square" stroke-linejoin="miter">'
    for i, r in enumerate(seq):
        ox = x0 + i*(gw+gap)
        for stroke in R[r]:
            s += '<polyline points="' + " ".join(f"{ox+x:.2f},{y0+y:.2f}" for x, y in stroke) + '"/>'
    s += f'<line x1="0" y1="{h/2}" x2="{x0-5}" y2="{h/2}" stroke-width="0.4"/><line x1="{x0+word+5}" y1="{h/2}" x2="{total}" y2="{h/2}" stroke-width="0.4"/>'
    s += f'<rect x="{x0-4.2}" y="{h/2-1}" width="2" height="2" transform="rotate(45 {x0-3.2} {h/2})" fill="{color}" stroke="none"/>'
    s += f'<rect x="{x0+word+2.2}" y="{h/2-1}" width="2" height="2" transform="rotate(45 {x0+word+3.2} {h/2})" fill="{color}" stroke="none"/>'
    return s + '</g></svg>'
save("runes.svg", runes(["f","u","th","a","r","k"], RED))
save("runes-ink.svg", runes(["f","u","th","a","r","k"], INK))

# Frame with knot corners, for border-image (9-slice: corners 12 units).
def frame(color, bg="none"):
    c = color
    corner = lambda: (f'<path d="M1 12 V4 Q1 1 4 1 H12" fill="none" stroke="{c}" stroke-width="0.8"/>'
                      f'<path d="M4 12 V6 Q4 4 6 4 H12" fill="none" stroke="{c}" stroke-width="0.4"/>'
                      f'<rect x="5.2" y="5.2" width="3.2" height="3.2" transform="rotate(45 6.8 6.8)" fill="{c}"/>')
    s = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">'
    for rot in (0, 90, 180, 270):
        s += f'<g transform="rotate({rot} 24 24)">{corner()}</g>'
    s += f'<g stroke="{c}" fill="none"><line x1="12" y1="1" x2="36" y2="1" stroke-width="0.8"/><line x1="12" y1="4" x2="36" y2="4" stroke-width="0.4"/>'
    s += f'<line x1="12" y1="47" x2="36" y2="47" stroke-width="0.8"/><line x1="12" y1="44" x2="36" y2="44" stroke-width="0.4"/>'
    s += f'<line x1="1" y1="12" x2="1" y2="36" stroke-width="0.8"/><line x1="4" y1="12" x2="4" y2="36" stroke-width="0.4"/>'
    s += f'<line x1="47" y1="12" x2="47" y2="36" stroke-width="0.8"/><line x1="44" y1="12" x2="44" y2="36" stroke-width="0.4"/></g></svg>'
    return s
save("frame-red.svg", frame(RED))
save("frame-ink.svg", frame(INK))

# Art placeholder: a dark field with a large interlaced ring knot (four overlapping rings), vector.
def ringknot(size=200, color="#2c2620", halo="#16120f"):
    cx = cy = size/2; r = size*0.2; off = size*0.13
    s = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {size} {size}"><g fill="none">'
    centers = [(cx-off, cy), (cx, cy-off), (cx+off, cy), (cx, cy+off)]
    for (x, y) in centers:
        s += f'<circle cx="{x}" cy="{y}" r="{r}" stroke="{color}" stroke-width="5"/>'
    # tuck: redraw arcs of each ring over the next one with a halo, so the rings weave.
    for i, (x, y) in enumerate(centers):
        a0 = i*90 - 20; a1 = a0 + 40
        p = lambda a: (x + r*math.cos(math.radians(a)), y + r*math.sin(math.radians(a)))
        (x1, y1), (x2, y2) = p(a0), p(a1)
        arc = f'M{x1:.1f} {y1:.1f} A{r} {r} 0 0 1 {x2:.1f} {y2:.1f}'
        s += f'<path d="{arc}" stroke="{halo}" stroke-width="11"/><path d="{arc}" stroke="{color}" stroke-width="5"/>'
    s += f'<circle cx="{cx}" cy="{cy}" r="{r+off+10}" stroke="{color}" stroke-width="2"/><circle cx="{cx}" cy="{cy}" r="{r+off+15}" stroke="{color}" stroke-width="0.8"/>'
    return s + '</g></svg>'
save("ringknot.svg", ringknot())
save("ringknot-cover.svg", ringknot(color="#1f1c19", halo="#000"))
print(sorted(os.listdir(OUT)))

# Accent colours (keep in step with ACCENTS in src/lib/manual/types.ts): the red ornaments again,
# recoloured, in ornaments/<accent>/. A manual with `accent:` set uses these instead.
ACCENTS = {"rust": "#a8401a", "gold": "#9a6f0e", "moss": "#4a6b23", "teal": "#0d6a6a", "blue": "#24508f", "violet": "#6a2f80"}
RED_FILES = ["braid-red.svg", "braid-box-red.svg", "taper.svg", "rule-diamond.svg", "rule-center.svg", "runes.svg", "frame-red.svg"]
for name, hex_ in ACCENTS.items():
    os.makedirs(os.path.join(OUT, name), exist_ok=True)
    for f in RED_FILES:
        svg = open(os.path.join(OUT, f)).read().replace(RED, hex_)
        open(os.path.join(OUT, name, f), "w").write(svg)

# The same red ornaments as text for themes with any other colour (src/lib/manual/ornament-svgs.ts).
import json
TS = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "src", "lib", "manual", "ornament-svgs.ts")
lines = [
    "/**",
    " * The red ornaments as text, so a theme whose colour has no ready-made set can recolour them",
    " * (render.ts swaps the red and inlines them). Made by scripts/manual-ornaments.py; don't edit by hand.",
    " */",
    "export const RED_ORNAMENTS: Record<string, string> = {",
]
for f in RED_FILES:
    lines.append(f"  {json.dumps(f[:-4])}: {json.dumps(open(os.path.join(OUT, f)).read().strip())},")
lines.append("};\n")
open(TS, "w").write("\n".join(lines))
