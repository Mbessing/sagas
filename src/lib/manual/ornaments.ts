/**
 * The manual's drawn ornaments, made as small vector SVGs in any colour (print-safe: no filters, no raster).
 * A theme picks an ornament set; each set fills some of the slots below, and an empty slot falls back to a
 * plain rule. A theme can also turn single slots off or swap them for another set's drawing.
 */

export type OrnamentSlot =
  | "pageHead" // band under the running heads
  | "coverArt" // big drawing on the cover
  | "coverSeries" // band after the series line on the cover
  | "coverRule" // divider above the cover facts
  | "chapterRule" // under chapter titles and Contents
  | "readAloud" // frame around read-aloud text
  | "boxBand" // band on top of sidebars
  | "tipDivider" // divider on top of DM tips
  | "statRule" // dividers inside stat blocks
  | "colophon"; // mark above the brand at the end of the book

export const SLOTS: { id: OrnamentSlot; label: string }[] = [
  { id: "pageHead", label: "Page head band" },
  { id: "chapterRule", label: "Chapter rule" },
  { id: "readAloud", label: "Read-aloud frame" },
  { id: "boxBand", label: "Sidebar band" },
  { id: "tipDivider", label: "Tip divider" },
  { id: "statRule", label: "Stat block rule" },
  { id: "coverArt", label: "Cover drawing" },
  { id: "coverSeries", label: "Cover series band" },
  { id: "coverRule", label: "Cover divider" },
  { id: "colophon", label: "Colophon mark" },
];

/** The drawings a set makes. Every one is a small SVG in the colours it is given. */
export type Drawings = {
  /** Repeating band, 400 × 5 (stretched): page heads, the cover series line, sidebar tops. */
  band: (color: string, halo: string, weight: number) => string;
  /** Chapter rule, 700 × 12: a mark at the left and a long line. */
  rule: (color: string) => string;
  /** Centred divider, 400 × 12: above the cover facts. */
  divider: (color: string) => string;
  /** Small divider, 160 × 10: tops of DM tips, above the brand on the last page. */
  tip: (color: string) => string;
  /** Read-aloud frame for border-image, 48 × 48 with 12-unit corners. */
  frame: (color: string) => string;
  /** Big drawing on the cover, 200 × 200, in a colour close to the cover's. */
  cover: (color: string, halo: string) => string;
};

export type OrnamentSet = {
  id: string;
  name: string;
  /** What it suits, in a few words. */
  hint: string;
  slots: Partial<Record<OrnamentSlot, true>>;
  draw?: Drawings;
};

const ALL: Partial<Record<OrnamentSlot, true>> = {
  pageHead: true, coverArt: true, coverSeries: true, coverRule: true, chapterRule: true, readAloud: true, boxBand: true, tipDivider: true, statRule: true, colophon: true,
};

const f = (n: number) => +n.toFixed(2);

