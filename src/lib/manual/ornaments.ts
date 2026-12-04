/**
 * The manual's ornaments, built as line styles: a printer's rule (single, double, thick-thin…), end caps and an
 * optional centre mark. Every piece is a small vector SVG in one colour (print-safe: no filters, no raster), drawn
 * in millimetres so it keeps its shape at any width. An illustrator's set can later replace the marks and corners
 * without changing where anything goes.
 */
import { getStroke } from "perfect-freehand";
import { GAME_ICONS } from "./marks";

export type OrnamentSlot =
  | "pageHead" // line under the running heads
  | "coverSeries" // line after the series name on the cover
  | "coverRule" // divider above the cover facts
  | "chapterRule" // under chapter titles and Contents
  | "readAloud" // frame around read-aloud text
  | "boxBand" // line on top of sidebars
  | "tipDivider" // divider on top of DM tips
  | "statRule" // dividers inside stat blocks (always the classic taper)
  | "colophon"; // divider above the brand at the end of the book

export type LinePattern = "none" | "single" | "hairline" | "double" | "oxford" | "scotch" | "dotted" | "dashed" | "beaded" | "stitched" | "swell" | "taper";
export type LineEnds = "none" | "dot" | "diamond" | "bar" | "ring";

export const LINE_PATTERNS: { id: LinePattern; label: string }[] = [
  { id: "single", label: "Single" },
  { id: "hairline", label: "Hairline" },
  { id: "double", label: "Double" },
  { id: "oxford", label: "Thick-thin" },
  { id: "scotch", label: "Triple" },
  { id: "dotted", label: "Dotted" },
  { id: "dashed", label: "Dashed" },
  { id: "beaded", label: "Beaded" },
  { id: "stitched", label: "Stitched" },
  { id: "swell", label: "Swell" },
  { id: "taper", label: "Taper" },
  { id: "none", label: "Plain" },
];

export const LINE_ENDS: { id: LineEnds; label: string }[] = [
  { id: "none", label: "None" },
  { id: "dot", label: "Dot" },
  { id: "diamond", label: "Diamond" },
  { id: "bar", label: "Bar" },
  { id: "ring", label: "Ring" },
];

/** Simple shapes, then the game-icons.net marks. "none" leaves the line unbroken. */
export const MARKS: { id: string; label: string; icon?: boolean }[] = [
  { id: "none", label: "None" },
  { id: "diamond", label: "Diamond" },
  { id: "star4", label: "Four-point star" },
  { id: "dots", label: "Three dots" },
  ...GAME_ICONS.map((g) => ({ id: g.id, label: g.label, icon: true })),
];
export const isIconMark = (id: string) => GAME_ICONS.some((g) => g.id === id);

export type LineStyle = { line: LinePattern; ends: LineEnds; mark: string };

export type OrnamentSet = { id: string; name: string; hint: string; style: LineStyle };

/** Starting points. A theme keeps its own line, ends and mark, so any mix is possible. */
export const ORNAMENT_SETS: OrnamentSet[] = [
  { id: "norse", name: "Norse", hint: "One ink line, no symbols", style: { line: "single", ends: "none", mark: "none" } },
  { id: "survival", name: "Survival", hint: "Stitched rule, biohazard", style: { line: "stitched", ends: "bar", mark: "biohazard" } },
  { id: "infernal", name: "Infernal", hint: "Thick-thin rule, horned skull", style: { line: "oxford", ends: "bar", mark: "horned-skull" } },
  { id: "gothic", name: "Gothic", hint: "Thin-thick-thin, fleur-de-lys", style: { line: "scotch", ends: "none", mark: "fleur-de-lys" } },
  { id: "arcane", name: "Arcane", hint: "Beaded rule, star", style: { line: "beaded", ends: "diamond", mark: "seven-pointed-star" } },
  { id: "field-notes", name: "Field notes", hint: "Dashed rule, compass", style: { line: "dashed", ends: "ring", mark: "compass" } },
  { id: "nautical", name: "Nautical", hint: "Double rule, anchor", style: { line: "double", ends: "ring", mark: "anchor" } },
  { id: "classic", name: "Classic", hint: "Single rule, dots", style: { line: "single", ends: "dot", mark: "dots" } },
  { id: "plain", name: "Plain", hint: "Simple lines only", style: { line: "none", ends: "none", mark: "none" } },
];

