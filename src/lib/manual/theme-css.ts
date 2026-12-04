import { ORNAMENT_GROUPS, kindOf, mixHex, palette, type Material, type Theme } from "./themes";
import { fontById, fontFaces, fontStack } from "./fonts";
import { handRuleSvg, svgUrl, taper, type LineStyle, type OrnamentSlot } from "./ornaments";

/** Lucide "speech" (a speaking head), the read-aloud icon. */
const SPEECH = svgUrl(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'><path d='M8.8 20v-4.1l1.9.2a2.3 2.3 0 0 0 2.164-2.1V8.3A5.37 5.37 0 0 0 2 8.25c0 2.8.656 3.054 1 4.55a5.77 5.77 0 0 1 .029 2.758L2 20'/><path d='M19.8 17.8a7.5 7.5 0 0 0 .003-10.603'/><path d='M17 15a3.5 3.5 0 0 0-.025-4.975'/></svg>`);

export { mixHex, luminance, contrast } from "./themes";

/**
 * The surface of a material and type as a CSS background, multiplied over the page colour. Sizes are in mm on the
 * pages; the Themes page shows the same at a small scale in px (1 mm = 2 px).
 */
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
  const st: LineStyle = { line: t.ornaments.line, ends: t.ornaments.ends, mark: t.ornaments.mark };
  const off = new Set(ORNAMENT_GROUPS.filter((g) => t.ornaments.off.includes(g.id)).flatMap((g) => g.slots));
  const has = (slot: OrnamentSlot) => (slot === "statRule" || st.line !== "none") && !off.has(slot);
  const strip = t.boxes.headers === "accent" ? c.accent : c.dark;
  const onStrip = t.boxes.headers === "accent" ? c.onAccent : c.onDark;
  const grain = t.colors.grain ? `url(${base}/manual-assets/textures/grain.svg)` : "";
  const out: string[] = [];

  out.push(fontFaces(Object.values(t.fonts), base));
  out.push(`:root {
  --accent: ${c.accent}; --red: ${c.accent}; --on-accent: ${c.onAccent};
  --ink: ${c.ink}; --paper: ${c.paper}; --box: ${c.box}; --box-2: ${c.card};
  --dark: ${c.dark}; --on-dark: ${c.onDark}; --on-dark-soft: ${c.onDarkSoft}; --on-dark-muted: ${c.onDarkMuted}; --dark-line: ${c.darkLine};
  --strip: ${strip}; --on-strip: ${onStrip};
  --grey: ${c.muted}; --line: ${c.line}; --line-soft: ${c.lineSoft};
  --ff-display: ${fontStack(t.fonts.display)}; --ff-body: ${fontStack(t.fonts.body)}; --ff-ui: ${fontStack(t.fonts.body)}; --ff-logo: ${fontStack(t.fonts.logo)};
  --ff-initial: ${fontStack(t.fonts.initial)};
}`);

  // Drop cap in the theme's initial font, sized per font so it spans exactly three lines (Safari keeps its raised initial).
  {
    const f = fontById(t.fonts.initial), m = f.initial ?? { size: 4.6, lh: 0.72, top: 1 };
    const weight = Math.max(...f.faces.filter((x) => !x.endsWith("i")).map(Number));
    out.push(
      `.dropcap { font-family: var(--ff-initial); font-weight: ${weight}; }`,
      `@supports not (-webkit-initial-letter: 3) { .dropcap { font-size: ${m.size}em; line-height: ${m.lh}; margin-top: ${m.top}mm; } }`,
    );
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
  if (grain) out.push(`.read-aloud, .map-card, .handout, .item, .statblock, .secrets, .rewards, .cue, .sidebar, .tip { background-image: ${grain}; background-size: 40mm 40mm; }`);

  if (!t.brand.badge) out.push(`.tp-badge { display: none; }`);

  // Front and back of the book.
  const pg = t.page;
  if (pg.coverTitle === "top") out.push(`.tp-main { margin-top: 14mm; margin-bottom: auto; }`);
  if (!pg.coverFacts) out.push(`.tp-facts { display: none; }`);
  if (!pg.coverBrand) out.push(`.tp-top { visibility: hidden; }`);
  if (pg.leaders === "line") out.push(`.toc a::before { border-bottom: 0.5pt solid color-mix(in srgb, var(--ink) 30%, transparent) !important; }`);
  if (pg.leaders === "none") out.push(`.toc a::before { border-bottom: 0 !important; }`);
  if (!pg.signOff) out.push(`.colophon { display: none; }`);

  // Lines, place by place. Every one is drawn whole at its real width, so shaped and hand-drawn rules keep their look.
  // preserveAspectRatio none: Safari rounds the box a hair off the drawing's shape and would otherwise shrink the line
  // and centre it, leaving a gap at the start.
  const rule = (w: number, seed: number) => svgUrl(handRuleSvg(st, c.accent, c.paper, w, { hand: t.ornaments.hand, worn: t.ornaments.worn, seed }).replace("<svg ", `<svg width='${w}mm' height='4.6mm' preserveAspectRatio='none' `));
  // Cover: the line after the series name is drawn at a fixed width (never stretched), and is gone when the switch is off.
  if (has("coverSeries")) out.push(`.tp-series::after { flex: none; width: 100mm; height: 4.6mm; background: ${rule(100, 7)} left center / 100mm 4.6mm no-repeat; }`);
  else out.push(`.tp-series::after { display: none; }`);
  if (has("coverRule")) out.push(`.tp-facts::before { content: ""; position: absolute; left: 0; top: -7mm; width: 100mm; height: 4.6mm; background: ${rule(100, 9)} left center / 100mm 4.6mm no-repeat; }`);
  if (has("chapterRule")) {
    out.push(`:root { --chapter-rule: 0 solid transparent; --plain-rule: 0; }`);
    // Full measure for chapter titles and Contents, one column otherwise.
    out.push(`h1, h2.toc-title { position: relative; } h1::after, h2.toc-title::after { content: ""; position: absolute; left: 0; right: 0; bottom: -0.8mm; height: 4.6mm; pointer-events: none; background: ${rule(84, 5)} left center / 84mm 4.6mm no-repeat; }`);
    out.push(`.ch-head > h1.ch-title::after, h2.toc-title::after { background: ${rule(173, 3)} left center / 173mm 4.6mm no-repeat; }`);
    // Scene titles: the line replaces the facts row's top rule, or they keep only that rule.
    out.push(`.imprint h1::after, h1.tp-title::after { display: none; }`);
    if (t.ornaments.sceneLine) out.push(`.scene .scene-info { border-top: 0 !important; }`);
    else out.push(`.scene .ch-head > h1.ch-title::after { display: none; }`);
  }
  // Dividers (a --- line between entries).
  const dv = t.ornaments.divider;
  if (dv === "space") out.push(`.ch-body hr { background: none !important; -webkit-mask: none !important; mask: none !important; }`);
  if (dv === "plain") out.push(`.ch-body hr { -webkit-mask: none !important; mask: none !important; height: 0.5pt !important; margin: 5mm 0 3.5mm !important; }`);
  if (dv === "line") out.push(`.ch-body hr { -webkit-mask: none !important; mask: none !important; height: 4.6mm !important; margin: 3mm 0 1.5mm !important; background: ${rule(84, 13)} left center / 84mm 4.6mm no-repeat !important; }`);
  // Boxes are fill only (2024 DMG lesson): no read-aloud frame, no band on sidebars, no divider on tips.
  if (has("statRule")) out.push(`.statblock .sb-rule { border-top: 0; height: 0.9mm; background: ${svgUrl(taper(c.accent))} left center / 100% 100% no-repeat; }`);
  if (has("colophon")) out.push(`.colophon { background: ${svgUrl(handRuleSvg(st, mixHex(c.ink, c.box, 0.35), c.paper, 70, { hand: t.ornaments.hand, worn: t.ornaments.worn, seed: 11 }))} center top / 70mm 4.6mm no-repeat; }`);

  // Rules above and below tips, sidebars, secrets and rewards.
  const R = ".sidebar::before, .sidebar::after, .tip::before, .tip::after, .secrets::before, .secrets::after, .rewards::before, .rewards::after";
  if (t.boxes.rules === "none") out.push(`${R} { display: none !important; }`);
  else if (t.boxes.rules === "plain")
    out.push(`${R} { clip-path: none !important; left: 0 !important; right: 0 !important; height: 0.6pt !important; }
.sidebar::before, .tip::before, .secrets::before, .rewards::before { top: 0 !important; }
.sidebar::after, .tip::after, .secrets::after, .rewards::after { bottom: 0 !important; }`);
  else if (t.boxes.rules === "line") {
    const ls: LineStyle = st.line === "none" ? { line: "single", ends: "none", mark: "none" } : { ...st, ends: "none", mark: "none" };
    out.push(`${R} { clip-path: none !important; left: 0 !important; right: 0 !important; height: 3mm !important; background: ${svgUrl(handRuleSvg(ls, c.ink, c.paper, 84, { hand: t.ornaments.hand, worn: false, seed: 13 }).replace("<svg ", "<svg preserveAspectRatio='none' "))} center / 100% 100% no-repeat !important; }
.sidebar::before, .tip::before, .secrets::before, .rewards::before { top: -0.6mm !important; }
.sidebar::after, .tip::after, .secrets::after, .rewards::after { bottom: -0.6mm !important; }`);
  }

  // Boxes.
  if (t.boxes.style === "outlined") {
    out.push(`:root { --box: transparent; --box-2: transparent; }
.sidebar, .tip, .map-card, .item, .handout { box-shadow: inset 0 0 0 0.5pt var(--line); }
tbody tr:nth-child(even) td { background: color-mix(in srgb, var(--line-soft) 40%, transparent); }`);
  }
  if (t.boxes.corners === "rounded") {
    out.push(`.read-aloud, .sidebar, .tip, .map-card, .handout, .item, .statblock, .cue, .secrets, .opener-art.placeholder { border-radius: 1.6mm; }`, `.scene-flow .sf-card { border-radius: 1.2mm; }`);
  }

  // Read-aloud: a label in the box-label style, or a small speaking-head icon (never both), or an accent edge.
  const raLabel = `content: "Read aloud"; display: block; font: normal 600 10.5pt/1.1 var(--ff-body); font-variant: small-caps; letter-spacing: .04em; color: var(--head); margin-bottom: 1.2mm;`;
  if (t.boxes.readAloud === "label") out.push(`.read-aloud::before { ${raLabel} }`);
  if (t.boxes.readAloud === "edge")
    out.push(`.read-aloud { background: none !important; border-left: 0.9mm solid var(--accent) !important; padding: 0.4mm 0 0.6mm 3.6mm !important; border-radius: 0 !important; } .read-aloud::before { ${raLabel} }`);
  if (t.boxes.readAloud === "icon")
    out.push(`.read-aloud { position: relative; padding-left: 10.5mm !important; } .read-aloud::before { content: ""; position: absolute; left: 3.4mm; top: 2.8mm; width: 4.6mm; height: 4.6mm; background: var(--head); -webkit-mask: ${SPEECH} center / contain no-repeat; mask: ${SPEECH} center / contain no-repeat; }`);

  // Scene diagram: the cards, and the arrows between them.
  if (t.boxes.diagram === "filled") out.push(`.scene-flow .sf-card { border-color: transparent; background: var(--box); }`);
  if (t.boxes.diagram === "ruled") out.push(`.scene-flow .sf-card { border-width: .6pt 0; border-color: var(--head-line); background: var(--paper, #fff); border-radius: 0 !important; }`);
  if (t.boxes.diagram === "outlined") out.push(`.scene-flow .sf-card { border-color: var(--head-line); }`);
  if (t.boxes.diagram === "edge") out.push(`.scene-flow .sf-card { border-width: 0 0 0 0.9mm; border-color: var(--accent); background: var(--box); }`);
  if (t.boxes.arrows === "square") out.push(`.scene-flow .sf-c { display: none; } .scene-flow .sf-s { display: inline; }`);
  return out.join("\n");
}