/** Two-strand interlace band: two sine strands that cross, alternating over/under, between two edge lines. */
export function braid(color: string, halo: string, strand: number, width = 400, height = 5, period = 14) {
  const mid = height / 2;
  const amp = height * 0.27;
  const n = Math.floor(width / period);
  width = n * period;
  const y = (x: number, sign: number) => f(mid + sign * amp * Math.sin((2 * Math.PI * x) / period));
  // Each half period as one cubic curve (close to a sine at this size), so the file stays small.
  const strandPath = (sign: number) => {
    let d = `M0 ${y(0, sign)}`;
    const h = period / 2;
    for (let x = 0; x < width; x += h) {
      const k = (h / Math.PI) * 0.95; // control arm so the curve follows the sine
      const s0 = (sign * amp * 2 * Math.PI) / period * Math.cos((2 * Math.PI * x) / period);
      const s1 = (sign * amp * 2 * Math.PI) / period * Math.cos((2 * Math.PI * (x + h)) / period);
      d += ` C${f(x + k)} ${f(y(x, sign) + s0 * k)} ${f(x + h - k)} ${f(y(x + h, sign) - s1 * k)} ${f(x + h)} ${y(x + h, sign)}`;
    }
    return d;
  };
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" preserveAspectRatio="none"><g fill="none" stroke-linecap="butt">`;
  s += `<path d="${strandPath(1)}" stroke="${color}" stroke-width="${strand}"/><path d="${strandPath(-1)}" stroke="${color}" stroke-width="${strand}"/>`;
  // Over-crossings: redraw a short piece of the "over" strand with a halo so the other one looks tucked under.
  for (let k = 0; k <= n * 2; k++) {
    const x0 = (k * period) / 2;
    const sign = k % 2 === 0 ? 1 : -1;
    const pts: string[] = [];
    for (let d = -12; d <= 12; d += 3) {
      const x = x0 + d / 10;
      if (x >= 0 && x <= width) pts.push(`${f(x)},${y(x, sign)}`);
    }
    if (pts.length < 2) continue;
    const seg = pts.join(" ");
    s += `<polyline points="${seg}" stroke="${halo}" stroke-width="${f(strand * 2.6)}"/><polyline points="${seg}" stroke="${color}" stroke-width="${strand}"/>`;
  }
  s += `<line x1="0" y1="${strand / 2}" x2="${width}" y2="${strand / 2}" stroke="${color}" stroke-width="${f(strand * 0.7)}"/>`;
  s += `<line x1="0" y1="${height - strand / 2}" x2="${width}" y2="${height - strand / 2}" stroke="${color}" stroke-width="${f(strand * 0.7)}"/>`;
  return s + "</g></svg>";
}

