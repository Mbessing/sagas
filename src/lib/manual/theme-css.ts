import type { Theme } from "./themes";
import { fontFaces, fontStack } from "./fonts";
import { ORNAMENT_SETS, braid, frame, ringknot, ruleCenter, ruleDiamond, runes, svgUrl, taper, type OrnamentSlot } from "./ornaments";

/** Mix two #rrggbb colours: t = 0 gives a, 1 gives b. */
export function mixHex(a: string, b: string, t: number) {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [x, y] = [p(a), p(b)];
  return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, "0")).join("");
}

/** Relative luminance, for picking readable text on a colour. */
export function luminance(hex: string) {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
export const contrast = (a: string, b: string) => {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
};

const cssString = (s: string) => `"${s.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\n/g, " ")}"`;

/**
 * Everything about a manual's look that comes from its theme, as CSS that goes after manual.css:
 * fonts, colour tokens, paper, the ornament in each slot (manual.css draws the plain rule when a slot is empty),
 * page furniture and box style.
 */
export function themeCss(t: Theme, base: string) {
  const c = t.colors;
  const set = ORNAMENT_SETS.find((s) => s.id === t.ornaments.set) ?? ORNAMENT_SETS[0];
  const has = (slot: OrnamentSlot) => !!set.slots[slot] && !t.ornaments.off.includes(slot);
  const strip = t.boxes.headers === "accent" ? c.accent : c.dark;
  const onStrip = t.boxes.headers === "accent" ? c.onAccent : c.onDark;
  const grain = t.paper.grain ? `url(${base}/manual-assets/textures/grain.svg)` : "";
  const out: string[] = [];

  out.push(fontFaces(Object.values(t.fonts), base));
  out.push(`:root {
  --accent: ${c.accent}; --red: ${c.accent}; --on-accent: ${c.onAccent};
  --ink: ${c.ink}; --paper: ${c.paper}; --box: ${c.box}; --box-2: ${c.card};
  --dark: ${c.dark}; --on-dark: ${c.onDark}; --on-dark-soft: ${c.onDarkSoft}; --on-dark-muted: ${c.onDarkMuted}; --dark-line: ${c.darkLine};
  --strip: ${strip}; --on-strip: ${onStrip};
  --grey: ${c.muted}; --line: ${c.line}; --line-soft: ${c.lineSoft};
  --ff-display: ${fontStack(t.fonts.display)}; --ff-body: ${fontStack(t.fonts.body)}; --ff-ui: ${fontStack(t.fonts.ui)}; --ff-logo: ${fontStack(t.fonts.logo)};
}`);

  // Paper and grain.
  if (t.paper.texture) out.push(`.pagedjs_page .pagedjs_sheet { background-image: url(${base}/manual-assets/textures/paper.svg); background-size: 160mm 160mm; }`);
  if (grain) out.push(`.read-aloud, .location, .map-card, .handout, .item, .npc, .quickstats, .scene-info, .statblock, .secrets, .rewards, .cue, .sidebar { background-image: ${grain}; background-size: 40mm 40mm; }`);

  // Running head on left pages.
  const head = t.page.runningHead === "none" ? '""' : t.page.runningHead === "title" || !t.page.brand ? "string(manual-title)" : `${cssString(`${t.page.brand}  ·  `)} string(manual-title)`;
  out.push(`@page :left { @top-left { content: ${head}; } }`);
  if (!t.page.badge) out.push(`.tp-badge { display: none; }`);

  // Ornaments, slot by slot.
  if (has("pageHead")) {
    const u = svgUrl(braid(mixHex(c.line, c.ink, 0.17), c.paper, 0.4));
    for (const [side, left] of [["left", 17], ["right", 20]] as const)
      out.push(`@page :${side} { background-image: ${u}; background-repeat: no-repeat; background-size: 173mm 1.7mm; background-position: calc(${left}mm + var(--bleed)) calc(14.8mm + var(--bleed)); }`);
  }
  if (has("coverArt"))
    out.push(`@page cover { background-image: ${svgUrl(ringknot(mixHex(c.dark, c.paper, 0.125), c.dark))}; background-repeat: no-repeat; background-size: 190mm 190mm; background-position: calc(60mm + var(--bleed)) calc(-30mm + var(--bleed)); }`);
  if (has("coverSeries")) out.push(`.tp-series::after { height: 2.4mm; background: ${svgUrl(braid(c.accent, c.dark, 0.55))} 0 0 / auto 2.4mm repeat-x; }`);
  if (has("coverRule")) out.push(`.tp-facts::before { content: ""; position: absolute; left: 0; right: 0; top: -5mm; height: 3mm; background: ${svgUrl(ruleCenter(c.accent))} center / 100% 3mm no-repeat; }`);
  if (has("chapterRule")) {
    out.push(`:root { --chapter-rule: 0 solid transparent; }`);
    out.push(`h1, h2.toc-title { background: ${svgUrl(ruleDiamond(c.accent))} left bottom / 100% 3mm no-repeat; }`);
    out.push(`.chapter > h1:first-of-type, .toc-title { background-size: 100% 3.2mm; }`);
  }
  if (has("readAloud")) out.push(`.read-aloud { border: 2.6mm solid transparent; border-image: ${svgUrl(frame(c.accent))} 12 stretch; }`);
  if (has("boxBand")) {
    const band = (color: string, w: number) => svgUrl(braid(color, c.box, w));
    const bg = (u: string) => `background-image: ${u}${grain ? `, ${grain}` : ""}; background-repeat: no-repeat${grain ? ", repeat" : ""}; background-size: 100% 2.4mm${grain ? ", 40mm 40mm" : ""}; background-position: left 1.6mm${grain ? ", 0 0" : ""};`;
    out.push(`.sidebar { border-top: 0; padding-top: 5.4mm; ${bg(band(mixHex(c.ink, c.box, 0.1), 0.5))} }`);
    out.push(`.sidebar.rule-box { ${bg(band(c.accent, 0.55))} }`);
  }
  if (has("tipDivider")) out.push(`.tip { border-top: 0; padding-top: 4.6mm; background: ${svgUrl(runes(c.accent))} center top / 100% 3mm no-repeat; }`);
  if (has("statRule")) out.push(`.statblock .sb-rule { border-top: 0; height: 0.9mm; background: ${svgUrl(taper(c.accent))} left center / 100% 100% no-repeat; }`);
  if (has("colophon")) out.push(`.colophon { background: ${svgUrl(runes(mixHex(c.ink, c.box, 0.1)))} center top / 70mm 3mm no-repeat; }`);

  // Boxes.
  if (t.boxes.style === "outlined") {
    out.push(`:root { --box: transparent; --box-2: transparent; }
.sidebar, .location, .map-card, .npc, .item, .handout { box-shadow: inset 0 0 0 0.5pt var(--line); }
tbody tr:nth-child(even) td { background: color-mix(in srgb, var(--line-soft) 40%, transparent); }`);
  }
  if (t.boxes.corners === "rounded") {
    out.push(`.read-aloud, .sidebar, .location, .map-card, .handout, .item, .npc, .statblock, .cue, .scale, .secrets, .quickstats table, .opener-art.placeholder { border-radius: 1.6mm; }
.location { clip-path: none; }
.npc { overflow: hidden; }`);
  }
  return out.join("\n");
}
