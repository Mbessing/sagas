// Makes the 1200 × 630 share images in public/og (home + one per Saga).
// Run: node scripts/make-og.mjs   (needs Playwright; re-run when posters or titles change)
import { createRequire } from "node:module";
import { readFileSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
// Playwright is not a project dependency: use the copy installed on this machine.
const { chromium } = createRequire(import.meta.url)("playwright");
const img = (f) => `data:image/${f.endsWith(".png") ? "png" : "jpeg"};base64,${readFileSync(`${root}/public/images/${f}`).toString("base64")}`;
const raven = readFileSync(`${root}/src/app/icon.svg`, "utf8").replace("#c8102e", "#d81f3b");

const CARDS = [
  { out: "home", eyebrow: "5E-compatible · Designed in Denmark", title: "<nobr>Ready-to-play</nobr><br><nobr>one-shots.</nobr>", sub: "A whole adventure in one box: DM manual, maps, tokens, dice, character sheets and an original soundtrack.", art: img("spread-day-zero-v3.png"), wide: true },
  { out: "day-zero", eyebrow: "Saga I · Zombie survival", title: "Day Zero.", sub: "The Red Fever takes Copenhagen. Reach the last helicopter.", art: img("poster-day-zero-v2.jpg") },
  { out: "stealing-mjolnir", eyebrow: "Saga II · Norse heist", title: "Stealing Mjölnir.", sub: "", art: img("poster-stealing-mjolnir.jpg") },
  { out: "nine-days-dead", eyebrow: "Saga III · Underworld escape", title: "Nine Days Dead.", sub: "", art: img("poster-nine-days-dead.jpg") },
];

// Hooks come from the product data so the cards match the site.
const products = readFileSync(`${root}/src/lib/products.ts`, "utf8");
for (const c of CARDS) {
  const m = products.match(new RegExp(`handle: "${c.out}"[\\s\\S]*?hook: "([^"]+)"`));
  if (m) c.sub = m[1];
}

const html = (c) => `<!doctype html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@700&family=Inter:wght@400;600&family=Cinzel+Decorative:wght@700&display=swap" rel="stylesheet">
<style>
*{margin:0;box-sizing:border-box} body{width:1200px;height:630px;background:#0c0c0d;color:#f1eee8;font-family:Inter,sans-serif;overflow:hidden;position:relative}
.glow{position:absolute;inset:0;background:radial-gradient(60% 80% at 80% 50%,#d81f3b33,transparent 70%)}
.text{position:absolute;left:72px;top:64px;bottom:64px;width:${c.wide ? 520 : 640}px;display:flex;flex-direction:column}
.logo{display:flex;align-items:center;gap:14px;font-family:"Cinzel Decorative",serif;font-weight:700;font-size:44px}
.logo svg{width:52px;height:52px}
.eyebrow{margin-top:auto;font-family:"Barlow Condensed";font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:#d81f3b;font-size:24px}
h1{font-family:"Barlow Condensed";font-weight:700;text-transform:uppercase;font-size:${c.wide ? 80 : 104}px;line-height:.92;margin-top:12px;text-wrap:balance}
p{margin-top:22px;font-size:26px;line-height:1.35;color:#c9c4bb;text-wrap:pretty}
.art{position:absolute;${c.wide ? "right:-40px;top:70px;width:660px" : "right:72px;top:50%;transform:translateY(-50%) rotate(3deg);height:470px;border-radius:6px;box-shadow:0 30px 60px #000a"}}
</style></head><body><div class="glow"></div>
<div class="text"><div class="logo">${raven}<span>Sagas</span></div><div class="eyebrow">${c.eyebrow}</div><h1>${c.title}</h1><p>${c.sub}</p></div>
<img class="art" src="${c.art}"></body></html>`;

mkdirSync(`${root}/public/og`, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
for (const c of CARDS) {
  await page.setContent(html(c), { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `${root}/public/og/${c.out}.jpg`, type: "jpeg", quality: 86 });
  console.log("og/" + c.out + ".jpg");
}
await browser.close();