/* ---------- drawing (units are millimetres on a 3 mm high line) ---------- */

const f = (n: number) => +n.toFixed(3);
const H = 3;
const CY = H / 2;

/** Each pattern as strands: [offset from the centre, thickness, kind]. */
type Strand = { dy: number; w: number; kind: "solid" | "dot" | "dash"; on?: number; off?: number };
const STRANDS: Record<Exclude<LinePattern, "none">, Strand[]> = {
  single: [{ dy: 0, w: 0.3, kind: "solid" }],
  hairline: [{ dy: 0, w: 0.15, kind: "solid" }],
  double: [{ dy: -0.42, w: 0.2, kind: "solid" }, { dy: 0.42, w: 0.2, kind: "solid" }],
  oxford: [{ dy: -0.35, w: 0.55, kind: "solid" }, { dy: 0.5, w: 0.16, kind: "solid" }],
  scotch: [{ dy: -0.72, w: 0.14, kind: "solid" }, { dy: 0, w: 0.5, kind: "solid" }, { dy: 0.72, w: 0.14, kind: "solid" }],
  dotted: [{ dy: 0, w: 0.4, kind: "dot", off: 1.1 }],
  dashed: [{ dy: 0, w: 0.28, kind: "dash", on: 1.8, off: 0.9 }],
  beaded: [{ dy: 0, w: 0.14, kind: "solid" }, { dy: 0, w: 0.7, kind: "dot", off: 2 }],
  stitched: [{ dy: -0.42, w: 0.2, kind: "dash", on: 1, off: 0.7 }, { dy: 0.42, w: 0.2, kind: "dash", on: 1, off: 0.7 }],
  // Shaped rules: drawn whole by shapedRule (these strands are only the stand-in for repeating tiles).
  swell: [{ dy: 0, w: 0.4, kind: "solid" }],
  taper: [{ dy: 0, w: 0.4, kind: "solid" }],
};

/**
 * The line looks the Themes page offers: each one a pattern drawn by a given hand, no ends and no marks.
 * A theme stores line and hand; a theme whose pair matches none of these shows as "Custom".
 */
export type LineLook = { id: string; label: string; hint: string; line: LinePattern; hand: Hand };
export const LINE_LOOKS: LineLook[] = [
  { id: "ink", label: "Ink line", hint: "One line drawn with a loose pen", line: "single", hand: "strong" },
  { id: "fine", label: "Fine pen", hint: "A thin, steady pen line", line: "hairline", hand: "light" },
  { id: "brush", label: "Brush", hint: "One brush stroke that fades at the ends", line: "single", hand: "brush" },
  { id: "swell", label: "Swell", hint: "Thick in the middle, fine at the ends", line: "swell", hand: "light" },
  { id: "taper", label: "Taper", hint: "Heavy at the start, running to a point", line: "taper", hand: "light" },
  { id: "double", label: "Double", hint: "Two fine pen lines", line: "double", hand: "light" },
  { id: "plain", label: "Plain", hint: "A thin, even rule", line: "single", hand: "clean" },
];
/** The look a line and hand make; "none" (older themes: plain rules everywhere) shows as Plain. */
export const lookOf = (line: LinePattern, hand: Hand) => LINE_LOOKS.find((l) => (line === "none" ? l.id === "plain" : l.line === line && l.hand === hand));
/** The repeat length of a pattern, so a tile joins up with itself. */
const period = (p: Exclude<LinePattern, "none">) => STRANDS[p].reduce((m, s) => (s.kind === "solid" ? m : Math.max(m, s.kind === "dot" ? s.off! : s.on! + s.off!)), 0) || 2;

