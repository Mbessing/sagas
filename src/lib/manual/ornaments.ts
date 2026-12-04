/**
 * The manual's ornaments, built as line styles: a printer's rule (single, double, thick-thin…), end caps and an
 * optional centre mark. Every piece is a small vector SVG in one colour (print-safe: no filters, no raster), drawn
 * in millimetres so it keeps its shape at any width. An illustrator's set can later replace the marks and corners
 * without changing where anything goes.
 */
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

export type LinePattern = "none" | "single" | "hairline" | "double" | "oxford" | "scotch" | "dotted" | "dashed" | "beaded" | "stitched";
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
  { id: "norse", name: "Norse", hint: "Double rule, triquetra", style: { line: "double", ends: "diamond", mark: "triquetra" } },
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
};
/** The repeat length of a pattern, so a tile joins up with itself. */
const period = (p: Exclude<LinePattern, "none">) => STRANDS[p].reduce((m, s) => (s.kind === "solid" ? m : Math.max(m, s.kind === "dot" ? s.off! : s.on! + s.off!)), 0) || 2;

/** The pattern from x0 to x1, centred so a broken line looks the same at both ends. */
function strands(p: LinePattern, x0: number, x1: number, c: string, cy = CY) {
  if (p === "none" || x1 <= x0) return "";
  let s = "";
  for (const st of STRANDS[p]) {
    const y = cy + st.dy;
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
