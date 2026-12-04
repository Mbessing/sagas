"""Paper texture styles for the manual, near-white RGB to multiply over the theme's paper colour.
Usage: python3 paper2.py <outdir> <style> <seed>   (styles: light, aged, tea, vellum)"""
import sys
import numpy as np
from PIL import Image, ImageFilter

W, H = 2480, 1754  # a spread: two A4 pages side by side at 150 dpi, cut in half at the end
out, style, seed = sys.argv[1], sys.argv[2], int(sys.argv[3])
rng = np.random.default_rng(seed)
y, x = np.mgrid[0:H, 0:W].astype(np.float32)


def noise(scale, octaves=1):
    acc, amp, tot = np.zeros((H, W), np.float32), 1.0, 0.0
    for o in range(octaves):
        s = max(2, int(scale / (2 ** o)))
        g = Image.fromarray((rng.random((H // s + 2, W // s + 2)) * 255).astype(np.uint8))
        g = g.resize(((W // s + 2) * s, (H // s + 2) * s), Image.BICUBIC).crop((0, 0, W, H))
        g = g.filter(ImageFilter.GaussianBlur(s / 3))
        acc += amp * (np.asarray(g, np.float32) / 255 - .5)
        tot += amp; amp *= .5
    return acc / tot


def fibres(n, length, strength):
    """Thin pale and dark hair-like fibres, as in rag paper."""
    img = Image.new("L", (W, H), 128)
    from PIL import ImageDraw
    d = ImageDraw.Draw(img)
    for _ in range(n):
        x0, y0 = rng.uniform(0, W), rng.uniform(0, H)
        a = rng.uniform(0, np.pi)
        L = rng.uniform(length * .4, length)
        pts = [(x0, y0)]
        for k in range(6):
            a += rng.normal(0, .35)
            pts.append((pts[-1][0] + np.cos(a) * L / 6, pts[-1][1] + np.sin(a) * L / 6))
        d.line(pts, fill=int(128 + rng.choice([-1, 1]) * rng.uniform(30, 70)), width=1)
    a = np.asarray(img.filter(ImageFilter.GaussianBlur(.6)), np.float32) / 255 - .5
    return a * strength


def blob(cx, cy, r, soft=.35):
    d = np.sqrt((x - cx) ** 2 + (y - cy) ** 2) / r
    edge = noise(60) * .6
    return np.clip((1 + edge - d) / soft, 0, 1)


def ring(cx, cy, r, w):
    """Cup/tea ring: a darker tide line with a faint fill, broken in places."""
    d = np.sqrt((x - cx) ** 2 + (y - cy) ** 2)
    wob = noise(40) * r * .06
    line = np.exp(-((d + wob - r) ** 2) / (2 * w * w))
    gap = np.clip(noise(90) * 3 + .6, 0, 1)
    fill = np.clip((r - d - wob) / (r * .15), 0, 1) * .25
    return line * gap + fill


def tide(cx, cy, r):
    """Dried water stain: faint inside, darker irregular rim."""
    d = np.sqrt((x - cx) ** 2 + (y - cy) ** 2) / r + noise(110, 3) * .5
    rim = np.exp(-((d - 1) ** 2) / (2 * .025 ** 2))
    return rim * .9 + np.clip(1 - d, 0, 1) * .25


def foxing(n, rmax):
    m = np.zeros((H, W), np.float32)
    for _ in range(n):
        cx, cy, r = rng.uniform(0, W), rng.uniform(0, H), rng.uniform(1.5, rmax)
        x0, x1, y0, y1 = int(max(0, cx - r * 3)), int(min(W, cx + r * 3)), int(max(0, cy - r * 3)), int(min(H, cy + r * 3))
        d = np.sqrt((x[y0:y1, x0:x1] - cx) ** 2 + (y[y0:y1, x0:x1] - cy) ** 2) / r
        m[y0:y1, x0:x1] += np.exp(-d * d * 1.5) * rng.uniform(.3, 1)
    return m


edgeD = np.minimum.reduce([x / W * 2, (W - x) / W * 2, y / W * 2, (H - y) / W * 2, np.abs(x - W / 2) / W * 2.2 + .02])
P = dict(
    light=dict(mottle=.02, edge=.06, fib=(5000, 40, .05), fox=(0, 0), rings=0, tides=0, blobs=2, tint=(.55, .75, 1), grain=.025),
    aged=dict(mottle=.04, edge=.18, fib=(7000, 50, .08), fox=(260, 6), rings=0, tides=2, blobs=5, tint=(.42, .7, 1), grain=.035),
    tea=dict(mottle=.035, edge=.12, fib=(6000, 45, .07), fox=(80, 5), rings=2, tides=1, blobs=3, tint=(.38, .68, 1), grain=.03),
    vellum=dict(mottle=.06, edge=.10, fib=(2500, 140, .09), fox=(20, 3), rings=0, tides=0, blobs=2, tint=(.5, .72, .95), grain=.045),
)[style]

dark = P["mottle"] * noise(160, 4) / .25
dark += P["edge"] * np.clip(1 - (edgeD + noise(140) * .06) / .1, 0, 1) ** 1.8
dark += fibres(*P["fib"])
dark += P["grain"] * (rng.random((H, W)).astype(np.float32) - .5)
if P["fox"][0]:
    dark += .09 * foxing(*P["fox"])
for _ in range(P["blobs"]):
    side = rng.integers(4)
    cx = rng.uniform(0, W) if side < 2 else (rng.uniform(-.05, .1) if side == 2 else rng.uniform(.9, 1.05)) * W
    cy = (rng.uniform(-.05, .1) if side == 0 else rng.uniform(.9, 1.05)) * H if side < 2 else rng.uniform(0, H)
    dark += .05 * blob(cx, cy, rng.uniform(90, 260))
for _ in range(P["rings"]):
    # Rings sit near the outer margins so they rarely sit under text.
    cx = rng.choice([rng.uniform(.0, .1), rng.uniform(.9, 1.0), rng.uniform(.45, .55)]) * W
    dark += .12 * ring(cx, rng.uniform(.1, .9) * H, rng.uniform(85, 120), 2.2)
for _ in range(P["tides"]):
    cx = rng.choice([rng.uniform(-.05, .08), rng.uniform(.92, 1.05), rng.uniform(.47, .53)]) * W
    dark += .07 * tide(cx, rng.uniform(0, 1) * H, rng.uniform(180, 380))
dark = np.clip(dark + .01, 0, .5)
t = np.array(P["tint"], np.float32)
rgb = 1 - dark[..., None] * t
img = Image.fromarray((np.clip(rgb, 0, 1) * 255).astype(np.uint8))
img.save(f"{out}/spread-{style}-{seed}.jpg", quality=86)
for side, box in (("l", (0, 0, W // 2, H)), ("r", (W // 2, 0, W, H))):
    img.crop(box).save(f"{out}/paper-{style}-{seed}{side}.jpg", quality=86, optimize=True, progressive=True)
