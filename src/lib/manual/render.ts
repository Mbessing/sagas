/**
 * Turns a manual's Markdown into print-ready HTML. Runs in the browser (live preview)
 * and on the server (the print route the PDF script uses), so it must not touch fs.
 *
 * Writing format (see content/manuals/README.md for the author's guide):
 *   # Chapter title          starts a new page, sets the running head
 *   ## Section, ### Sub      normal headings
 *   :::read-aloud ... :::    boxed text the DM reads out
 *   :::tip Title ... :::     DM advice
 *   :::cue Scene ... :::     Pocket Bard soundtrack cue
 *   :::sidebar Title ... ::: lore or rules box
 *   :::wide ... :::          spans both columns
 *   ```scene / ```npc / ```statblock   YAML blocks (see below)
 *   [page break]  [column break]  [one column] (whole chapter in one column)
 */
import MarkdownIt from "markdown-it";
type MD = InstanceType<typeof MarkdownIt>;
import container from "markdown-it-container";
import { load as yamlLoad } from "js-yaml";
import { hyphenateSync } from "hyphen/en-us";
import type { ManualSettings, ManualSource, Variant } from "./types";

/* ---------- helpers ---------- */

const esc = (s: unknown) =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

export function slugify(s: string) {
  return s
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/** Lucide icon paths (ISC), drawn at 24×24 with a stroke. */
const ICONS: Record<string, string> = {
  music: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
  clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
  map: '<path d="M14.106 5.553a2 2 0 0 0 1.788 0l3.659-1.83A1 1 0 0 1 21 4.619v12.764a1 1 0 0 1-.553.894l-4.553 2.277a2 2 0 0 1-1.788 0l-4.212-2.106a2 2 0 0 0-1.788 0l-3.659 1.83A1 1 0 0 1 3 19.381V6.618a1 1 0 0 1 .553-.894l4.553-2.277a2 2 0 0 1 1.788 0z"/><path d="M15 5.764v15"/><path d="M9 3.236v15"/>',
  swords: '<polyline points="14.5 17.5 3 6 3 3 6 3 17.5 14.5"/><line x1="13" x2="19" y1="19" y2="13"/><line x1="16" x2="20" y1="16" y2="20"/><line x1="19" x2="21" y1="21" y2="19"/><polyline points="14.5 6.5 18 3 21 3 21 6 17.5 9.5"/><line x1="5" x2="9" y1="14" y2="18"/><line x1="7" x2="4" y1="17" y2="20"/><line x1="3" x2="5" y1="19" y2="21"/>',
  scroll: '<path d="M15 12h-5"/><path d="M15 8h-5"/><path d="M19 17V5a2 2 0 0 0-2-2H4"/><path d="M8 21h12a2 2 0 0 0 2-2v-1a1 1 0 0 0-1-1H11a1 1 0 0 0-1 1v1a2 2 0 1 1-4 0V5a2 2 0 1 0-4 0v2a1 1 0 0 0 1 1h3"/>',
  lightbulb: '<path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/>',
  book: '<path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H19a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H6.5a1 1 0 0 1 0-5H20"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  hourglass: '<path d="M5 22h14"/><path d="M5 2h14"/><path d="M17 22v-4.172a2 2 0 0 0-.586-1.414L12 12l-4.414 4.414A2 2 0 0 0 7 17.828V22"/><path d="M7 2v4.172a2 2 0 0 0 .586 1.414L12 12l4.414-4.414A2 2 0 0 0 17 6.172V2"/>',
  star: '<path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z"/>',
};
export const icon = (name: string) =>
  `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] ?? ""}</svg>`;

export const RAVEN_PATH =
  "M16 6 17.3 8.6 17.7 11.2 22 11.4 27 10.4 31.4 10 29.6 12.2 31.4 12.9 29 14.2 30.4 15.4 27.4 15.8 28.2 17 23.6 17.2 19.6 17 18.3 19.6 20.8 24.8 16 28 11.2 24.8 13.7 19.6 12.4 17 8.4 17.2 3.8 17 4.6 15.8 1.6 15.4 3 14.2 0.6 12.9 2.4 12.2 0.6 10 5 10.4 10 11.4 14.3 11.2 14.7 8.6z";
const raven = (cls = "raven") => `<svg class="${cls}" viewBox="0 0 32 32" aria-hidden="true"><path d="${RAVEN_PATH}" fill="currentColor"/></svg>`;

/* ---------- YAML blocks ---------- */

type Named = { name: string; text: string };
type StatBlock = {
  name: string;
  size?: string;
  type?: string;
  alignment?: string;
  ac?: string | number;
  hp?: string | number;
  speed?: string;
  str?: number; dex?: number; con?: number; int?: number; wis?: number; cha?: number;
  saves?: string;
  skills?: string;
  vulnerabilities?: string;
  resistances?: string;
  immunities?: string;
  conditions?: string;
  senses?: string;
  languages?: string;
  cr?: string | number;
  traits?: Named[];
  actions?: Named[];
  bonus?: Named[];
  reactions?: Named[];
  legendary?: Named[];
  source?: string;
};

const mod = (score?: number) => {
  if (typeof score !== "number") return "";
  const m = Math.floor((score - 10) / 2);
  return `${score} (${m >= 0 ? "+" : "−"}${Math.abs(m)})`;
};

class BlockError extends Error {}

function parseYaml<T>(src: string, kind: string): T {
  try {
    const data = yamlLoad(src);
    if (!data || typeof data !== "object") throw new BlockError(`The ${kind} block is empty.`);
    return data as T;
  } catch (e) {
    if (e instanceof BlockError) throw e;
    const msg = e instanceof Error ? e.message.split("\n")[0] : String(e);
    throw new BlockError(`The ${kind} block has a typo: ${msg}`);
  }
}

function renderStatBlock(md: MD, src: string) {
  const s = parseYaml<StatBlock>(src, "stat block");
  if (!s.name) throw new BlockError("The stat block needs a name.");
  const inl = (t: unknown) => md.renderInline(String(t ?? ""));
  const line = (label: string, v: unknown) => (v === undefined || v === "" ? "" : `<p><b>${label}</b> ${inl(v)}</p>`);
  const list = (items?: Named[]) =>
    (items ?? []).map((a) => `<p><b><i>${inl(a.name)}.</i></b> ${inl(a.text)}</p>`).join("");
  const section = (title: string, items?: Named[]) =>
    items?.length ? `<h5>${title}</h5>${list(items)}` : "";
  const typeLine = [s.size, s.type].filter(Boolean).join(" ") + (s.alignment ? `, ${s.alignment}` : "");
  const abil = (["str", "dex", "con", "int", "wis", "cha"] as const)
    .map((k) => `<div><span>${k.toUpperCase()}</span>${mod(s[k])}</div>`)
    .join("");
  return `<div class="statblock" id="sb-${slugify(s.name)}">
<h4>${inl(s.name)}</h4>${typeLine ? `<p class="sb-type">${esc(typeLine)}</p>` : ""}
<div class="sb-rule"></div>
${line("Armor Class", s.ac)}${line("Hit Points", s.hp)}${line("Speed", s.speed)}
<div class="sb-rule"></div>
<div class="sb-abilities">${abil}</div>
<div class="sb-rule"></div>
${line("Saving Throws", s.saves)}${line("Skills", s.skills)}${line("Damage Vulnerabilities", s.vulnerabilities)}${line("Damage Resistances", s.resistances)}${line("Damage Immunities", s.immunities)}${line("Condition Immunities", s.conditions)}${line("Senses", s.senses)}${line("Languages", s.languages)}${line("Challenge", s.cr)}
${s.traits?.length ? `<div class="sb-rule"></div>${list(s.traits)}` : ""}
${section("Actions", s.actions)}${section("Bonus Actions", s.bonus)}${section("Reactions", s.reactions)}${section("Legendary Actions", s.legendary)}
${s.source ? `<p class="sb-source">${inl(s.source)}</p>` : ""}
</div>`;
}

type Npc = { name: string; role?: string; look?: string; wants?: string; voice?: string; secret?: string; stats?: string; [k: string]: unknown };
function renderNpc(md: MD, src: string) {
  const n = parseYaml<Npc>(src, "NPC");
  if (!n.name) throw new BlockError("The NPC block needs a name.");
  const fields = Object.entries(n).filter(([k]) => k !== "name" && k !== "role");
  const label = (k: string) => k.charAt(0).toUpperCase() + k.slice(1);
  return `<aside class="npc" id="npc-${slugify(n.name)}">
<div class="npc-head">${raven("npc-raven")}<div><h4>${md.renderInline(n.name)}</h4>${n.role ? `<p class="npc-role">${md.renderInline(n.role)}</p>` : ""}</div></div>
<dl>${fields.map(([k, v]) => `<dt>${esc(label(k))}</dt><dd>${md.renderInline(String(v))}</dd>`).join("")}</dl>
</aside>`;
}

type SceneInfo = { time?: string; map?: string; soundtrack?: string; type?: string; [k: string]: unknown };
function renderScene(md: MD, src: string) {
  const s = parseYaml<SceneInfo>(src, "scene");
  const known: [keyof SceneInfo, string, string][] = [
    ["time", "clock", "Time"],
    ["type", "swords", "Type"],
    ["map", "map", "Map"],
    ["soundtrack", "music", "Pocket Bard"],
  ];
  const cells = known
    .filter(([k]) => s[k])
    .map(([k, ic, label]) => `<div>${icon(ic)}<span class="si-label">${label}</span><span class="si-value">${md.renderInline(String(s[k]))}</span></div>`);
  return `<div class="scene-info">${cells.join("")}</div>`;
}

/* ---------- Markdown setup ---------- */

function buildMd() {
  const md = new MarkdownIt({ html: true, typographer: true, linkify: false });
  md.set({ quotes: "“”‘’" });

  const box = (name: string, cls: string, opts: { icon?: string; label?: (arg: string) => string } = {}) =>
    md.use(container, name, {
      render(tokens: { nesting: number; info: string }[], idx: number) {
        const tok = tokens[idx];
        if (tok.nesting !== 1) return opts.label || opts.icon ? "</div></aside>\n" : "</aside>\n";
        const arg = tok.info.trim().slice(name.length).trim();
        const title = opts.label ? opts.label(arg) : arg;
        if (opts.icon || opts.label)
          return `<aside class="${cls}">${opts.icon ? icon(opts.icon) : ""}<div class="box-body">${title ? `<p class="box-label">${md.renderInline(title)}</p>` : ""}\n`;
        return `<aside class="${cls}">\n`;
      },
    });

  box("read-aloud", "read-aloud");
  box("tip", "tip", { icon: "lightbulb", label: (a) => a || "DM tip" });
  box("cue", "cue", { icon: "music", label: (a) => (a ? `Pocket Bard · ${a}` : "Pocket Bard") });
  box("sidebar", "sidebar", { label: (a) => a });
  box("rule", "sidebar rule-box", { icon: "book", label: (a) => a || "Rule" });

  // :::wide spans both columns; it is a div, not an aside.
  md.use(container, "wide", {
    render: (tokens: { nesting: number }[], idx: number) => (tokens[idx].nesting === 1 ? '<div class="wide">\n' : "</div>\n"),
  });

  const defaultFence = md.renderer.rules.fence!;
  md.renderer.rules.fence = (tokens, idx, options, env, self) => {
    const tok = tokens[idx];
    const kind = tok.info.trim().split(/\s+/)[0];
    const renderers: Record<string, (m: MD, s: string) => string> = {
      statblock: renderStatBlock,
      npc: renderNpc,
      scene: renderScene,
    };
    const fn = renderers[kind];
    if (!fn) return defaultFence(tokens, idx, options, env, self);
    try {
      return fn(md, tok.content);
    } catch (e) {
      const line = tok.map ? tok.map[0] + 1 : 0;
      (env as RenderEnv).errors?.push({ line, message: (e as Error).message });
      return `<div class="block-error">⚠ ${esc((e as Error).message)}${line ? ` (line ${line})` : ""}</div>`;
    }
  };

  // Images with a title become figures: ![Alt](src "Caption")
  md.renderer.rules.image = (tokens, idx) => {
    const t = tokens[idx];
    const src = String(t.attrGet("src") ?? "");
    const title = t.attrGet("title") ? String(t.attrGet("title")) : "";
    const alt = t.content;
    return `<figure class="fig"><img src="${esc(src)}" alt="${esc(alt)}">${title ? `<figcaption>${md.renderInline(title)}</figcaption>` : ""}</figure>`;
  };

  // Headings get stable ids (for the table of contents) and chapters get the running-head class.
  md.renderer.rules.heading_open = (tokens, idx, _o, env) => {
    const t = tokens[idx];
    const text = tokens[idx + 1]?.content ?? "";
    const e = env as RenderEnv;
    let id = slugify(text) || `h-${idx}`;
    while (e.ids?.has(id)) id += "-x";
    e.ids?.add(id);
    if (t.tag === "h1" || t.tag === "h2") e.toc?.push({ level: t.tag === "h1" ? 1 : 2, text, id, file: e.file ?? "" });
    return `<${t.tag} id="${id}">`;
  };

  return md;
}

let mdSingleton: MD | null = null;
const getMd = () => (mdSingleton ??= buildMd());

type TocItem = { level: 1 | 2; text: string; id: string; file: string };
type RenderEnv = { ids: Set<string>; toc: TocItem[]; errors: { line: number; message: string }[]; file?: string };

export type RenderIssue = { file: string; line: number; message: string };

/** One chapter's Markdown → HTML. */
function renderChapter(source: string, env: RenderEnv) {
  const pre = source
    .replace(/^[ \t]*\[page break\][ \t]*$/gim, '\n<div class="page-break"></div>\n')
    .replace(/^[ \t]*\[column break\][ \t]*$/gim, '\n<div class="column-break"></div>\n');
  const html = getMd().render(pre, env);
  // Hyphenate running text only (soft hyphens), never headings or stat-block labels.
  return html.replace(/<(p|li|dd)( [^>]*)?>([\s\S]*?)<\/\1>/g, (m: string, tag: string, attrs: string = "", inner: string) =>
    /<(h\d|table|svg)/.test(inner) ? m : `<${tag}${attrs}>${hyphenateSync(inner, { minWordLength: 7 })}</${tag}>`,
  );
}

export function parseSettings(text: string): { settings: ManualSettings; error?: string } {
  try {
    const data = (yamlLoad(text) ?? {}) as Partial<ManualSettings>;
    return { settings: { title: "Untitled manual", ...data } as ManualSettings };
  } catch (e) {
    return { settings: { title: "Untitled manual" }, error: `manual.yml has a typo: ${(e as Error).message.split("\n")[0]}` };
  }
}

export type RenderedManual = { html: string; settings: ManualSettings; issues: RenderIssue[]; toc: TocItem[] };

export function renderManual(src: ManualSource): RenderedManual {
  const { settings, error } = parseSettings(src.settings);
  const issues: RenderIssue[] = error ? [{ file: "manual.yml", line: 0, message: error }] : [];
  const env: RenderEnv = { ids: new Set(), toc: [], errors: [] };

  const chapters = src.chapters.map((c) => {
    env.file = c.name;
    env.errors = [];
    const oneCol = /^[ \t]*\[one column\][ \t]*$/im.test(c.source);
    const body = renderChapter(c.source.replace(/^[ \t]*\[one column\][ \t]*$/gim, ""), env);
    issues.push(...env.errors.map((e) => ({ file: c.name, ...e })));
    return `<section class="chapter${oneCol ? " one-column" : ""}" data-file="${esc(c.name)}">${body}</section>`;
  });

  const facts = [
    settings.players && [icon("users"), `${settings.players} players`],
    settings.level && [icon("star"), `Level ${settings.level}`],
    settings.length && [icon("hourglass"), settings.length],
  ].filter(Boolean) as [string, string][];

  const title = `<section class="title-page">
  <div class="tp-top">${raven("tp-raven")}<span class="tp-brand">Sagas</span></div>
  <div class="tp-main">
    ${settings.series ? `<p class="tp-series">${esc(settings.series)}</p>` : ""}
    <h1 class="tp-title">${esc(settings.title)}</h1>
    ${settings.subtitle ? `<p class="tp-subtitle">${esc(settings.subtitle)}</p>` : ""}
    ${settings.tagline ? `<p class="tp-tagline">${esc(settings.tagline)}</p>` : ""}
  </div>
  <div class="tp-facts">${facts.map(([i, t]) => `<span>${i}${esc(t)}</span>`).join("")}</div>
  <p class="tp-badge">5E-compatible</p>
</section>`;

  const tocItems = env.toc
    .map((t) => `<li class="toc-l${t.level}"><a href="#${t.id}">${esc(getMd().utils.unescapeAll(t.text))}</a></li>`)
    .join("");
  const toc = `<section class="toc"><h2 class="toc-title">Contents</h2><ol>${tocItems}</ol></section>`;

  return { html: title + toc + chapters.join("\n"), settings, issues, toc: env.toc };
}

/* ---------- the full HTML document the preview and the PDF use ---------- */

export function manualDocument(
  rendered: RenderedManual,
  opts: { variant: Variant; base: string; autoprint?: boolean },
) {
  const { settings } = rendered;
  const v = opts.variant;
  // No <base>: it would turn the table of contents' #links into external links in the PDF.
  const b = opts.base.replace(/\/$/, "");
  const body = rendered.html.replace(/(src|href)="\/(?!\/)/g, `$1="${b}/`);
  const draft = v === "playtest" ? `Playtest draft${settings.version ? ` ${settings.version}` : ""}${settings.date ? ` · ${settings.date}` : ""}` : "";
  // The variant's page rules sit after manual.css so they win.
  const pageCss =
    v === "print"
      ? `@page { size: 210mm 297mm; bleed: 3mm; marks: crop; }`
      : v === "playtest"
        ? `@page { @bottom-center { content: "${draft.replace(/"/g, "'")}"; } }`
        : ``;
  return `<!doctype html>
<html lang="en" data-variant="${v}">
<head>
<meta charset="utf-8">
<title>${esc(settings.title)}${settings.subtitle ? ` – ${esc(settings.subtitle)}` : ""}</title>
<meta name="robots" content="noindex">
<link rel="stylesheet" href="${b}/manual-assets/manual.css">
<style>${pageCss}</style>
<script>
window.PagedConfig = { auto: true, after: function (flow) {
  var css = document.createElement("link"); css.rel = "stylesheet"; css.href = "${b}/manual-assets/preview.css"; css.media = "screen";
  document.head.appendChild(css);
  document.documentElement.dataset.pages = flow.total;
  window.__manualReady = true;
  window.__manualPages = flow.total;
  try { parent.postMessage({ type: "manual:paged", pages: flow.total }, "*"); } catch (e) {}
  ${opts.autoprint ? "setTimeout(function(){ window.print(); }, 300);" : ""}
}};
</script>
<script src="${b}/manual-assets/vendor/paged.polyfill.min.js"></script>
</head>
<body>
${body}
</body>
</html>`;
}
