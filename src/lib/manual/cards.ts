"use client";

import * as React from "react";
import MarkdownIt from "markdown-it";
import type { Theme } from "./themes";
import { themeCss } from "./theme-css";

/** Print-and-play cards: spells, items and conditions picked in the Library, kept in this browser. */
export type CardEntry = { id: string; kind: string; name: string; meta: string; data: Record<string, unknown> };

const KEY = "sagas-cards-v1";
const listeners = new Set<() => void>();
const EMPTY: CardEntry[] = [];
let snap: CardEntry[] | null = null;

function read(): CardEntry[] {
  if (snap) return snap;
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    snap = Array.isArray(v) ? v : [];
  } catch {
    snap = [];
  }
  return snap!;
}
export function setCards(f: (c: CardEntry[]) => CardEntry[]) {
  snap = f(read());
  localStorage.setItem(KEY, JSON.stringify(snap));
  listeners.forEach((l) => l());
}
export function useCards(): CardEntry[] {
  return React.useSyncExternalStore(
    (l) => (listeners.add(l), () => listeners.delete(l)),
    read,
    () => EMPTY,
  );
}
/** Adds entries not on the list yet; returns how many were new. */
export function addCards(es: CardEntry[]) {
  const have = new Set(read().map((c) => c.id));
  const fresh = es.filter((e) => !have.has(e.id));
  if (fresh.length) setCards((c) => [...c, ...fresh.map(({ id, kind, name, meta, data }) => ({ id, kind, name, meta, data }))]);
  return fresh.length;
}
export const CARD_KINDS = new Set(["spell", "item", "rule"]);

const md = new MarkdownIt({ html: false, breaks: false, typographer: true });
const s = (v: unknown) => (v == null ? "" : String(v));
const esc = (t: string) => t.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

const ATTRIBUTION: Record<string, string> = {
  "SRD 5.1": "Includes material from the System Reference Document 5.1 by Wizards of the Coast LLC, licensed under CC-BY 4.0 (creativecommons.org/licenses/by/4.0).",
  "SRD 5.2": "Includes material from the System Reference Document 5.2 by Wizards of the Coast LLC, licensed under CC-BY 4.0 (creativecommons.org/licenses/by/4.0).",
};

function cardHtml(e: CardEntry) {
  const d = e.data;
  const src = s(d.source);
  const label = e.kind === "spell" ? "Spell" : e.kind === "item" ? "Item" : s(d.group) || "Condition";
  const fact = (k: string, v: unknown) => (s(v) ? `<div class="f"><span>${k}</span>${esc(s(v))}</div>` : "");
  const facts =
    e.kind === "spell"
      ? `<div class="facts">${fact("Casting time", d.casting)}${fact("Range", d.range)}${fact("Components", d.components)}${fact("Duration", d.duration)}</div>`
      : "";
  const meta = e.kind === "spell" ? s(d.level) : e.kind === "item" ? e.meta : "";
  const higher = s(d.higher) ? `<p><b><i>At higher levels.</i></b> ${md.renderInline(s(d.higher))}</p>` : "";
  const cost = e.kind === "item" && s(d.value) ? `<p><b>Cost:</b> ${esc(s(d.value))}</p>` : "";
  return `<div class="card" data-kind="${e.kind}"><div class="in">
<h2>${esc(e.name)}</h2>${meta ? `<p class="meta">${esc(meta)}</p>` : ""}${facts}
<div class="body">${md.render(s(d.text))}${higher}${cost}</div>
<div class="foot"><span>${esc(label)}</span><span class="src">${esc(src)}</span></div>
</div></div>`;
}

/**
 * A printable document: cards 63 × 88 mm (poker size), nine to a sheet with cut marks. Text shrinks to fit; a card
 * that still overflows goes on over a second card. Uses the theme's fonts and colours.
 */
