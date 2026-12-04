import { ORNAMENT_GROUPS, mixHex, palette, type Theme } from "./themes";
import { fontById, fontFaces, fontStack } from "./fonts";
import { capSvg, handRuleSvg, lineSvg, svgUrl, taper, tileSvg, type LineStyle, type OrnamentSlot } from "./ornaments";

export { mixHex, luminance, contrast } from "./themes";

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
  if (t.colors.texture)
    out.push(
      `.pagedjs_sheet[data-paper]::before { content: ""; position: absolute; inset: 0; pointer-events: none; mix-blend-mode: multiply; background: center / 100% 100% no-repeat; }`,
      ...[1, 2, 3, 4].flatMap((n) => ["l", "r"].map((side) => `.pagedjs_sheet[data-paper="${n}${side}"]::before { background-image: url(${base}/manual-assets/textures/paper-${n}${side}.jpg); }`)),
      `.pagedjs_sheet[data-flip]::before { transform: scaleX(-1); }`,
    );
  if (grain) out.push(`.read-aloud, .map-card, .handout, .item, .statblock, .secrets, .rewards, .cue, .sidebar, .tip { background-image: ${grain}; background-size: 40mm 40mm; }`);

  if (!t.brand.badge) out.push(`.tp-badge { display: none; }`);

  // Ornaments, slot by slot.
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
    out.push(`:root { --chapter-rule: 0 solid transparent; --plain-rule: 0; }`);
    if (t.ornaments.hand !== "clean" || t.ornaments.worn) {
      // Drawn by hand at the real widths: full measure for chapter titles and Contents, one column otherwise.
      const hand = (w: number, seed: number) => `${svgUrl(handRuleSvg(st, c.accent, c.paper, w, { hand: t.ornaments.hand, worn: t.ornaments.worn, seed }))} left 0 bottom -0.8mm / ${w}mm 4.6mm no-repeat`;
      out.push(`h1, h2.toc-title { background: ${hand(84, 5)}; }`);
      out.push(`.ch-head > h1.ch-title, .toc-title { background: ${hand(173, 3)}; }`);
    } else {
      out.push(`h1, h2.toc-title { background: ${layers(3)}; }`);
      out.push(`.ch-head > h1.ch-title, .toc-title { background: ${layers(3.2)}; }`);
    }
  }
  // Boxes are fill only (2024 DMG lesson): no read-aloud frame, no band on sidebars, no divider on tips.
  if (has("statRule")) out.push(`.statblock .sb-rule { border-top: 0; height: 0.9mm; background: ${svgUrl(taper(c.accent))} left center / 100% 100% no-repeat; }`);
  if (has("colophon")) out.push(`.colophon { background: ${svgUrl(lineSvg(st, mixHex(c.ink, c.box, 0.35), 70))} center top / 70mm 3mm no-repeat; }`);

  // Boxes.
  if (t.boxes.style === "outlined") {
    out.push(`:root { --box: transparent; --box-2: transparent; }
.sidebar, .tip, .map-card, .item, .handout { box-shadow: inset 0 0 0 0.5pt var(--line); }
tbody tr:nth-child(even) td { background: color-mix(in srgb, var(--line-soft) 40%, transparent); }`);
  }
  if (t.boxes.corners === "rounded") {
    out.push(`.read-aloud, .sidebar, .tip, .map-card, .handout, .item, .statblock, .cue, .secrets, .opener-art.placeholder { border-radius: 1.6mm; }`);
  }
  return out.join("\n");
}
