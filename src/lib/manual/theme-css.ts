import { BOX_IDS, CARD_IDS, RULED_BOXES, kindOf, mixHex, palette, type BoxId, type CardId, type LineRole, type Material, type RoleLine, type SurfaceTarget, type Theme, type Use, SURFACE_TARGETS, ICON_TARGETS, type IconTarget, TEXT_SCALE, HEADING_SCALE, TINT_HEX } from "./themes";
import { fontById, fontFaces, fontStack } from "./fonts";
import { LINE_LOOKS, handRuleSvg, svgUrl } from "./ornaments";

/** How much taller (so thicker) each weight draws a line. */
export const ROLE_WEIGHT = { thin: 0.6, regular: 1, bold: 1.6 } as const;

/** Lucide "speech" (a speaking head), the read-aloud icon. */
const SPEECH = svgUrl(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'><path d='M8.8 20v-4.1l1.9.2a2.3 2.3 0 0 0 2.164-2.1V8.3A5.37 5.37 0 0 0 2 8.25c0 2.8.656 3.054 1 4.55a5.77 5.77 0 0 1 .029 2.758L2 20'/><path d='M19.8 17.8a7.5 7.5 0 0 0 .003-10.603'/><path d='M17 15a3.5 3.5 0 0 0-.025-4.975'/></svg>`);

export { mixHex, luminance, contrast } from "./themes";

/**
 * The surface of a material and type as a CSS background, multiplied over the page colour. Sizes are in mm on the
 * pages; the Themes page shows the same at a small scale in px (1 mm = 2 px).
 */
/** Folded box lines, in mm: tab width (and overhang), line thickness, tab height. */
const FOLD = { tab: 2, line: 0.7, band: 1.8, inset: 0.7 };

export function surfaceOf(mat: Exclude<Material, "paper">, kind: string, dir: string, ink: string, unit: "mm" | "px") {
  const u = (mm: number) => (unit === "mm" ? `${mm}mm` : `${Math.round(mm * 2)}px`);
  const img = (f: string, size: string, op = 1) => (op < 1 ? `linear-gradient(rgb(255 255 255 / ${1 - op}), rgb(255 255 255 / ${1 - op})), ` : "") + `url(${dir}/${f}.svg) 0 0 / ${size} repeat`;
  const g = `color-mix(in srgb, ${ink} 10%, transparent)`;
  if (mat === "parchment") return kind === "clean" ? `url(${dir}/mottled.svg) 0 0 / 100% 100% no-repeat, url(${dir}/mottled.svg) 30% 60% / 160% 160% no-repeat` : `url(${dir}/parchment.svg) 0 0 / 100% 100% no-repeat`;
  if (mat === "stone") return kind === "smooth" ? img("stone", `${u(200)} ${u(200)}`, 0.55) : img("stone", `${u(90)} ${u(90)}`);
  if (mat === "wood") return kind === "fine" ? img("wood", `${u(150)} ${u(75)}`, 0.5) : img("wood", `${u(220)} ${u(110)}`);
  if (mat === "canvas") return kind === "fine" ? img("canvas", `${u(9)} ${u(9)}`, 0.65) : img("canvas", `${u(18)} ${u(18)}`);
  if (kind === "dots") return `radial-gradient(circle, color-mix(in srgb, ${ink} 22%, transparent) ${u(0.22)}, transparent ${u(0.3)}) 0 0 / ${u(5)} ${u(5)}`;
  if (kind === "ruled") return `linear-gradient(${g} ${u(0.18)}, transparent ${u(0.18)}) 0 0 / 100% ${u(7)}`;
  return `linear-gradient(to right, ${g} ${u(0.18)}, transparent ${u(0.18)}) 0 0 / ${u(5)} ${u(5)}, linear-gradient(${g} ${u(0.18)}, transparent ${u(0.18)}) 0 0 / ${u(5)} ${u(5)}`;
}


/**
 * Everything about a manual's look that comes from its theme, as CSS that goes after manual.css:
 * fonts, colour tokens, paper, the ornament in each slot (manual.css draws the plain rule when a slot is empty),
 * page furniture and box style.
 */
export function themeCss(t: Theme, base: string) {
  const c = palette(t.colors);
  const strip = t.boxes.headers === "accent" ? c.accent : c.dark;
  const onStrip = t.boxes.headers === "accent" ? c.onAccent : c.onDark;
  const out: string[] = [];

  out.push(fontFaces(Object.values(t.fonts), base));
  out.push(`:root {
  --accent: ${c.accent}; --red: ${c.accent}; --on-accent: ${c.onAccent};
  --ink: ${c.ink}; --paper: ${c.paper}; --box: ${c.box}; --box-2: ${c.card};
  --dark: ${c.dark}; --on-dark: ${c.onDark}; --on-dark-soft: ${c.onDarkSoft}; --on-dark-muted: ${c.onDarkMuted}; --dark-line: ${c.darkLine};
  --strip: ${strip}; --on-strip: ${onStrip};
  --grey: ${c.muted}; --line: ${c.line}; --line-soft: ${c.lineSoft};
  --ff-display: ${fontStack(t.fonts.display)}; --ff-body: ${fontStack(t.fonts.body)}; --ff-ui: ${fontStack(t.fonts.body)}; --ff-logo: ${fontStack(t.fonts.logo)}; --ts: ${TEXT_SCALE[t.sizes.text]}; --hs: ${HEADING_SCALE[t.sizes.headings]};
  --ff-initial: ${fontStack(t.fonts.initial)};
}`);

  // Drop cap: its capital's top level with the first line's capitals (set in caps at .9em) and its foot on the
  // baseline of line 2 or 3, worked out from both fonts' metrics. The float's box ends just under that baseline,
  // so exactly those lines are indented. All in em, so it follows the text size.
  {
    const f = fontById(t.fonts.initial), b = fontById(t.fonts.body);
    const im = f.metrics ?? { asc: 0.95, desc: 0.3, cap: 0.7 }, bm = b.metrics ?? { asc: 0.95, desc: 0.25, cap: 0.66 };
    const L = 1.36, n = t.page.dropcapLines, gap = 0.2;
    const base1 = (L - bm.asc - bm.desc) / 2 + bm.asc, baseN = base1 + (n - 1) * L, capTop = base1 - 0.9 * bm.cap;
    const size = (baseN - capTop) / im.cap;
    const lh = (2 * gap) / size + im.asc - im.desc;
    const inBox = (size * lh - (im.asc + im.desc) * size) / 2 + im.asc * size;
    const top = (baseN - inBox) / size;
    const r = (x: number) => +x.toFixed(3);
    const weight = Math.max(...f.faces.filter((x) => !x.endsWith("i")).map(Number));
    out.push(`.dropcap { font-family: var(--ff-initial); font-weight: ${weight}; font-size: ${r(size)}em; line-height: ${r(lh)}; margin-top: ${r(top)}em; }`);
  }

  // Paper and grain.
  // Paper texture: four aged-paper spreads (mottle, worn edges, foxing, water stains), each made as one sheet and cut
  // in half, so the left and right page of a printed spread match. The page script gives each spread one of them
  // (mirrored as a whole on later rounds). Multiplied over the paper colour.
  const mat = t.colors.material;
  const tex = mat === "paper" ? t.colors.texture : "none";
  const surface = (bg: string) => `.pagedjs_sheet::before { content: ""; position: absolute; inset: 0; pointer-events: none; mix-blend-mode: multiply; background: ${bg}; }`;
  if (mat !== "paper") out.push(surface(surfaceOf(mat, kindOf(mat, t.colors.kind), `${base}/manual-assets/textures`, c.ink, "mm")));
  if (tex === "mottled" || tex === "speckled" || tex === "linen")
    out.push(
      `.pagedjs_sheet::before { content: ""; position: absolute; inset: 0; pointer-events: none; mix-blend-mode: multiply; background: url(${base}/manual-assets/textures/${tex}.svg) 0 0 / ${tex === "mottled" ? "100% 100%" : tex === "speckled" ? "60mm 60mm" : "24mm 24mm"} ${tex === "mottled" ? "no-repeat" : "repeat"}; }`,
    );
  if (tex === "aged")
    out.push(
      `.pagedjs_sheet[data-paper]::before { content: ""; position: absolute; inset: 0; pointer-events: none; mix-blend-mode: multiply; background: center / 100% 100% no-repeat; }`,
      ...[1, 2, 3, 4].flatMap((n) => ["l", "r"].map((side) => `.pagedjs_sheet[data-paper="${n}${side}"]::before { background-image: url(${base}/manual-assets/textures/paper-${n}${side}.jpg); }`)),
      `.pagedjs_sheet[data-flip]::before { transform: scaleX(-1); }`,
    );

  if (!t.brand.badge) out.push(`.tp-badge { display: none; }`);

  // Front and back of the book.
  const pg = t.page;
  if (pg.coverTitle === "top") out.push(`.tp-main { margin-top: 14mm; margin-bottom: auto; }`);
  if (!pg.coverFacts) out.push(`.tp-facts { display: none; }`);
  if (!pg.coverBrand) out.push(`.tp-top { visibility: hidden; }`);
  if (pg.leaders === "line") out.push(`.toc a::before { border-bottom: 0.5pt solid color-mix(in srgb, var(--ink) 30%, transparent) !important; }`);
  if (pg.leaders === "none") out.push(`.toc a::before { border-bottom: 0 !important; }`);
  if (!pg.signOff) out.push(`.colophon { display: none; }`);

  // Lines, place by place. Each component uses one of the theme's three lines (Major, Minor, Hairline) or none.
  // Every line is drawn whole at its real width, so shaped and hand-drawn rules keep their look.
  // preserveAspectRatio none: Safari rounds the box a hair off the drawing's shape and would otherwise shrink the line
  // and centre it, leaving a gap at the start.
  const P = t.parts;
  const head = mixHex(c.accent, "#1c0b06", 0.42);
  const ink = (k: RoleLine["colour"]) => (k === "accent" ? c.accent : k === "head" ? head : k === "ink" ? c.ink : mixHex(head, c.paper, 0.45));
  /** One of the three lines, w mm long: its picture and its height in mm (the weight makes it taller, so thicker). */
  const line = (role: LineRole, w: number, seed: number) => {
    const L = t.lines[role];
    const lk = LINE_LOOKS.find((x) => x.id === L.look) ?? LINE_LOOKS[0];
    const h = +(4.6 * ROLE_WEIGHT[L.weight]).toFixed(2);
    const svg = handRuleSvg({ line: lk.line, ends: "none", mark: "none" }, ink(L.colour), c.paper, w, { hand: lk.hand, worn: t.ornaments.worn, seed });
    return { url: svgUrl(svg.replace("<svg ", `<svg width='${w}mm' height='${h}mm' preserveAspectRatio='none' `)), h };
  };
  const bg = (role: LineRole, w: number, seed: number, at = "left center") => {
    const l = line(role, w, seed);
    return `${l.url} ${at} / ${w}mm ${l.h}mm no-repeat`;
  };
  const isRole = (u: string): u is LineRole => u === "major" || u === "minor" || u === "hairline";

  // Cover: after the series name (fixed width, never stretched) and above the facts.
  if (isRole(P.cover)) {
    const l = line(P.cover, 100, 7);
    out.push(`.tp-series::after { flex: none; width: 100mm; height: ${l.h}mm; background: ${l.url} left center / 100mm ${l.h}mm no-repeat; }`);
    out.push(`.tp-facts::before { content: ""; position: absolute; left: 0; top: -7mm; width: 100mm; height: ${l.h}mm; background: ${bg(P.cover, 100, 9)}; }`);
  } else out.push(`.tp-series::after { display: none; }`);

  // Chapter titles (full measure) and Contents; scene titles have their own setting. No plain CSS rule underneath.
  out.push(`:root { --chapter-rule: 0 solid transparent; --plain-rule: 0; }`, `.imprint h1::after, h1.tp-title::after { display: none; }`);
  out.push(`h1, h2.toc-title { position: relative; }`);
  const after = (sel: string) => sel.split(",").map((x) => `${x.trim()}::after`).join(", ");
  const titleLine = (sel: string, u: Use, w: number, seed: number) =>
    isRole(u)
      ? `${after(sel)} { content: ""; position: absolute; left: 0; right: 0; bottom: ${(-line(u, w, seed).h / 2 + 1.5).toFixed(2)}mm; height: ${line(u, w, seed).h}mm; pointer-events: none; background: ${bg(u, w, seed)}; }`
      : `${after(sel)} { display: none !important; }`;
  out.push(titleLine(".ch-body h1", P.chapterTitle, 84, 5));
  out.push(titleLine(".ch-head > h1.ch-title, h2.toc-title", P.chapterTitle, 173, 3));
  out.push(titleLine(".scene .ch-head > h1.ch-title", P.sceneTitle, 173, 4));
  if (isRole(P.sceneTitle)) out.push(`.scene .scene-info { border-top: 0 !important; }`);

  // Section titles and small headings (one column wide).
  out.push(`.ch-body h2 { border-bottom: 0 !important; position: relative; }`);
  if (isRole(P.sectionTitle)) out.push(titleLine(".ch-body h2", P.sectionTitle, 84, 21).replace(/bottom: [^;]+;/, `bottom: ${(-line(P.sectionTitle, 84, 21).h / 2).toFixed(2)}mm;`));
  if (isRole(P.smallHeading)) out.push(`.ch-body h3 { position: relative; padding-bottom: 1.2mm; } ${titleLine(".ch-body h3", P.smallHeading, 84, 23).replace(/bottom: [^;]+;/, `bottom: ${(-line(P.smallHeading, 84, 23).h / 2).toFixed(2)}mm;`)}`);

  // Dividers (a --- line between entries): the pen line with a hook, one of the lines, or space only.
  const dv = P.divider;
  if (dv === "none") out.push(`.ch-body hr { background: none !important; -webkit-mask: none !important; mask: none !important; }`);
  if (isRole(dv)) out.push(`.ch-body hr { -webkit-mask: none !important; mask: none !important; height: ${line(dv, 84, 13).h}mm !important; background: ${bg(dv, 84, 13)} !important; }`);

  // Table rows: stripes, banded, a line under each row, or nothing. Quick stats and the scene list follow tables, or have their own.
  const rows = (tbl: string, v: string) => {
    const r = (x: string) => tbl.split(",").map((t) => `${t.trim()} ${x}`).join(", ");
    // Banded: the stripes, and a faint wash of the same colour on the rows between, so the table reads as one panel.
    if (v === "banded") return `${r("tbody tr:nth-child(odd) td")} { background: color-mix(in srgb, var(--box) 70%, #e9d9a8) !important; } ${r("tbody tr:nth-child(even) td")} { background: color-mix(in srgb, color-mix(in srgb, var(--box) 70%, #e9d9a8) 38%, transparent) !important; } ${r("thead tr")}, ${r("tbody tr")} { background: none; }`;
    if (v === "stripes") return `${r("tbody tr:nth-child(odd) td")} { background: color-mix(in srgb, var(--box) 70%, #e9d9a8) !important; } ${r("thead tr")}, ${r("tbody tr")} { background: none; }`;
    let css = `${r("tbody tr td")}, ${r("tbody tr:nth-child(odd) td")}, ${r("tbody tr:nth-child(even) td")} { background: none !important; } ${r("thead tr")}, ${r("tbody tr")} { background: none; }`;
    if (isRole(v)) {
      const l = line(v, 84, 31);
      css += ` ${r("thead tr")}, ${r("tbody tr")} { background: ${l.url} left bottom / 100% ${l.h}mm no-repeat; } ${r("thead th")}, ${r("tbody td")} { padding-bottom: ${(1 + l.h / 3).toFixed(2)}mm !important; }`;
    }
    return css;
  };
  if (P.tableRows !== "stripes") out.push(rows("table", P.tableRows));
  if (P.quickRows !== "same") out.push(rows(".quickstats table", P.quickRows));
  if (P.listRows !== "same") out.push(rows("table.evening", P.listRows));
  if (isRole(P.image)) {
    const l = line(P.image, 84, 37);
    out.push(`figure.fig figcaption { padding-bottom: ${(l.h * 0.6).toFixed(2)}mm; background: ${l.url} left bottom / 100% ${l.h}mm no-repeat; }`);
  }

  // Scene facts row: its two thin rules, one of the lines above and below, or none.
  if (P.sceneFacts !== "rules") {
    out.push(`.scene-info { border-top: 0 !important; border-bottom: 0 !important; }`);
    if (isRole(P.sceneFacts)) {
      const l = line(P.sceneFacts, 173, 33);
      const top = isRole(P.sceneTitle) ? "" : `${l.url} left top / 100% ${l.h}mm no-repeat, `;
      out.push(`.scene-info { background: ${top}${l.url} left bottom / 100% ${l.h}mm no-repeat !important; padding: ${(l.h / 4).toFixed(2)}mm 0 !important; }`);
    }
  }

  // Stat blocks: the bars between their parts, and the panel behind them.
  if (P.statBars === "tapered")
    out.push(`.statblock .sb-rule { border-top: 0 !important; height: 0.7mm !important; margin: 1.8mm 0 !important; background: var(--head) !important; clip-path: polygon(0 50%, 3% 0, 97% 0, 100% 50%, 97% 100%, 3% 100%); }`);
  else if (isRole(P.statBars)) {
    const l = line(P.statBars, 84, 35);
    out.push(`.statblock .sb-rule { border-top: 0 !important; height: ${l.h}mm !important; margin: 0.6mm 0 !important; background: ${l.url} left center / 100% ${l.h}mm no-repeat !important; }`);
  } else out.push(`.statblock .sb-rule { border-top: 0 !important; height: 0 !important; background: none !important; }`);
  if (P.statFill === "none") out.push(`.statblock { background: none !important; padding-left: 0 !important; padding-right: 0 !important; }`);

  // Cards: a line above each NPC, place, item or spell.
  const CARD_SEL: Record<CardId, string> = { npc: ".npc", location: ".location", item: ".item:not(.spell)", spell: ".item.spell", map: ".map-card" };
  const BOX_SEL: Record<BoxId, string> = { readAloud: ".read-aloud", tip: ".tip", sidebar: ".sidebar:not(.rule-box)", ruleBox: ".sidebar.rule-box", secrets: ".secrets", rewards: ".rewards", cue: ".cue", scale: ".scale", handout: ".handout" };

  // Surfaces: every box, card and the stat block sits on Panel, Frame, Quiet, or nothing. Set before the lines,
  // so a line drawn on a box (as a background image) wins over the surface's grain.
  const SURF_SEL: Record<SurfaceTarget, string> = { ...BOX_SEL, ...CARD_SEL, statblock: ".statblock" };
  for (const id of SURFACE_TARGETS) {
    const u = P.surface[id];
    const sel = SURF_SEL[id];
    if (u === "none") {
      out.push(`${sel} { background: none !important; box-shadow: none !important; border: 0 !important; border-radius: 0 !important; padding-left: 0 !important; padding-right: 0 !important; }`);
      continue;
    }
    const S = t.surfaces[u];
    const tint = (BOX_IDS as string[]).includes(id) ? P.tint[id as BoxId] : "theme";
    const tone = tint === "theme" ? c.box : TINT_HEX[tint];
    const fill = S.fill === "none" ? "transparent" : S.fill === "faint" ? mixHex(tone, c.paper, 0.55) : S.fill === "light" ? tone : mixHex(tone, c.ink, 0.1);
    const border = S.border === "thin" ? `inset 0 0 0 0.5pt ${c.line}` : S.border === "regular" ? `inset 0 0 0 1pt ${c.line}` : "none";
    const grainImg = S.grain && S.fill !== "none" ? `background-image: url(${base}/manual-assets/textures/grain.svg) !important; background-size: 40mm 40mm !important; background-repeat: repeat !important;` : "background-image: none !important;";
    const boxed = S.fill !== "none" || S.border !== "none";
    out.push(
      `${sel} { background-color: ${fill} !important; ${grainImg} box-shadow: ${border} !important; border: ${S.border === "dashed" ? `0.7pt dashed ${c.line}` : "0"} !important; border-radius: ${S.corners === "rounded" ? "1.6mm" : "0"} !important;${boxed ? " padding-left: 3.6mm !important; padding-right: 3.6mm !important;" : " padding-left: 0 !important; padding-right: 0 !important;"} }`,
    );
    // On a filled surface, stripes vanish into the fill: rows get a thin line between them instead, and the box
    // gets even padding all round.
    if (S.fill !== "none" && id !== "statblock") {
      out.push(`${sel} { padding-top: 2.6mm !important; padding-bottom: 2.6mm !important; } ${sel} > .sc-row, ${sel} > .sc-row:nth-child(n), ${sel} tbody tr, ${sel} tbody tr:nth-child(n) td { background: none !important; } ${sel} > .sc-row { padding-left: 0 !important; padding-right: 0 !important; border-top: 0.5pt solid ${c.line}; } ${sel} > .sc-row:nth-child(2) { border-top: 0; } ${sel} tbody td { border-top: 0.5pt solid ${c.line} !important; } ${sel} > .box-label { margin-bottom: 1mm !important; }`);
    }
  }
  // Reference chapters let a stat block or spell run on into the next column. On a panel or frame that leaves
  // pieces of a box scattered over columns and pages (and Safari breaks them in other places than Chrome), so
  // a stat block or spell on a surface stays whole and moves on as one.
  for (const [id, s] of [["statblock", ".chapter:not(.scene) .statblock"], ["spell", ".chapter:not(.scene) .item.spell"]] as const) {
    const u = P.surface[id];
    if (u !== "none" && (t.surfaces[u].fill !== "none" || t.surfaces[u].border !== "none")) out.push(`${s} { break-inside: avoid !important; }`);
  }
  for (const id of CARD_IDS) {
    const u = P.card[id];
    if (!isRole(u)) continue;
    const l = line(u, 84, 41);
    // Entries (people, places, items, spells): a line only between two of the same kind in a row, like the DMG.
    // The first one after a heading or text stands on its own. Battle maps keep a line above each.
    if (id !== "map") {
      const s = CARD_SEL[id];
      out.push(`${s}.after-same { background-image: ${l.url} !important; background-position: left top !important; background-size: 100% ${l.h}mm !important; background-repeat: no-repeat !important; padding-top: ${(l.h + 1.6).toFixed(2)}mm !important; margin-top: 2.4mm !important; }`);
      continue;
    }
    out.push(`${CARD_SEL[id]} { background-image: ${l.url} !important; background-position: left top !important; background-size: 100% ${l.h}mm !important; background-repeat: no-repeat !important; padding-top: ${(l.h + 0.8).toFixed(2)}mm !important; }`);
  }

  // Icons, block by block. The stylesheet hides them all; a block that has its icon on gets it back.
  const ICON_SEL: Record<IconTarget, [string, string]> = {
    statblock: [".statblock .sb-head .gi", "block"],
    item: [".item:not(.spell) > p.box-label .ico", "inline-block"],
    spell: [".item.spell > p.box-label .ico", "inline-block"],
    quickstats: [".quickstats .box-label .ico", "inline-block"],
    scale: [".scale .box-label .ico", "inline-block"],
    tip: [".tip > .ico", "block"],
    cue: [".cue > .ico", "block"],
    ruleBox: [".rule-box > .ico", "block"],
    secrets: [".secrets > .ico", "block"],
    rewards: [".rewards > .ico", "block"],
    handout: [".handout > .ico", "block"],
  };
  const ICON_VAR = { accent: "var(--accent)", head: "var(--head)", ink: "var(--ink)", faded: "var(--grey)" } as const;
  for (const k of ICON_TARGETS) {
    const [sel, disp] = ICON_SEL[k];
    // Also under .ch-body: manual.css hides every icon in a chapter with ".ch-body .ico:not(.gi)", which outranks "html body .cue > .ico".
    out.push(`html body ${sel}, html body .ch-body ${sel} { display: ${t.parts.icon[k] ? disp : "none"} !important; color: ${ICON_VAR[t.parts.iconColour[k]]} !important; }`);
    if (!t.parts.icon[k] || t.parts.iconPlace[k] !== "right") continue;
    if (k === "statblock") out.push(`html body .statblock .sb-head .gi { order: 2 !important; margin-left: auto !important; }`);
    else out.push(`html body ${sel}, html body .ch-body ${sel} { float: right !important; width: 7mm !important; height: 7mm !important; margin: 0 0 1mm 2mm !important; vertical-align: 0 !important; }`);
  }
  for (const k of ["tip", "cue", "ruleBox", "secrets", "rewards", "handout"] as const) {
    const box = ICON_SEL[k][0].replace(" > .ico", "");
    if (t.parts.icon[k]) out.push(`html body ${box} { display: flex !important; gap: 2.4mm; align-items: flex-start; } html body ${box} > .ico { flex: none; width: 4.2mm; height: 4.2mm; color: var(--red); margin-top: .3mm; } html body ${box} > .box-body { flex: 1; min-width: 0; }`);
  }

  // Last page: above the name.
  if (isRole(P.lastPage)) out.push(`.colophon { background: ${bg(P.lastPage, 70, 11, "center top")}; }`);

  // Boxes: every box follows "All boxes" (fill and the rules above and below it), unless it has its own.
  // Boxes without rules of their own (read-aloud, cue, scaling, handout): a line above and below when set.
  for (const id of BOX_IDS.filter((b) => !RULED_BOXES.includes(b))) {
    const own = P.box[id].line;
    if (own === "same" || own === "arrows") continue;
    const sel = BOX_SEL[id];
    if (isRole(own)) {
      const l = line(own, 84, 17);
      out.push(`${sel} { background-image: ${l.url}, ${l.url} !important; background-position: left top, left bottom !important; background-size: 100% ${l.h}mm, 100% ${l.h}mm !important; background-repeat: no-repeat !important; padding-top: ${(l.h * 0.7 + 1).toFixed(2)}mm !important; padding-bottom: ${(l.h * 0.7 + 1).toFixed(2)}mm !important; }`);
    }
  }
  for (const id of RULED_BOXES) {
    const own = P.box[id].line;
    const r = own === "same" ? t.boxes.rules : own;
    if (r === "arrows") continue;
    const sel = BOX_SEL[id];
    const both = `${sel}::before, ${sel}::after`;
    if (r === "none") out.push(`${both} { display: none !important; }`);
    else if (r === "folded") {
      // A line in the accent colour as wide as the box, with a small tab a little in from each end that points out
      // of the box (up at the top, down at the bottom), like the bookmark ribbons on a rulebook sidebar. The tabs sit in a
      // clear band above and below the fill (see the edge bands below), so they stay inside the box.
      const ink = mixHex(c.accent, "#1c0b06", 0.25);
      const o = FOLD.tab, lh = FOLD.line, fh = FOLD.band, i = FOLD.inset;
      const tri = (dir: string, first: boolean) => `linear-gradient(${dir}, ${first ? ink : "transparent"} 50%, ${first ? "transparent" : ink} 50%)`;
      out.push(`${both} { display: block !important; clip-path: none !important; -webkit-mask: none !important; mask: none !important; left: 0 !important; right: 0 !important; height: ${fh + lh}mm !important; background-color: transparent !important; background-repeat: no-repeat !important; background-size: 100% ${lh}mm, ${o}mm ${fh}mm, ${o}mm ${fh}mm !important; }
${sel}::before { top: -${fh}mm !important; background-image: linear-gradient(${ink}, ${ink}), ${tri("to bottom right", false)}, ${tri("to top right", true)} !important; background-position: 0 100%, ${i}mm 0, calc(100% - ${i}mm) 0 !important; }
${sel}::after { bottom: -${fh}mm !important; background-image: linear-gradient(${ink}, ${ink}), ${tri("to top right", false)}, ${tri("to bottom right", true)} !important; background-position: 0 0, ${i}mm 100%, calc(100% - ${i}mm) 100% !important; }`);
    }
    else if (isRole(r)) {
      const l = line(r, 84, 13);
      out.push(`${both} { display: block !important; clip-path: none !important; -webkit-mask: none !important; mask: none !important; left: 0 !important; right: 0 !important; height: ${l.h}mm !important; background: ${l.url} center / 100% 100% no-repeat !important; }
${sel}::before { top: 0 !important; } ${sel}::after { bottom: 0 !important; }`);
    }
  }

  // A box with lines above and below: the lines are its top and bottom edge, so a surface border keeps only
  // its sides (a dashed or thin frame under a line looks like a double, messy edge).
  for (const id of BOX_IDS) {
    const u = P.surface[id];
    if (u === "none") continue;
    const S = t.surfaces[u];
    if (S.border === "none") continue;
    const own = P.box[id].line;
    const ruled = RULED_BOXES.includes(id) ? (own === "same" ? t.boxes.rules : own) !== "none" : isRole(own);
    if (!ruled) continue;
    const sel = BOX_SEL[id];
    if (S.border === "dashed") out.push(`${sel} { border-top: 0 !important; border-bottom: 0 !important; }`);
    else {
      const w = S.border === "thin" ? "0.5pt" : "1pt";
      out.push(`${sel} { box-shadow: inset ${w} 0 0 0 ${c.line}, inset -${w} 0 0 0 ${c.line} !important; }`);
    }
  }
  // A ruled box's lines sit on its top and bottom edge, centred on the edge of the fill (half over the page, half
  // over the fill). They must stay inside the box (see manual.css), so the box gets a clear band of half a line
  // above and below, the fill starts after it, and the line straddles the two.
  for (const id of RULED_BOXES) {
    const own = P.box[id].line;
    const r = own === "same" ? t.boxes.rules : own;
    const half = r === "arrows" ? 0.8 : r === "folded" ? FOLD.band : isRole(r) ? line(r, 84, 13).h / 2 : 0;
    if (!half) continue;
    const sel = BOX_SEL[id];
    out.push(`${sel} { border-top: ${half}mm solid transparent !important; border-bottom: ${half}mm solid transparent !important; background-clip: padding-box !important; }`);
    if (r !== "folded") out.push(`${sel}::before { top: -${half}mm !important; } ${sel}::after { bottom: -${half}mm !important; }`);
  }

  // Read-aloud: a label in the box-label style, or a small speaking-head icon (never both), or an accent edge.
  const raLabel = `content: "Read aloud"; display: block; font: normal 600 calc(10.5pt * var(--ts, 1))/1.1 var(--ff-body); font-variant: small-caps; letter-spacing: .04em; color: var(--head); margin-bottom: 1.2mm;`;
  if (t.boxes.readAloud === "label") out.push(`.read-aloud::before { ${raLabel} }`);
  if (t.boxes.readAloud === "edge")
    out.push(`.read-aloud { background: none !important; border-left: 0.9mm solid var(--accent) !important; padding: 0.4mm 0 0.6mm 3.6mm !important; border-radius: 0 !important; } .read-aloud::before { ${raLabel} }`);
  if (t.boxes.readAloud === "icon")
    out.push(`.read-aloud { position: relative; padding-left: 10.5mm !important; } .read-aloud::before { content: ""; position: absolute; left: 3.4mm; top: 2.8mm; width: 4.6mm; height: 4.6mm; background: var(--head); -webkit-mask: ${SPEECH} center / contain no-repeat; mask: ${SPEECH} center / contain no-repeat; }`);

  // Soundtrack cue: a grey italic aside (default), the track on its own line, or a run-in line. A cue naming the
  // scene's own track (.same-track) leaves the track out.
  out.push(`.cue.same-track .cue-track { display: none; }`);
  if (t.boxes.cue === "aside")
    out.push(`.cue { font-style: italic !important; color: color-mix(in srgb, var(--ink) 64%, transparent) !important; } .cue strong { font-weight: inherit !important; } .cue .box-body > p.box-label { font: inherit !important; font-variant: normal !important; letter-spacing: 0 !important; color: inherit !important; } .cue.same-track .box-body > p.box-label { display: none !important; }`);
  if (t.boxes.cue === "line")
    out.push(`.cue .box-body > p { display: block !important; } .cue .box-body > p.box-label { margin: 0 0 .6mm !important; } .cue .box-body > p.box-label::after { content: none !important; }`);

  // Scene diagram: the cards, and the arrows between them.
  if (t.boxes.diagram === "filled") out.push(`.scene-flow .sf-card { border-color: transparent; background: var(--box); }`);
  if (t.boxes.diagram === "ruled") out.push(`.scene-flow .sf-card { border-width: .6pt 0; border-color: var(--head-line); background: var(--paper, #fff); border-radius: 0 !important; }`);
  if (t.boxes.diagram === "outlined") out.push(`.scene-flow .sf-card { border-color: var(--head-line); }`);
  if (t.boxes.diagram === "edge") out.push(`.scene-flow .sf-card { border-width: 0 0 0 0.9mm; border-color: var(--accent); background: var(--box); }`);
  if (t.boxes.arrows === "square") out.push(`.scene-flow .sf-c { display: none; } .scene-flow .sf-s { display: inline; }`);
  return out.join("\n");
}
