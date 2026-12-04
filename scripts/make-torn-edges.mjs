// Edge masks for scene art, in a few kinds, several shapes each, so the pages don't all end in the same shape.
// node scripts/make-torn-edges.mjs  →  public/manual-assets/edges/<kind>-1..8.svg and <kind>-top-1..8.svg
// The theme picks the kind (page.artEdge); each scene gets its own shape by its number.
import { writeFileSync } from "node:fs";

const COUNT = 8;
const rng = (seed) => () => {
  seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const f = (n) => n.toFixed(1);

/** One edge from right to left. step: [min, extra]; jag: step noise; amp: size of the slow wave. */
function edge(r, { step, jag, amp, waves, base, min, max, follow }) {
  const phase = r() * Math.PI * 2, w = waves[0] + r() * waves[1], a = amp[0] + r() * amp[1], b = base[0] + r() * base[1];
  const pts = [];
  let x = 1000, y = b;
  while (x > 0) {
    const target = b + Math.sin((x / 1000) * w * Math.PI * 2 + phase) * a;
    y += (target - y) * follow + (r() - 0.5) * jag;
    y = Math.max(min, Math.min(max, y));
    pts.push(`L${f(x)},${f(y)}`);
    x -= step[0] + r() * step[1];
  }
  pts.push(`L0,${f(y)}`);
  return pts.join(" ");
}

const specks = (r, n, y0, dy, r0, dr) =>
  Array.from({ length: n }, () => `<circle cx="${f(r() * 1000)}" cy="${f(y0 + r() * dy)}" r="${f(r0 + r() * dr)}"/>`).join("");

const KINDS = {
  // Ripped paper: big jagged tear with flecks under it (the original look).
  torn: (r) => `<path d="M0,0 L1000,0 ${edge(r, { step: [3, 6], jag: 12, amp: [5, 6], waves: [1, 1.6], base: [62, 6], min: 48, max: 82, follow: 0.35 })} Z"/>${specks(r, 40, 70, 27, 0.7, 1.5)}`,
  // Handmade deckle: a fine, fibrous edge that hardly wanders.
  deckle: (r) => `<path d="M0,0 L1000,0 ${edge(r, { step: [1.2, 2.2], jag: 7, amp: [1.5, 2.5], waves: [2, 3], base: [72, 4], min: 62, max: 86, follow: 0.5 })} Z"/>${specks(r, 14, 80, 10, 0.4, 0.6)}`,
  // Brush: a dry-brush stroke, slow wave with streaks breaking off.
  brush: (r) => {
    const line = edge(r, { step: [6, 10], jag: 3, amp: [6, 6], waves: [0.6, 0.9], base: [62, 6], min: 46, max: 80, follow: 0.25 });
    // Dry-brush tails: thin tapering wisps hanging off the stroke, each slightly curved.
    const ys = [...line.matchAll(/L([\d.]+),([\d.]+)/g)].map((m) => [+m[1], +m[2]]);
    const at = (x) => (ys.find((p) => p[0] <= x) ?? ys[ys.length - 1])[1];
    const wisps = Array.from({ length: 26 }, () => {
      const x = r() * 960, len = 25 + r() * 110, y = at(x) - 1 + r() * 6, h = 1 + r() * 2.4, d = (r() - 0.3) * 6;
      return `<path d="M${f(x)},${f(y)} Q${f(x + len / 2)},${f(y + d - h / 2)} ${f(x + len)},${f(y + d)} Q${f(x + len / 2)},${f(y + d + h / 2)} ${f(x)},${f(y + h)} Z"/>`;
    }).join("");
    return `<path d="M0,0 L1000,0 ${line} Z"/>${wisps}`;
  },
};

const svg = (inner, flip) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 100" preserveAspectRatio="none"><g fill="#000"${flip ? ' transform="translate(0,100) scale(1,-1)"' : ""}>${inner}</g></svg>\n`;

for (const [kind, make] of Object.entries(KINDS)) {
  for (let i = 1; i <= COUNT; i++) {
    const inner = make(rng(i * 7919 + kind.length * 104729 + kind.charCodeAt(0)));
    writeFileSync(`public/manual-assets/edges/${kind}-${i}.svg`, svg(inner, false));
    writeFileSync(`public/manual-assets/edges/${kind}-top-${i}.svg`, svg(inner, true));
  }
}
console.log(`wrote ${Object.keys(KINDS).length} kinds × ${COUNT}`);
