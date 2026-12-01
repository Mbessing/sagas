// Builds public/textures/{doodles,runes}.svg from Lucide icons: node scripts/make-doodles.mjs doodles > public/textures/doodles.svg
import { pathToFileURL } from "node:url";
const base = process.cwd() + "/node_modules/lucide-react/dist/esm/icons/";
// [icon, x, y, rotate] on a 360 tile
const sets = {
  doodles: [
    ["dices", 46, 48, -8], ["sword", 160, 44, 0], ["shield", 276, 54, 6],
    ["flask-conical", 92, 160, -10], ["scroll-text", 210, 150, -8], ["skull", 318, 170, 8],
    ["compass", 48, 284, 0], ["castle", 160, 266, -4], ["crown", 276, 288, -4],
  ],
  runes: [
    ["axe", 46, 48, -8], ["sailboat", 160, 44, 0], ["shield", 276, 54, 6],
    ["flame", 92, 160, -10], ["mountain-snow", 210, 150, 0], ["bird", 318, 170, 8],
    ["moon", 48, 284, 0], ["tree-pine", 160, 266, -4], ["swords", 276, 288, -4],
  ],
};
const place = sets[process.argv[2]];
let out = `<svg xmlns="http://www.w3.org/2000/svg" width="360" height="360" viewBox="0 0 360 360" fill="none" stroke="#000" stroke-linecap="round" stroke-linejoin="round">\n<!-- Lucide icons (ISC licence), scaled 2.6x; stroke 0.65 renders about 1.7px. Generated, do not hand-edit. -->\n`;
for (const [name, x, y, r] of place) {
  const src = await import(pathToFileURL(base + name + ".mjs"));
  const els = src.__iconData.node
    .map(([tag, attrs]) => `<${tag} ${Object.entries(attrs).filter(([k]) => k !== "key").map(([k, v]) => `${k}="${v}"`).join(" ")}/>`)
    .join("");
  out += `<g transform="translate(${x} ${y}) rotate(${r}) scale(2.6) translate(-12 -12)" stroke-width="0.65"><!-- ${name} -->${els}</g>\n`;
}
out += `</svg>\n`;
process.stdout.write(out);