/** The pattern from x0 to x1, centred so a broken line looks the same at both ends. */
function strands(p: LinePattern, x0: number, x1: number, c: string, cy = CY) {
  if (p === "none" || x1 <= x0) return "";
  return STRANDS[p].map((st) => strand(st, x0, x1, c, cy)).join("");
}
/** One strand of a pattern. */
function strand(st: Strand, x0: number, x1: number, c: string, cy = CY) {
  const y = cy + st.dy;
  let s = "";
  if (st.kind === "solid") s += `<rect x="${f(x0)}" y="${f(y - st.w / 2)}" width="${f(x1 - x0)}" height="${st.w}" fill="${c}"/>`;
  else if (st.kind === "dot") {
    const n = Math.max(1, Math.floor((x1 - x0) / st.off!));
    const start = x0 + (x1 - x0 - (n - 1) * st.off!) / 2;
    for (let i = 0; i < n; i++) s += `<circle cx="${f(start + i * st.off!)}" cy="${f(y)}" r="${f(st.w / 2)}" fill="${c}"/>`;
  } else {
    const step = st.on! + st.off!;
    const n = Math.max(1, Math.floor((x1 - x0 + st.off!) / step));
    const start = x0 + (x1 - x0 - (n * step - st.off!)) / 2;
    for (let i = 0; i < n; i++) s += `<rect x="${f(start + i * step)}" y="${f(y - st.w / 2)}" width="${st.on}" height="${st.w}" fill="${c}"/>`;
  }
  return s;
}

/** An end cap centred on x. */
function endCap(e: LineEnds, x: number, c: string, cy = CY) {
  switch (e) {
    case "dot":
      return `<circle cx="${f(x)}" cy="${cy}" r="0.5" fill="${c}"/>`;
    case "diamond":
      return `<path d="M${f(x - 0.75)} ${cy}L${f(x)} ${f(cy - 0.75)}L${f(x + 0.75)} ${cy}L${f(x)} ${f(cy + 0.75)}Z" fill="${c}"/>`;
    case "bar":
      return `<rect x="${f(x - 0.15)}" y="${f(cy - 1)}" width="0.3" height="2" fill="${c}"/>`;
    case "ring":
      return `<circle cx="${f(x)}" cy="${cy}" r="0.55" fill="none" stroke="${c}" stroke-width="0.2"/>`;
    default:
      return "";
  }
}
/** How much room an end cap takes from the line. */
const capRoom = (e: LineEnds) => (e === "none" ? 0 : e === "bar" ? 0.15 : 0.9);

/** A mark of the given size, centred on (cx, cy). */
export function markSvg(id: string, cx: number, cy: number, size: number, c: string) {
  const r = size / 2;
  if (id === "diamond") return `<path d="M${f(cx - r * 0.7)} ${cy}L${f(cx)} ${f(cy - r)}L${f(cx + r * 0.7)} ${cy}L${f(cx)} ${f(cy + r)}Z" fill="${c}"/>`;
  if (id === "star4") {
    const k = r * 0.28;
    return `<path d="M${f(cx)} ${f(cy - r)}L${f(cx + k)} ${f(cy - k)}L${f(cx + r)} ${f(cy)}L${f(cx + k)} ${f(cy + k)}L${f(cx)} ${f(cy + r)}L${f(cx - k)} ${f(cy + k)}L${f(cx - r)} ${f(cy)}L${f(cx - k)} ${f(cy - k)}Z" fill="${c}"/>`;
  }
  if (id === "dots") return [-0.55, 0, 0.55].map((dx, i) => `<circle cx="${f(cx + dx * r)}" cy="${f(cy + (i === 1 ? -0.3 : 0.25) * r)}" r="${f(r * 0.2)}" fill="${c}"/>`).join("");
  const g = GAME_ICONS.find((x) => x.id === id);
  if (!g) return "";
  const k = size / 512;
  return `<path transform="translate(${f(cx - r)} ${f(cy - r)}) scale(${f(k)})" d="${g.d}" fill="${c}"/>`;
}
/** Width a mark takes on the line, gap included. */
const markRoom = (id: string, size: number) => (id === "none" ? 0 : id === "dots" ? size * 1.1 : size + 1.2);

