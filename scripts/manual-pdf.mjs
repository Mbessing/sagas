#!/usr/bin/env node
/**
 * Makes the DM manual PDFs.
 *
 *   npm run manual:pdf -- stealing-mjolnir            playtest + print + print-cmyk
 *   npm run manual:pdf -- stealing-mjolnir --playtest only the playtest PDF
 *   npm run manual:pdf -- --all                       every manual
 *   options: --url http://localhost:3000  (use a running site instead of starting one)
 *
 * Output: manual-output/<slug>/<slug>-playtest.pdf, -print-rgb.pdf, -print-cmyk.pdf (+ a preflight report).
 * Needs Google Chrome (or Playwright's Chromium) and, for the CMYK file, Ghostscript (`brew install ghostscript`).
 */
import { spawn, spawnSync } from "node:child_process";
import { mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { setTimeout as wait } from "node:timers/promises";
import { grayToK } from "./pdf-gray-to-k.mjs";

const args = process.argv.slice(2);
const flag = (f) => args.includes(f);
const opt = (f) => (args.includes(f) ? args[args.indexOf(f) + 1] : undefined);
const root = process.cwd();
const outRoot = path.join(root, "manual-output");

const slugs = flag("--all")
  ? readdirSync(path.join(root, "content/manuals"), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name)
  : args.filter((a, i) => !a.startsWith("--") && args[i - 1] !== "--url");
if (!slugs.length) {
  console.error("Which manual? e.g. npm run manual:pdf -- stealing-mjolnir");
  process.exit(1);
}
const only = flag("--playtest") ? ["playtest"] : flag("--print") ? ["print"] : ["playtest", "print"];

/* ---------- a browser ---------- */
async function launch() {
  let pw;
  try {
    pw = await import("playwright");
  } catch {
    pw = await import("playwright-core");
  }
  const tries = [
    process.env.CHROME_PATH && { executablePath: process.env.CHROME_PATH },
    {},
    { channel: "chrome" },
    { channel: "msedge" },
  ].filter(Boolean);
  for (const t of tries) {
    try {
      return await pw.chromium.launch(t);
    } catch {}
  }
  throw new Error("No Chrome found. Install Google Chrome, or set CHROME_PATH to a Chrome/Chromium binary.");
}

/* ---------- a running site ---------- */
async function up(url) {
  try {
    const r = await fetch(url, { method: "HEAD" });
    return r.status < 500;
  } catch {
    return false;
  }
}
let server;
let base = opt("--url");
if (!base) {
  base = "http://localhost:3217";
  if (!(await up(base))) {
    console.log("Starting the site locally…");
    server = spawn("npx", ["next", "dev", "-p", "3217"], { stdio: "ignore", env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1" } });
    for (let i = 0; i < 120 && !(await up(base)); i++) await wait(1000);
  }
}
const auth = process.env.MANUAL_PASSWORD ? { username: "sagas", password: process.env.MANUAL_PASSWORD } : undefined;

/* ---------- CMYK ---------- */
async function toCmyk(input, output) {
  const gs = spawnSync(process.platform === "win32" ? "gswin64c" : "gs", ["--version"]);
  if (gs.status !== 0) {
    console.warn("  ! Ghostscript not found, so no CMYK file. Install it (macOS: brew install ghostscript) and run again.");
    return false;
  }
  // Step 1: black and grey become DeviceGray, so they land on the K plate only (no rich-black text).
  const grey = output.replace(/\.pdf$/, ".tmp.pdf");
  const n = await grayToK(input, grey, { bleedMm: 3 });
  console.log(`  ${n} black/grey colours set to K only`);
  // Step 2: everything else to CMYK with Ghostscript's default CMYK profile.
  // Use the profile Panda asks for with CMYK_PROFILE=/path/to/profile.icc
  const res = spawnSync(
    process.platform === "win32" ? "gswin64c" : "gs",
    [
      "-q", "-dNOPAUSE", "-dBATCH", "-dSAFER",
      "-sDEVICE=pdfwrite",
      "-dCompatibilityLevel=1.6",
      "-sColorConversionStrategy=CMYK",
      "-sProcessColorModel=DeviceCMYK",
      "-dEmbedAllFonts=true", "-dSubsetFonts=true",
      "-dPDFSETTINGS=/prepress",
      "-dAutoRotatePages=/None",
      "-dDownsampleColorImages=false", "-dDownsampleGrayImages=false",
      ...(process.env.CMYK_PROFILE ? [`-sOutputICCProfile=${process.env.CMYK_PROFILE}`] : []),
      `-sOutputFile=${output}`,
      grey,
    ],
    { stdio: "inherit" },
  );
  rmSync(grey, { force: true });
  return res.status === 0;
}

/* ---------- go ---------- */
const browser = await launch();
let failed = false;
try {
  for (const slug of slugs) {
    const dir = path.join(outRoot, slug);
    mkdirSync(dir, { recursive: true });
    const report = [`Preflight for ${slug}, ${new Date().toISOString().slice(0, 16).replace("T", " ")}`, ""];
    for (const variant of only) {
      const ctx = await browser.newContext({ httpCredentials: auth });
      const page = await ctx.newPage();
      const url = `${base}/manual/${slug}/print?variant=${variant}`;
      console.log(`→ ${slug} · ${variant}`);
      const res = await page.goto(url, { waitUntil: "load", timeout: 120_000 });
      if (!res || !res.ok()) throw new Error(`${url} answered ${res?.status()}`);
      await page.waitForFunction(() => window.__manualReady === true, null, { timeout: 180_000 });
      await page.evaluate(() => document.fonts.ready);
      const info = await page.evaluate(() => {
        const pages = window.__manualPages;
        const errors = [...document.querySelectorAll(".block-error")].map((e) => e.textContent);
        // Images: effective resolution at the size they are printed (needs ≥300 ppi for print).
        const images = [...document.querySelectorAll(".pagedjs_page img")].map((img) => {
          const widthIn = img.getBoundingClientRect().width / 96;
          return { src: img.getAttribute("src"), ppi: widthIn ? Math.round(img.naturalWidth / widthIn) : 0 };
        });
        return { pages, errors, images };
      });
      const file = path.join(dir, `${slug}-${variant === "print" ? "print-rgb" : variant}.pdf`);
      await page.pdf({ path: file, preferCSSPageSize: true, printBackground: true, displayHeaderFooter: false, tagged: true, outline: true });
      report.push(`${variant}: ${info.pages} pages → ${path.relative(root, file)}`);
      for (const e of info.errors) report.push(`  ✗ block error: ${e}`);
      for (const im of info.images) report.push(`  ${im.ppi >= 300 ? "✓" : "✗"} image ${im.src} prints at ${im.ppi} ppi${im.ppi >= 300 ? "" : " (needs 300)"}`);
      if (info.errors.length) failed = true;
      if (variant === "print") {
        const cmyk = path.join(dir, `${slug}-print-cmyk.pdf`);
        if (await toCmyk(file, cmyk)) report.push(`print (CMYK): → ${path.relative(root, cmyk)}`);
      }
      await ctx.close();
    }
    writeFileSync(path.join(dir, "preflight.txt"), report.join("\n") + "\n");
    console.log(report.map((l) => "  " + l).join("\n"));
  }
} finally {
  await browser.close();
  server?.kill();
}
process.exit(failed ? 1 : 0);