/** Tapered rule (the classic stat-block rule): thick at the left, a point at the right. */
export const taper = (c: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 4" preserveAspectRatio="none"><polygon points="0,0 100,2 0,4" fill="${c}"/></svg>`;

/** Chapter rule: a knot diamond at the left, then a long taper. */
export const ruleDiamond = (c: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 700 12" preserveAspectRatio="xMinYMid meet"><g fill="none" stroke="${c}" stroke-width="1.3"><rect x="1.5" y="1" width="10" height="10" transform="rotate(45 6.5 6)"/></g><circle cx="6.5" cy="6" r="1.6" fill="${c}"/><polygon points="17,4.3 700,6 17,7.7" fill="${c}"/></svg>`;

/** Centred divider: tapered both ways with a double diamond in the middle. */
export const ruleCenter = (c: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 12"><polygon points="0,6 186,4.4 186,7.6" fill="${c}"/><polygon points="400,6 214,4.4 214,7.6" fill="${c}"/><g fill="none" stroke="${c}" stroke-width="1.3"><rect x="193" y="-1" width="14" height="14" transform="rotate(45 200 6)"/><rect x="196.5" y="2.5" width="7" height="7" transform="rotate(45 200 6)"/></g><circle cx="200" cy="6" r="1.3" fill="${c}"/></svg>`;

/** Rune divider: the first six runes of the Elder Futhark between two thin rules. */
const RUNES: [number, number][][][] = [
  [[[0, 0], [0, 6]], [[0, 1.6], [2, 0.2]], [[0, 3.2], [2, 1.8]]],
  [[[0, 6], [0, 0], [2, 1.6], [2, 6]]],
  [[[0, 0], [0, 6]], [[0, 1.6], [1.7, 3], [0, 4.4]]],
  [[[0, 0], [0, 6]], [[0, 0], [2, 1.4]], [[0, 1.7], [2, 3.1]]],
  [[[0, 0], [0, 6]], [[0, 0], [1.8, 1.5], [0, 3], [1.8, 6]]],
  [[[1.6, 1.2], [0, 2.8], [1.6, 4.4]]],
];
export function runes(c: string, total = 160, h = 10) {
  const gw = 2;
  const gap = 2.6;
  const word = RUNES.length * gw + (RUNES.length - 1) * gap;
  const x0 = (total - word) / 2;
  const y0 = (h - 6) / 2;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${h}"><g fill="none" stroke="${c}" stroke-width="0.55" stroke-linecap="square" stroke-linejoin="miter">`;
  RUNES.forEach((r, i) => {
    const ox = x0 + i * (gw + gap);
    for (const stroke of r) s += `<polyline points="${stroke.map(([x, y]) => `${f(ox + x)},${f(y0 + y)}`).join(" ")}"/>`;
  });
  s += `<line x1="0" y1="${h / 2}" x2="${f(x0 - 5)}" y2="${h / 2}" stroke-width="0.4"/><line x1="${f(x0 + word + 5)}" y1="${h / 2}" x2="${total}" y2="${h / 2}" stroke-width="0.4"/>`;
  s += `<rect x="${f(x0 - 4.2)}" y="${h / 2 - 1}" width="2" height="2" transform="rotate(45 ${f(x0 - 3.2)} ${h / 2})" fill="${c}" stroke="none"/>`;
  s += `<rect x="${f(x0 + word + 2.2)}" y="${h / 2 - 1}" width="2" height="2" transform="rotate(45 ${f(x0 + word + 3.2)} ${h / 2})" fill="${c}" stroke="none"/>`;
  return s + "</g></svg>";
}

/** Frame with knot corners, for border-image (9-slice, corners 12 units). */
export function frame(c: string) {
  const corner = `<path d="M1 12 V4 Q1 1 4 1 H12" fill="none" stroke="${c}" stroke-width="0.8"/><path d="M4 12 V6 Q4 4 6 4 H12" fill="none" stroke="${c}" stroke-width="0.4"/><rect x="5.2" y="5.2" width="3.2" height="3.2" transform="rotate(45 6.8 6.8)" fill="${c}"/>`;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">`;
  for (const rot of [0, 90, 180, 270]) s += `<g transform="rotate(${rot} 24 24)">${corner}</g>`;
  s += `<g stroke="${c}" fill="none"><line x1="12" y1="1" x2="36" y2="1" stroke-width="0.8"/><line x1="12" y1="4" x2="36" y2="4" stroke-width="0.4"/><line x1="12" y1="47" x2="36" y2="47" stroke-width="0.8"/><line x1="12" y1="44" x2="36" y2="44" stroke-width="0.4"/><line x1="1" y1="12" x2="1" y2="36" stroke-width="0.8"/><line x1="4" y1="12" x2="4" y2="36" stroke-width="0.4"/><line x1="47" y1="12" x2="47" y2="36" stroke-width="0.8"/><line x1="44" y1="12" x2="44" y2="36" stroke-width="0.4"/></g></svg>`;
  return s;
}

/** Four interlaced rings in a double circle: the cover drawing. */
export function ringknot(color: string, halo: string, size = 200) {
  const cx = size / 2;
  const cy = size / 2;
  const r = size * 0.2;
  const off = size * 0.13;
  const centers: [number, number][] = [[cx - off, cy], [cx, cy - off], [cx + off, cy], [cx, cy + off]];
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}"><g fill="none">`;
  for (const [x, y] of centers) s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" stroke="${color}" stroke-width="5"/>`;
  centers.forEach(([x, y], i) => {
    const a0 = i * 90 - 20;
    const p = (a: number) => [x + r * Math.cos((a * Math.PI) / 180), y + r * Math.sin((a * Math.PI) / 180)];
    const [x1, y1] = p(a0);
    const [x2, y2] = p(a0 + 40);
    const arc = `M${x1.toFixed(1)} ${y1.toFixed(1)} A${f(r)} ${f(r)} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)}`;
    s += `<path d="${arc}" stroke="${halo}" stroke-width="11"/><path d="${arc}" stroke="${color}" stroke-width="5"/>`;
  });
  s += `<circle cx="${cx}" cy="${cy}" r="${f(r + off + 10)}" stroke="${color}" stroke-width="2"/><circle cx="${cx}" cy="${cy}" r="${f(r + off + 15)}" stroke="${color}" stroke-width="0.8"/>`;
  return s + "</g></svg>";
}

/** An SVG as a CSS url(), percent-encoded only where needed so it stays short. */
export const svgUrl = (svg: string) =>
  `url("data:image/svg+xml,${svg.replace(/"/g, "'").replace(/%/g, "%25").replace(/#/g, "%23").replace(/</g, "%3C").replace(/>/g, "%3E").replace(/\s+/g, " ")}")`;

/* ---------- the sets ---------- */

const svg = (vb: string, inner: string, par = "") =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}"${par ? ` preserveAspectRatio="${par}"` : ""}>${inner}</svg>`;
const range = (from: number, to: number, step: number) => {
  const out: number[] = [];
  for (let x = from; x < to; x += step) out.push(+x.toFixed(2));
  return out;
};
const polar = (cx: number, cy: number, r: number, deg: number) => [f(cx + r * Math.cos((deg * Math.PI) / 180)), f(cy + r * Math.sin((deg * Math.PI) / 180))];
/** A line from the left that thins to a point: the long part of most chapter rules. */
const tail = (c: string, x0: number) => `<polygon points="${x0},4.6 700,6 ${x0},7.4" fill="${c}"/>`;
/** Two tapering lines either side of a centre motif, on a 400 × 12 box. */
const sides = (c: string, gap = 16) => `<polygon points="0,6 ${200 - gap},4.8 ${200 - gap},7.2" fill="${c}"/><polygon points="400,6 ${200 + gap},4.8 ${200 + gap},7.2" fill="${c}"/>`;
/** Thin lines either side of a centre motif, on a 160 × 10 box. */
const tipLines = (c: string, gap: number) => `<g stroke="${c}" stroke-width="0.4"><line x1="0" y1="5" x2="${80 - gap}" y2="5"/><line x1="${80 + gap}" y1="5" x2="160" y2="5"/></g>`;
/** A frame from one corner drawing, turned four ways, with straight edges between. */
const frameOf = (c: string, corner: string, edge: string) => {
  let s = "";
  for (const rot of [0, 90, 180, 270]) s += `<g transform="rotate(${rot} 24 24)">${corner}${edge}</g>`;
  return svg("0 0 48 48", s.replace(/CLR/g, c));
};
const star4 = (cx: number, cy: number, r: number, c: string) =>
  `<polygon points="${cx},${f(cy - r)} ${f(cx + r * 0.28)},${f(cy - r * 0.28)} ${f(cx + r)},${cy} ${f(cx + r * 0.28)},${f(cy + r * 0.28)} ${cx},${f(cy + r)} ${f(cx - r * 0.28)},${f(cy + r * 0.28)} ${f(cx - r)},${cy} ${f(cx - r * 0.28)},${f(cy - r * 0.28)}" fill="${c}"/>`;
const quatrefoil = (cx: number, cy: number, r: number, c: string, w: number) =>
  [[0, -1], [1, 0], [0, 1], [-1, 0]].map(([dx, dy]) => `<circle cx="${f(cx + dx * r * 0.9)}" cy="${f(cy + dy * r * 0.9)}" r="${f(r)}" fill="none" stroke="${c}" stroke-width="${w}"/>`).join("");

const norse: Drawings = { band: braid, rule: ruleDiamond, divider: ruleCenter, tip: runes, frame, cover: ringknot };

/** Field notes: hazard stripes, stencil blocks, tape and a radar sweep. For modern and survival one-shots. */
const fieldNotes: Drawings = {
  band: (c, _h, w) =>
    svg("0 0 400 5", `<g stroke="${c}" stroke-width="${f(w * 0.8)}"><line x1="0" y1="0.4" x2="400" y2="0.4"/><line x1="0" y1="4.6" x2="400" y2="4.6"/></g>` + range(0, 404, 7).map((x) => `<polygon points="${x},1.2 ${x + 3},1.2 ${x + 1},3.8 ${x - 2},3.8" fill="${c}"/>`).join(""), "none"),
  rule: (c) => svg("0 0 700 12", `<rect x="0" y="3" width="10" height="6" fill="${c}"/><rect x="13" y="3" width="3" height="6" fill="${c}"/><rect x="19" y="5.3" width="681" height="1.4" fill="${c}"/>`, "xMinYMid meet"),
  divider: (c) => svg("0 0 400 12", `<g stroke="${c}" fill="none"><line x1="0" y1="6" x2="190" y2="6" stroke-width="0.8" stroke-dasharray="8 3"/><line x1="210" y1="6" x2="400" y2="6" stroke-width="0.8" stroke-dasharray="8 3"/><circle cx="200" cy="6" r="4.5" stroke-width="1"/><line x1="200" y1="0" x2="200" y2="12" stroke-width="0.8"/><line x1="193" y1="6" x2="207" y2="6" stroke-width="0.8"/></g>`),
  tip: (c) => svg("0 0 160 10", `<line x1="0" y1="5" x2="160" y2="5" stroke="${c}" stroke-width="0.5" stroke-dasharray="5 2.5"/><rect x="72" y="2" width="16" height="6" fill="${c}"/>`),
  frame: (c) => frameOf(c, `<rect x="-3" y="3.5" width="16" height="5" transform="rotate(-45 5 6)" fill="CLR" fill-opacity="0.45"/>`, `<line x1="12" y1="2" x2="36" y2="2" stroke="CLR" stroke-width="0.6"/>`),
  cover: (c) => {
    let s = `<g fill="none" stroke="${c}">`;
    for (const r of [30, 55, 80]) s += `<circle cx="100" cy="100" r="${r}" stroke-width="2.5"/>`;
    s += `<line x1="100" y1="5" x2="100" y2="195" stroke-width="1.5"/><line x1="5" y1="100" x2="195" y2="100" stroke-width="1.5"/>`;
    for (let a = 0; a < 360; a += 10) {
      const [x1, y1] = polar(100, 100, 86, a);
      const [x2, y2] = polar(100, 100, a % 30 ? 90 : 95, a);
      s += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke-width="1.5"/>`;
    }
    return svg("0 0 200 200", s + `</g><path d="M100 100 L100 20 A80 80 0 0 1 169.3 60 Z" fill="${c}" fill-opacity="0.5"/>`);
  },
};

/** Infernal: flames, thorns and a ring of spikes. For underworld and horror one-shots. */
const infernal: Drawings = {
  band: (c, _h, w) =>
    svg("0 0 400 5", `<line x1="0" y1="4.6" x2="400" y2="4.6" stroke="${c}" stroke-width="${f(w * 0.8)}"/><path d="M0 4.6 ${range(0, 400, 6).map((x) => `L${x + 2} 0.6 L${x + 3} 2.6 L${x + 4} 1.4 L${x + 6} 4.6`).join(" ")} Z" fill="${c}"/>`, "none"),
  rule: (c) =>
    svg("0 0 700 12", `<path d="M6 0 C10 4 11 8 6 12 C1 8 2 4 6 0 Z" fill="${c}"/>${tail(c, 15)}` + range(30, 640, 30).map((x) => `<polygon points="${x},5 ${x + 3},1.5 ${x + 4},5" fill="${c}"/>`).join(""), "xMinYMid meet"),
  divider: (c) => svg("0 0 400 12", `${sides(c, 14)}<polygon points="190,1 210,1 200,12" fill="${c}"/><polygon points="184,4 190,1 192,6" fill="${c}"/><polygon points="216,4 210,1 208,6" fill="${c}"/>`),
  tip: (c) => svg("0 0 160 10", tipLines(c, 14) + [70, 80, 90].map((x, i) => `<path d="M${x} ${i === 1 ? 0 : 2} C${x + 3} 4 ${x + 3} 7 ${x} 10 C${x - 3} 7 ${x - 3} 4 ${x} ${i === 1 ? 0 : 2} Z" fill="${c}"/>`).join("")),
  frame: (c) => frameOf(c, `<polyline points="1.5,12 1.5,1.5 12,1.5" fill="none" stroke="CLR" stroke-width="0.9"/><polygon points="0,0 7,2.5 2.5,7" fill="CLR"/>`, `<line x1="12" y1="1.5" x2="36" y2="1.5" stroke="CLR" stroke-width="0.9"/><polygon points="22,1.5 24,4.5 26,1.5" fill="CLR"/>`),
  cover: (c) => {
    let s = `<g fill="none" stroke="${c}"><circle cx="100" cy="100" r="58" stroke-width="4"/><circle cx="100" cy="100" r="92" stroke-width="2"/><circle cx="100" cy="100" r="40" stroke-width="1.5"/></g>`;
    for (let a = 0; a < 360; a += 22.5) {
      const [x1, y1] = polar(100, 100, 88, a - 5);
      const [x2, y2] = polar(100, 100, 88, a + 5);
      const [x3, y3] = polar(100, 100, 61, a);
      s += `<polygon points="${x1},${y1} ${x2},${y2} ${x3},${y3}" fill="${c}"/>`;
    }
    return svg("0 0 200 200", s);
  },
};

/** Gothic: pointed arches, quatrefoils and a rose window. For cathedrals, curses and vampires. */
const gothic: Drawings = {
  band: (c, _h, w) =>
    svg("0 0 400 5", `<g fill="none" stroke="${c}" stroke-width="${f(w * 0.9)}"><line x1="0" y1="4.6" x2="400" y2="4.6"/>${range(0, 400, 8).map((x) => `<path d="M${x + 1} 4.6 V2.6 Q${x + 1} 0.6 ${x + 4} 0.4 Q${x + 7} 0.6 ${x + 7} 2.6 V4.6"/>`).join("")}</g>`, "none"),
  rule: (c) => svg("0 0 700 12", `<g>${quatrefoil(6, 6, 2.6, c, 1.1)}</g><circle cx="6" cy="6" r="1" fill="${c}"/>${tail(c, 16)}`, "xMinYMid meet"),
  divider: (c) => svg("0 0 400 12", `${sides(c, 13)}${quatrefoil(200, 6, 2.8, c, 1)}<circle cx="200" cy="6" r="1.1" fill="${c}"/>`),
  tip: (c) => svg("0 0 160 10", tipLines(c, 16) + [70, 80, 90].map((x) => quatrefoil(x, 5, 1.6, c, 0.55)).join("")),
  frame: (c) => frameOf(c, `<path d="M1.5 12 V7 Q1.5 1.5 7 1.5 H12" fill="none" stroke="CLR" stroke-width="0.8"/>${quatrefoil(7, 7, 1.4, "CLR", 0.5)}`, `<line x1="12" y1="1.5" x2="36" y2="1.5" stroke="CLR" stroke-width="0.8"/><line x1="12" y1="3.6" x2="36" y2="3.6" stroke="CLR" stroke-width="0.35"/>`),
  cover: (c) => {
    let s = `<g fill="none" stroke="${c}"><circle cx="100" cy="100" r="92" stroke-width="3"/><circle cx="100" cy="100" r="85" stroke-width="1"/><circle cx="100" cy="100" r="16" stroke-width="3"/>`;
    for (let a = 0; a < 360; a += 45) {
      const [x, y] = polar(100, 100, 48, a);
      s += `<circle cx="${x}" cy="${y}" r="32" stroke-width="2.5"/>`;
      const [x2, y2] = polar(100, 100, 85, a + 22.5);
      s += `<circle cx="${x2}" cy="${y2}" r="5" stroke-width="1.5"/>`;
    }
    return svg("0 0 200 200", s + "</g>");
  },
};

/** Arcane: stars, dots, moon phases and a summoning circle. For wizards, cults and the fey. */
const arcane: Drawings = {
  band: (c, _h, w) =>
    svg("0 0 400 5", `<line x1="0" y1="2.5" x2="400" y2="2.5" stroke="${c}" stroke-width="${f(w * 0.6)}"/>` + range(4, 400, 8).map((x) => (x % 40 === 4 ? star4(x, 2.5, 2.4, c) : `<circle cx="${x}" cy="2.5" r="0.7" fill="${c}"/>`)).join(""), "none"),
  rule: (c) => svg("0 0 700 12", `${star4(6, 6, 6, c)}<circle cx="16" cy="6" r="1.2" fill="${c}"/>${tail(c, 21)}`, "xMinYMid meet"),
  divider: (c) => svg("0 0 400 12", `${sides(c, 14)}<circle cx="200" cy="6" r="5.4" fill="none" stroke="${c}" stroke-width="0.8"/>${star4(200, 6, 4.2, c)}<circle cx="184" cy="6" r="1" fill="${c}"/><circle cx="216" cy="6" r="1" fill="${c}"/>`),
  tip: (c) =>
    svg(
      "0 0 160 10",
      tipLines(c, 24) +
        `<g fill="${c}" stroke="${c}" stroke-width="0.5"><circle cx="62" cy="5" r="2.2" fill="none"/><path d="M71 2.8 A2.2 2.2 0 0 1 71 7.2 Z"/><circle cx="80" cy="5" r="2.6"/><path d="M89 2.8 A2.2 2.2 0 0 0 89 7.2 Z"/><circle cx="98" cy="5" r="2.2" fill="none"/></g>`,
    ),
  frame: (c) => frameOf(c, `${star4(5, 5, 4.5, "CLR")}`, `<line x1="12" y1="2" x2="36" y2="2" stroke="CLR" stroke-width="0.6"/><circle cx="24" cy="2" r="0.9" fill="CLR"/>`),
  cover: (c) => {
    let s = `<g fill="none" stroke="${c}"><circle cx="100" cy="100" r="94" stroke-width="2"/><circle cx="100" cy="100" r="86" stroke-width="3"/><circle cx="100" cy="100" r="44" stroke-width="2"/>`;
    const pts = range(0, 360, 45).map((a) => polar(100, 100, 86, a - 90));
    s += `<polygon points="${pts.map((_, i) => pts[(i * 3) % 8].join(",")).join(" ")}" stroke-width="2"/>`;
    for (const [x, y] of pts) s += `<circle cx="${x}" cy="${y}" r="5" stroke-width="2"/>`;
    return svg("0 0 200 200", s + "</g>");
  },
};

/** Nautical: rope, waves and a compass rose. For sea, river and harbour one-shots. */
const nautical: Drawings = {
  band: (c, _h, w) =>
    svg("0 0 400 5", `<g stroke="${c}"><line x1="0" y1="0.4" x2="400" y2="0.4" stroke-width="${f(w * 0.5)}"/><line x1="0" y1="4.6" x2="400" y2="4.6" stroke-width="${f(w * 0.5)}"/>${range(0, 404, 2.6).map((x) => `<line x1="${x}" y1="4.2" x2="${f(x + 2.6)}" y2="0.8" stroke-width="${f(w * 1.6)}" stroke-linecap="round"/>`).join("")}</g>`, "none"),
  rule: (c) => svg("0 0 700 12", `<polygon points="6,0 7.6,4.4 12,6 7.6,7.6 6,12 4.4,7.6 0,6 4.4,4.4" fill="${c}"/>${tail(c, 16)}`, "xMinYMid meet"),
  divider: (c) => svg("0 0 400 12", `${sides(c, 18)}<path d="M182 6 Q186.5 1 191 6 T200 6 T209 6 T218 6" fill="none" stroke="${c}" stroke-width="1.2"/>`),
  tip: (c) => svg("0 0 160 10", `<path d="M0 5 ${range(0, 160, 10).map((x) => `Q${x + 2.5} 2 ${x + 5} 5 T${x + 10} 5`).join(" ")}" fill="none" stroke="${c}" stroke-width="0.6"/>`),
  frame: (c) => frameOf(c, `<circle cx="5.5" cy="5.5" r="3.4" fill="none" stroke="CLR" stroke-width="0.9"/>`, `<line x1="9" y1="1.5" x2="39" y2="1.5" stroke="CLR" stroke-width="0.8"/><line x1="9" y1="3.5" x2="39" y2="3.5" stroke="CLR" stroke-width="0.35"/>`),
  cover: (c) => {
    let s = `<g fill="none" stroke="${c}"><circle cx="100" cy="100" r="72" stroke-width="3"/><circle cx="100" cy="100" r="80" stroke-width="1"/></g>`;
    for (let a = 0; a < 360; a += 45) {
      const long = a % 90 === 0;
      const [tx, ty] = polar(100, 100, long ? 96 : 62, a - 90);
      const [lx, ly] = polar(100, 100, long ? 12 : 9, a - 90 - 45);
      const [rx, ry] = polar(100, 100, long ? 12 : 9, a - 90 + 45);
      s += `<polygon points="100,100 ${lx},${ly} ${tx},${ty}" fill="${c}"/><polygon points="100,100 ${rx},${ry} ${tx},${ty}" fill="${c}" fill-opacity="0.55"/>`;
    }
    for (let a = 0; a < 360; a += 15) {
      const [x1, y1] = polar(100, 100, 80, a);
      const [x2, y2] = polar(100, 100, 85, a);
      s += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="1.5"/>`;
    }
    return svg("0 0 200 200", s);
  },
};

/** Art deco: chevrons, steps and a sunburst. For cities, trains, heists and the 1920s. */
const deco: Drawings = {
  band: (c, _h, w) => {
    const zig = (y: number) => `M0 ${y + 2} ${range(0, 400, 8).map((x) => `L${x + 4} ${y} L${x + 8} ${y + 2}`).join(" ")}`;
    return svg("0 0 400 5", `<g fill="none" stroke="${c}" stroke-width="${f(w * 0.8)}"><path d="${zig(0.6)}"/><path d="${zig(2.4)}"/></g>`, "none");
  },
  rule: (c) => svg("0 0 700 12", `<rect x="0" y="0" width="3" height="12" fill="${c}"/><rect x="5" y="2" width="3" height="8" fill="${c}"/><rect x="10" y="4" width="3" height="4" fill="${c}"/><rect x="16" y="5.3" width="684" height="1.4" fill="${c}"/>`, "xMinYMid meet"),
  divider: (c) => {
    let s = sides(c, 15);
    for (let a = 180; a <= 360; a += 22.5) {
      const [x, y] = polar(200, 11, 10, a);
      s += `<line x1="200" y1="11" x2="${x}" y2="${y}" stroke="${c}" stroke-width="0.9"/>`;
    }
    return svg("0 0 400 12", s);
  },
  tip: (c) => svg("0 0 160 10", tipLines(c, 12) + [4.6, 3, 1.4].map((r, i) => `<rect x="${f(80 - r)}" y="${f(5 - r)}" width="${f(r * 2)}" height="${f(r * 2)}" transform="rotate(45 80 5)" fill="${i === 2 ? c : "none"}" stroke="${c}" stroke-width="0.5"/>`).join("")),
  frame: (c) => frameOf(c, `<polyline points="1.5,12 1.5,7 4.5,7 4.5,4.5 7,4.5 7,1.5 12,1.5" fill="none" stroke="CLR" stroke-width="0.8"/>`, `<line x1="12" y1="1.5" x2="36" y2="1.5" stroke="CLR" stroke-width="0.8"/>`),
  cover: (c) => {
    let s = `<g fill="none" stroke="${c}"><circle cx="100" cy="100" r="22" stroke-width="3"/><circle cx="100" cy="100" r="30" stroke-width="1"/><circle cx="100" cy="100" r="95" stroke-width="1.5"/></g>`;
    for (let a = 0; a < 360; a += 10) {
      const [x1, y1] = polar(100, 100, 36, a);
      const [x2, y2] = polar(100, 100, a % 20 ? 70 : 90, a);
      s += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="${a % 20 ? 1.5 : 3}"/>`;
    }
    return svg("0 0 200 200", s);
  },
};

/** "plain" fills no slot but the stat block rule: every other place gets a simple rule. */
export const ORNAMENT_SETS: OrnamentSet[] = [
  { id: "norse", name: "Norse", hint: "Knotwork and runes", slots: ALL, draw: norse },
  { id: "field-notes", name: "Field notes", hint: "Hazard stripes and tape", slots: ALL, draw: fieldNotes },
  { id: "infernal", name: "Infernal", hint: "Flames and thorns", slots: ALL, draw: infernal },
  { id: "gothic", name: "Gothic", hint: "Arches and rose windows", slots: ALL, draw: gothic },
  { id: "arcane", name: "Arcane", hint: "Stars and circles", slots: ALL, draw: arcane },
  { id: "nautical", name: "Nautical", hint: "Rope, waves and compass", slots: ALL, draw: nautical },
  { id: "deco", name: "Art deco", hint: "Steps and sunbursts", slots: ALL, draw: deco },
  { id: "plain", name: "Plain rules", hint: "Simple lines only", slots: { statRule: true } },
];