const svgDoc = (w: number, h: number, inner: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${f(w)} ${f(h)}">${inner}</svg>`;

/**
 * A whole line, w mm wide and h mm high: ends at both sides, the mark in the middle (or at the start).
 * Size it in CSS to exactly w × h mm so nothing stretches.
 */
export function lineSvg(st: LineStyle, c: string, w: number, opts: { h?: number; mark?: "center" | "start" | "none" } = {}) {
  const h = opts.h ?? H;
  const scale = H / h; // draw on a 3 mm line, then let the viewBox scale it to h
  const W = w * scale;
  const at = st.mark === "none" ? "none" : (opts.mark ?? "center");
  const ms = 2.95;
  let s = "";
  if (at === "center") {
    const room = markRoom(st.mark, ms) / 2;
    s += strands(st.line, capRoom(st.ends), W / 2 - room, c) + strands(st.line, W / 2 + room, W - capRoom(st.ends), c);
    s += endCap(st.ends, capRoom(st.ends) / 2 + (st.ends === "bar" ? 0 : 0.35), c) + endCap(st.ends, W - capRoom(st.ends) / 2 - (st.ends === "bar" ? 0 : 0.35), c);
    s += markSvg(st.mark, W / 2, CY, ms, c);
  } else if (at === "start") {
    const room = markRoom(st.mark, ms);
    s += markSvg(st.mark, ms / 2, CY, ms, c);
    s += strands(st.line, room, W - capRoom(st.ends), c);
    s += endCap(st.ends, W - capRoom(st.ends) / 2 - (st.ends === "bar" ? 0 : 0.35), c);
  } else {
    s += strands(st.line, capRoom(st.ends), W - capRoom(st.ends), c);
    s += endCap(st.ends, capRoom(st.ends) / 2 + (st.ends === "bar" ? 0 : 0.35), c) + endCap(st.ends, W - capRoom(st.ends) / 2 - (st.ends === "bar" ? 0 : 0.35), c);
  }
  return svgDoc(W, H, s);
}

/** One repeat of the line pattern, for background-repeat: repeat-x at any height (size it "auto <h>"). */
export function tileSvg(p: LinePattern, c: string) {
  if (p === "none") return svgDoc(2, H, `<rect x="0" y="${CY - 0.15}" width="2" height="0.3" fill="${c}"/>`);
  const P = period(p);
  return svgDoc(P, H, strands(p, 0, P, c));
}

/**
 * A piece that sits on top of a repeating line: the mark (or an end cap) with a patch of the background colour
 * behind it, so the line seems to stop around it. side: where it sits; size it "auto 3mm".
 */
export function capSvg(st: LineStyle, c: string, halo: string, side: "start" | "end", markBox = H) {
  if (side === "start" && st.mark !== "none") {
    // The mark may be drawn bigger than the line is high: markBox is the height of this piece, centred on the line.
    const ms = markBox * 0.94;
    const room = markRoom(st.mark, ms);
    return svgDoc(room, markBox, `<rect width="${f(room)}" height="${f(markBox)}" fill="${halo}"/>${markSvg(st.mark, ms / 2, markBox / 2, ms, c)}`);
  }
  const room = capRoom(st.ends) + 0.8;
  const x = side === "start" ? capRoom(st.ends) / 2 + (st.ends === "bar" ? 0 : 0.35) : room - capRoom(st.ends) / 2 - (st.ends === "bar" ? 0 : 0.35);
  return svgDoc(room, H, `<rect width="${f(room)}" height="${H}" fill="${halo}"/>${endCap(st.ends, x, c)}`);
}

/**
 * The read-aloud frame for border-image: 48 × 48 units, corners of 12 (the border is 2.6 mm, so 12 units = 2.6 mm).
 * Each strand of the line runs round as one rectangle, so corners join cleanly; the end cap sits on each corner.
 */
export function frameSvg(st: LineStyle, c: string) {
  const k = 12 / 2.6;
  const B = 48 / k; // the frame in mm
  const mid = 1.3;
  let s = "";
  if (st.line !== "none") {
    for (const sd of STRANDS[st.line]) {
      const inset = mid + sd.dy;
      const side = B - 2 * inset;
      if (sd.kind === "solid") s += `<rect x="${f(inset)}" y="${f(inset)}" width="${f(side)}" height="${f(side)}" fill="none" stroke="${c}" stroke-width="${sd.w}"/>`;
      else if (sd.kind === "dot") s += `<rect x="${f(inset)}" y="${f(inset)}" width="${f(side)}" height="${f(side)}" fill="none" stroke="${c}" stroke-width="${sd.w}" stroke-linecap="round" stroke-dasharray="0.001 ${f(side / Math.round(side / sd.off!))}"/>`;
      else s += `<rect x="${f(inset)}" y="${f(inset)}" width="${f(side)}" height="${f(side)}" fill="none" stroke="${c}" stroke-width="${sd.w}" stroke-dasharray="${sd.on} ${sd.off}"/>`;
    }
  }
  for (const [x, y] of [[mid, mid], [B - mid, mid], [mid, B - mid], [B - mid, B - mid]]) s += endCap(st.ends === "bar" ? "diamond" : st.ends, x, c, y);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 ${f(B)} ${f(B)}">${s}</svg>`;
}

/** Tapered rule (the classic stat-block rule): thick at the left, a point at the right. */
export const taper = (c: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 4" preserveAspectRatio="none"><polygon points="0,0 100,2 0,4" fill="${c}"/></svg>`;

/** An SVG as a CSS url(), percent-encoded only where needed so it stays short. */
export const svgUrl = (svg: string) =>
  `url("data:image/svg+xml,${svg.replace(/"/g, "'").replace(/%/g, "%25").replace(/#/g, "%23").replace(/</g, "%3C").replace(/>/g, "%3E").replace(/\s+/g, " ")}")`;

/* ---------- the hand-made look (still vector: filled outlines, no filters) ---------- */

/** How steady the hand is: clean vector, a light pen, a loose pen, or one brush stroke. */
export type Hand = "clean" | "light" | "strong" | "brush";
export const HANDS: { id: Hand; label: string }[] = [
  { id: "clean", label: "Clean" },
  { id: "light", label: "Light pen" },
  { id: "strong", label: "Loose pen" },
  { id: "brush", label: "Brush" },
];

/** Seeded random, so a theme always draws the same hand. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}
/** Smooth noise along x (mm): a few slow sines. */
function drift(r: () => number, amp: number) {
  const w = [0, 1, 2].map(() => ({ f: 0.04 + r() * 0.2, p: r() * 6.28, a: (0.4 + r() * 0.6) * amp }));
  return (x: number) => w.reduce((s, k) => s + k.a * Math.sin(x * k.f + k.p), 0);
}
const outline = (pts: number[][]) => (pts.length ? "M" + pts.map(([x, y]) => `${f(x)} ${f(y)}`).join("L") + "Z" : "");

/** One inked stroke from x0 to x1 (mm) at y. */
function inkStroke(x0: number, x1: number, y: number, width: number, o: { seed: number; wobble: number; swell: number; taper: number }) {
  const r = rng(o.seed);
  const n = drift(r, o.wobble);
  const pn = drift(r, 0.5);
  const pts: number[][] = [];
  for (let x = x0; x <= x1; x += 0.6) pts.push([x, y + n(x), Math.max(0.15, 0.5 + pn(x * 0.6) * o.swell)]);
  const out = getStroke(pts, { size: width, thinning: o.swell ? 0.6 : 0, smoothing: 0.6, streamline: 0.3, simulatePressure: false, start: { taper: o.taper, cap: !o.taper }, end: { taper: o.taper, cap: !o.taper }, last: true });
  return `<path d="${outline(out)}"/>`;
}
/** Worn print: small specks and nicks in the paper colour over the ink. */
function wornSpecks(x0: number, x1: number, y0: number, y1: number, perMm: number, paper: string, seed: number) {
  const r = rng(seed);
  let s = "";
  const n = Math.round((x1 - x0) * perMm);
  for (let i = 0; i < n; i++) {
    const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0), rr = 0.035 + r() * r() * 0.18;
    s += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(rr * (1 + r()))}" ry="${f(rr)}" transform="rotate(${f(r() * 180)} ${f(x)} ${f(y)})" fill="${paper}"/>`;
  }
  return s;
}

