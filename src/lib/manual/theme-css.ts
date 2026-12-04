import { ORNAMENT_GROUPS, mixHex, palette, type Theme } from "./themes";
import { fontFaces, fontStack } from "./fonts";
import { capSvg, frameSvg, handRuleSvg, lineSvg, svgUrl, taper, tileSvg, type LineStyle, type OrnamentSlot } from "./ornaments";

export { mixHex, luminance, contrast } from "./themes";

const cssString = (s: string) => `"${s.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\n/g, " ")}"`;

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
  --ff-display: ${fontStack(t.fonts.display)}; --ff-body: ${fontStack(t.fonts.body)}; --ff-ui: ${fontStack(t.fonts.ui)}; --ff-logo: ${fontStack(t.fonts.logo)};
}`);

  // Paper and grain.
  if (t.colors.texture) out.push(`.pagedjs_page .pagedjs_sheet { background-image: url(${base}/manual-assets/textures/paper.svg); background-size: 160mm 160mm; }`);
  if (grain) out.push(`.read-aloud, .location, .map-card, .handout, .item, .npc, .quickstats, .scene-info, .statblock, .secrets, .rewards, .cue, .sidebar { background-image: ${grain}; background-size: 40mm 40mm; }`);

  // Running head on left pages.
  const head = t.page.runningHead === "none" ? '""' : t.page.runningHead === "title" || !t.brand.name ? "string(manual-title)" : `${cssString(`${t.brand.name}  ·  `)} string(manual-title)`;
  out.push(`@page :left { @top-left { content: ${head}; } }`);
  if (!t.brand.badge) out.push(`.tp-badge { display: none; }`);

  // Ornaments, slot by slot.
  if (has("pageHead")) {
    const u = svgUrl(lineSvg({ ...st, mark: "none" }, mixHex(c.line, c.ink, 0.17), 173, { h: 1.7 }));
    for (const [side, left] of [["left", 17], ["right", 20]] as const)
      out.push(`@page :${side} { background-image: ${u}; background-repeat: no-repeat; background-size: 173mm 1.7mm; background-position: calc(${left}mm + var(--bleed)) calc(14.8mm + var(--bleed)); }`);
  }
  if (has("coverSeries")) out.push(`.tp-series::after { height: 2.4mm; background: ${svgUrl(tileSvg(st.line, c.accent))} 0 0 / auto 2.4mm repeat-x; }`);
  if (has("coverRule")) out.push(`.tp-facts::before { content: ""; position: absolute; left: 0; top: -6mm; width: 100mm; height: 3mm; background: ${svgUrl(lineSvg(st, c.accent, 100, { mark: "start" }))} left center / 100mm 3mm no-repeat; }`);
  if (has("chapterRule")) {
    // A repeating line under the title, the mark at its start and an end cap at its end (each on a patch of paper).
    // The mark is drawn half as tall again as the line, centred on it.
    const layers = (h: number) =>
      [
        st.mark !== "none" || st.ends !== "none"
          ? `${svgUrl(capSvg(st, c.accent, c.paper, "start", st.mark !== "none" ? 4.5 : 3))} left 0 bottom ${st.mark !== "none" ? -((h * 1.5 - h) / 2).toFixed(2) : 0}mm / auto ${st.mark !== "none" ? (h * 1.5).toFixed(2) : h}mm no-repeat`
          : "",
        st.ends !== "none" ? `${svgUrl(capSvg(st, c.accent, c.paper, "end"))} right bottom / auto ${h}mm no-repeat` : "",
        `${svgUrl(tileSvg(st.line, c.accent))} left bottom / auto ${h}mm repeat-x`,
      ].filter(Boolean).join(", ");
    out.push(`:root { --chapter-rule: 0 solid transparent; }`);
    if (t.ornaments.hand !== "clean" || t.ornaments.worn) {
      // Drawn by hand at the real widths: full measure for chapter titles and Contents, one column otherwise.
      const hand = (w: number, seed: number) => `${svgUrl(handRuleSvg(st, c.accent, c.paper, w, { hand: t.ornaments.hand, worn: t.ornaments.worn, seed }))} left 0 bottom -0.8mm / ${w}mm 4.6mm no-repeat`;
      out.push(`h1, h2.toc-title { background: ${hand(84, 5)}; }`);
      out.push(`.chapter > h1:first-of-type, .toc-title { background: ${hand(173, 3)}; }`);
    } else {
      out.push(`h1, h2.toc-title { background: ${layers(3)}; }`);
      out.push(`.chapter > h1:first-of-type, .toc-title { background: ${layers(3.2)}; }`);
    }
  }
  if (has("readAloud")) out.push(`.read-aloud { border: 2.6mm solid transparent; border-image: ${svgUrl(frameSvg(st, c.accent))} 12 round; }`);
  if (has("boxBand")) {
    const band = (color: string) => svgUrl(tileSvg(st.line, color));
    const bg = (u: string) => `background-image: ${u}${grain ? `, ${grain}` : ""}; background-repeat: repeat-x${grain ? ", repeat" : ""}; background-size: auto 2.4mm${grain ? ", 40mm 40mm" : ""}; background-position: left 1.6mm${grain ? ", 0 0" : ""};`;
    out.push(`.sidebar { border-top: 0; padding-top: 5.4mm; ${bg(band(mixHex(c.ink, c.box, 0.25)))} }`);
    out.push(`.sidebar.rule-box { ${bg(band(c.accent))} }`);
  }
  if (has("tipDivider")) out.push(`.tip { border-top: 0; padding-top: 4.6mm; background: ${svgUrl(lineSvg(st, c.accent, 60))} center top / 60mm 3mm no-repeat; }`);
  if (has("statRule")) out.push(`.statblock .sb-rule { border-top: 0; height: 0.9mm; background: ${svgUrl(taper(c.accent))} left center / 100% 100% no-repeat; }`);
  if (has("colophon")) out.push(`.colophon { background: ${svgUrl(lineSvg(st, mixHex(c.ink, c.box, 0.35), 70))} center top / 70mm 3mm no-repeat; }`);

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