export function cardsDoc(entries: CardEntry[], theme: Theme, origin: string, paper: "a4" | "letter") {
  const sources = [...new Set(entries.map((e) => s(e.data.source)).filter((x) => ATTRIBUTION[x]))];
  const credit = sources.map((x) => ATTRIBUTION[x]).join(" ");
  const [pw, ph] = paper === "letter" ? [215.9, 279.4] : [210, 297];
  return `<!doctype html><html><head><meta charset="utf-8">
<style>${themeCss(theme, origin)}
@page { size: ${paper === "letter" ? "letter" : "A4"}; margin: 0; }
html, body { margin: 0; background: #e9e7e3; }
body { font-family: var(--ff-body); color: var(--ink); -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.sheet { position: relative; width: ${pw}mm; height: ${ph}mm; margin: 8mm auto; background: #fff; box-shadow: 0 1px 6px rgb(0 0 0 / .15); overflow: hidden; }
.grid { position: absolute; left: ${(pw - 189) / 2}mm; top: ${(ph - 264) / 2}mm; display: grid; grid-template-columns: repeat(3, 63mm); grid-template-rows: repeat(3, 88mm); }
.marks { position: absolute; inset: 0; pointer-events: none; }
.credit { position: absolute; left: 0; right: 0; bottom: 4mm; padding: 0 ${(pw - 189) / 2}mm; font: 5.5pt/1.3 var(--ff-body); color: #777; text-align: center; }
.card { box-sizing: border-box; width: 63mm; height: 88mm; padding: 2.2mm; background: var(--paper) url(${origin}/manual-assets/textures/grain.svg) 0 0 / 40mm 40mm; }
.in { box-sizing: border-box; height: 100%; display: flex; flex-direction: column; border: .35mm solid var(--accent); border-radius: 1.6mm; padding: 2.6mm 2.8mm 1.8mm; overflow: hidden; }
h2 { margin: 0; font: 600 11pt/1.1 var(--ff-display); color: var(--accent); letter-spacing: .01em; }
.meta { margin: .6mm 0 0; font-size: 7pt; font-style: italic; color: var(--grey); }
.facts { display: grid; grid-template-columns: 1fr 1fr; gap: .8mm 2mm; margin: 1.8mm 0 0; padding: 1.4mm 0; border-block: .2mm solid var(--line); }
.f { font-size: 6.6pt; line-height: 1.2; }
.f span { display: block; font-size: 5pt; letter-spacing: .08em; text-transform: uppercase; color: var(--grey); }
.body { flex: 1; min-height: 0; margin-top: 1.8mm; font-size: var(--fs, 7.6pt); line-height: 1.28; overflow: hidden; }
.body p, .body ul, .body ol { margin: 0 0 .5em; }
.body > :last-child { margin-bottom: 0; }
.body ul, .body ol { padding-left: 1.1em; }
.body table { width: 100%; border-collapse: collapse; margin: 0 0 .5em; font-size: .92em; }
.body th { text-align: left; font-weight: 700; }
.body td, .body th { padding: .2mm .8mm; vertical-align: top; }
.body tr:nth-child(even) td { background: color-mix(in srgb, var(--ink) 6%, transparent); }
.body strong, .body b { font-weight: 700; }
.foot { display: flex; justify-content: space-between; gap: 2mm; margin-top: 1.4mm; padding-top: 1mm; border-top: .2mm solid var(--line); font-size: 5pt; letter-spacing: .08em; text-transform: uppercase; color: var(--grey); }
.cont h2::after { content: " (cont.)"; font-size: .7em; color: var(--grey); }
#pool { position: absolute; left: -9999px; top: 0; }
@media screen { #sheets { zoom: var(--z, 1); } }
@media print { html, body { background: none; } .sheet { margin: 0; box-shadow: none; break-after: page; } .sheet:last-child { break-after: auto; } }
</style></head><body>
<div id="pool">${entries.map(cardHtml).join("")}</div>
<div id="sheets"></div>
<template id="credit">${esc(credit)}</template>
<script>
const MIN = 5.6, MAX = 7.6, SPLIT = 6.8;
const over = (b) => b.scrollHeight > b.clientHeight + 0.5;
function shrink(b) {
  for (let fs = MAX; fs >= MIN; fs -= 0.2) { b.style.setProperty("--fs", fs.toFixed(1) + "pt"); if (!over(b)) return true; }
  return false;
}
function fit(card) {
  const b = card.querySelector(".body");
  if (shrink(b)) return null;
  // Too long even at the smallest size: at a readable size, move whole paragraphs to a continuation card.
  const rest = card.cloneNode(true);
  rest.classList.add("cont");
  rest.querySelector(".facts")?.remove();
  rest.querySelector(".meta")?.remove();
  const rb = rest.querySelector(".body");
  rb.innerHTML = "";
  b.style.setProperty("--fs", SPLIT + "pt");
  while (over(b) && b.children.length > 1) rb.prepend(b.lastElementChild);
  shrink(b);
  return rb.children.length ? rest : null;
}
async function layout() {
  await document.fonts.ready;
  const pool = document.getElementById("pool");
  const out = [];
  for (const c of Array.from(pool.children)) {
    let cur = c;
    for (let i = 0; cur && i < 4; i++) { out.push(cur); const next = fit(cur); if (next) { pool.appendChild(next); } cur = next; }
  }
  const sheets = document.getElementById("sheets");
  const credit = document.getElementById("credit").innerHTML;
  for (let i = 0; i < out.length; i += 9) {
    const sh = document.createElement("div"); sh.className = "sheet";
    const g = document.createElement("div"); g.className = "grid";
    out.slice(i, i + 9).forEach((c) => g.appendChild(c));
    sh.appendChild(g);
    sh.insertAdjacentHTML("beforeend", marks());
    if (credit) sh.insertAdjacentHTML("beforeend", '<div class="credit">' + credit + "</div>");
    sheets.appendChild(sh);
  }
  parent.postMessage({ cardsReady: out.length, sheets: Math.ceil(out.length / 9) }, "*");
}
function marks() {
  const W = ${pw}, H = ${ph}, x0 = (W - 189) / 2, y0 = (H - 264) / 2, L = 5, gap = 1.5;
  let p = "";
  for (let i = 0; i <= 3; i++) {
    const x = x0 + i * 63, y = y0 + i * 88;
    p += "M" + x + " " + (y0 - gap) + "v" + -L + "M" + x + " " + (y0 + 264 + gap) + "v" + L;
    p += "M" + (x0 - gap) + " " + y + "h" + -L + "M" + (x0 + 189 + gap) + " " + y + "h" + L;
  }
  return '<svg class="marks" viewBox="0 0 ' + W + " " + H + '" width="' + W + 'mm" height="' + H + 'mm"><path d="' + p + '" stroke="#000" stroke-width=".15" fill="none"/></svg>';
}
// On a narrow screen, show whole sheets (print is always full size).
function zoom() { const w = ${pw} * 96 / 25.4 + 16; document.getElementById("sheets").style.setProperty("--z", Math.min(1, innerWidth / w)); }
addEventListener("resize", zoom);
zoom();
layout();
</script></body></html>`;
}