/** A rule with a shape of its own: a swell (thick middle, fine ends) or a taper (heavy start to a point), as one filled outline. */
function shapedRule(kind: "swell" | "taper", x0: number, x1: number, cy: number, hand: Hand, seed: number) {
  const r = rng(seed);
  const wob = drift(r, { clean: 0, light: 0.05, strong: 0.12, brush: 0.1 }[hand]);
  const edge = drift(r, { clean: 0, light: 0.04, strong: 0.08, brush: 0.12 }[hand]);
  const max = kind === "swell" ? 1.3 : 1;
  const len = x1 - x0;
  const top: number[][] = [], bot: number[][] = [];
  for (let x = x0; x <= x1 + 0.001; x += 0.4) {
    const u = (x - x0) / len;
    // Clamped: u can land a hair past 1, and a negative base to a fractional power is NaN, which breaks the whole path.
    const t = kind === "swell" ? max * Math.pow(Math.max(0, Math.sin(Math.PI * u)), 1.1) : max * Math.pow(Math.max(0, 1 - u), 0.85);
    const half = Math.max(0.03, t / 2 + (t > 0.1 ? edge(x * 1.7) * 0.5 : 0));
    const y = cy + wob(x);
    top.push([x, y - half]);
    bot.unshift([x, y + half]);
  }
  return `<path d="${outline([...top, ...bot])}"/>`;
}

