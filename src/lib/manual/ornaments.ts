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

export type OrnamentSet = { id: string; name: string; slots: Partial<Record<OrnamentSlot, true>> };

/** "plain" fills no slot: every place gets a simple rule. */
export const ORNAMENT_SETS: OrnamentSet[] = [
  {
    id: "norse",
    name: "Norse",
    slots: { pageHead: true, coverArt: true, coverSeries: true, coverRule: true, chapterRule: true, readAloud: true, boxBand: true, tipDivider: true, statRule: true, colophon: true },
  },
  { id: "plain", name: "Plain rules", slots: { statRule: true } },
];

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