/**
 * A chapter rule drawn by hand: the mark at the start, the theme's line (solid strands inked, others as they are),
 * an end cap. w × 4.6 mm; the line runs 1.5 mm above the bottom edge minus 0.8 (place it "left bottom -0.8mm").
 */
export function handRuleSvg(st: LineStyle, c: string, paper: string, w: number, o: { hand: Hand; worn: boolean; seed?: number }) {
  const h = 4.6;
  const cy = h / 2;
  const seed = o.seed ?? 3;
  const ms = 4.2;
  const x0 = st.mark === "none" ? capRoom(st.ends) : markRoom(st.mark, ms);
  const x1 = w - capRoom(st.ends);
  const k = { clean: { wobble: 0, swell: 0, taper: 0 }, light: { wobble: 0.05, swell: 0.25, taper: 8 }, strong: { wobble: 0.1, swell: 0.45, taper: 18 }, brush: { wobble: 0.08, swell: 0.55, taper: 60 } }[o.hand];
  let s = `<g fill="${c}">`;
  if (st.mark !== "none") s += markSvg(st.mark, ms / 2, cy, ms, c);
  if (st.line === "swell" || st.line === "taper") s += shapedRule(st.line, x0, x1, cy, o.hand, seed);
  else if (o.hand === "brush") s += inkStroke(x0, x1, cy, 1, { seed, ...k });
  else if (st.line !== "none") {
    STRANDS[st.line].forEach((sd, i) => {
      if (sd.kind !== "solid" || o.hand === "clean") s += strand(sd, x0, x1, c, cy);
      else s += inkStroke(x0, x1, cy + sd.dy, sd.w * 1.4, { seed: seed + i * 6, ...k });
    });
  }
  s += endCap(st.ends, w - capRoom(st.ends) / 2 - (st.ends === "bar" ? 0 : 0.35), c, cy) + "</g>";
  if (o.worn) s += wornSpecks(0, w, cy - 2.1, cy + 2.1, o.hand === "clean" ? 4 : 2.5, paper, seed + 8);
  return svgDoc(w, h, s);
}

