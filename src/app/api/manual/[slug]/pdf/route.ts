import type { Browser } from "playwright-core";

export const dynamic = "force-dynamic";
// Laying out a long manual and printing it takes a while in a small server.
export const maxDuration = 300;

/** Chrome for the server: the packed Chromium on Vercel, a local Chrome or Playwright's Chromium on a computer. */
async function launch(): Promise<Browser> {
  const { chromium } = await import("playwright-core");
  if (process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME) {
    const packed = (await import("@sparticuz/chromium")).default;
    return chromium.launch({ executablePath: await packed.executablePath(), args: packed.args, headless: true });
  }
  for (const t of [process.env.CHROME_PATH && { executablePath: process.env.CHROME_PATH }, {}, { channel: "chrome" }].filter(Boolean)) {
    try {
      return await chromium.launch(t as object);
    } catch {}
  }
  throw new Error("No Chrome on this computer. Install Google Chrome, or set CHROME_PATH.");
}

/**
 * POST { html, name }: the manual's paged document (as the editor renders it, unsaved changes included), printed to a
 * PDF in Chrome on the server. The same file in every browser: no print dialog, so no "Print backgrounds" switch to
 * forget and no headers or footers added by the browser.
 */
export async function POST(req: Request, rc: { params: Promise<{ slug: string }> }) {
  const { slug } = await rc.params;
  let body: { html?: string; name?: string };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Bad request." }, { status: 400 });
  }
  if (typeof body.html !== "string" || body.html.length > 8_000_000) return Response.json({ error: "Bad request." }, { status: 400 });
  const name = (body.name ?? "manual").replace(/[^\w.-]+/g, "-").slice(0, 80) || "manual";

  return print(req, slug, name, body.html);
}

/** GET ?variant=playtest|print: the saved manual as a PDF (a plain link, e.g. to share or test). */
export async function GET(req: Request, rc: { params: Promise<{ slug: string }> }) {
  const { slug } = await rc.params;
  const v = new URL(req.url).searchParams.get("variant");
  const variant = v === "print" || v === "screen" ? v : "playtest";
  return print(req, slug, `${slug}-${variant}`, null, variant);
}

/** Prints the manual: the given HTML, or (html null) the saved manual's print page. */
async function print(req: Request, slug: string, name: string, html: string | null, variant = "playtest") {
  // The page loads its fonts, pictures and scripts from this site: pass on the visitor's password and preview sign-in.
  const pass: Record<string, string> = {};
  for (const h of ["authorization", "cookie", "x-vercel-protection-bypass"]) {
    const v = req.headers.get(h);
    if (v) pass[h] = v;
  }
  let browser: Browser | null = null;
  try {
    browser = await launch();
    const ctx = await browser.newContext({ extraHTTPHeaders: pass });
    const page = await ctx.newPage();
    // Served from this site's own address (not about:blank), so its fonts and scripts load as same-origin.
    const at = new URL(`/manual/${slug}/print?pdf=1`, req.url).toString();
    if (html !== null) {
      await page.route(at, (r) => r.fulfill({ status: 200, contentType: "text/html; charset=utf-8", body: html }));
      await page.goto(at, { waitUntil: "load", timeout: 120_000 });
    } else {
      await page.goto(new URL(`/manual/${slug}/print?variant=${variant}`, req.url).toString(), { waitUntil: "load", timeout: 120_000 });
    }
    await page.waitForFunction(() => (window as unknown as { __manualReady?: boolean }).__manualReady === true, null, { timeout: 240_000 });
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(flattenTornArt);
    const pdf = await page.pdf({ preferCSSPageSize: true, printBackground: true, displayHeaderFooter: false, tagged: true, outline: true });
    // Streamed in pieces: a function's plain response is capped at 4.5 MB, and a manual with a lot of art is bigger.
    const bytes = new Uint8Array(pdf);
    const stream = new ReadableStream<Uint8Array>({
      start(c) {
        for (let i = 0; i < bytes.length; i += 256 * 1024) c.enqueue(bytes.subarray(i, i + 256 * 1024));
        c.close();
      },
    });
    return new Response(stream, {
      headers: { "content-type": "application/pdf", "content-disposition": `attachment; filename="${name}.pdf"`, "cache-control": "no-store" },
    });
  } catch (e) {
    console.error("PDF export failed", e);
    return Response.json({ error: "Something went wrong on the server. Try again in a minute, or tell Claude if it keeps happening." }, { status: 500 });
  } finally {
    await browser?.close();
  }
}

/**
 * Runs in the page before printing. Scene art has a torn edge made with a CSS mask, which Chrome writes into the PDF
 * as tiled, masked patterns that Preview on the Mac draws only in pieces. So each picture is drawn once more as two
 * plain images: the picture itself (JPEG) and the torn strip with see-through edges (PNG). Looks the same, prints
 * the same, and every PDF reader shows it whole.
 */
async function flattenTornArt() {
  const STRIP_MM = 13;
  const px = (mm: number) => (mm * 96) / 25.4;
  const load = (src: string) =>
    new Promise<HTMLImageElement>((ok, fail) => {
      const i = new Image();
      i.crossOrigin = "anonymous";
      i.onload = () => ok(i);
      i.onerror = fail;
      i.src = src;
    });
  const urlOf = (v: string) => /url\(["']?([^"')]+)["']?\)/.exec(v)?.[1];
  for (const el of Array.from(document.querySelectorAll<HTMLElement>(".opener-art, .closer-art"))) {
    const cs = getComputedStyle(el);
    const masks = cs.maskImage || cs.webkitMaskImage;
    const bgUrl = urlOf(cs.backgroundImage);
    const edgeUrl = urlOf(masks ?? "");
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    if (!bgUrl || !edgeUrl || w < 2 || h < px(STRIP_MM) + 2) continue;
    try {
      const [img, edge] = await Promise.all([load(bgUrl), load(edgeUrl)]);
      const k = 2.4; // about 230 dpi
      const W = Math.round(w * k);
      const H = Math.round(h * k);
      const full = Object.assign(document.createElement("canvas"), { width: W, height: H });
      const c = full.getContext("2d")!;
      // background-size: cover; background-position: center
      const s = Math.max(W / img.naturalWidth, H / img.naturalHeight);
      c.drawImage(img, (W - img.naturalWidth * s) / 2, (H - img.naturalHeight * s) / 2, img.naturalWidth * s, img.naturalHeight * s);
      const S = Math.round(px(STRIP_MM) * k);
      const tornAtTop = el.classList.contains("closer-art");
      const solidY = tornAtTop ? S - 2 : 0;
      const solid = Object.assign(document.createElement("canvas"), { width: W, height: H - S + 2 });
      solid.getContext("2d")!.drawImage(full, 0, solidY, W, H - S + 2, 0, 0, W, H - S + 2);
      const strip = Object.assign(document.createElement("canvas"), { width: W, height: S });
      const sc = strip.getContext("2d")!;
      sc.drawImage(full, 0, tornAtTop ? 0 : H - S, W, S, 0, 0, W, S);
      sc.globalCompositeOperation = "destination-in";
      sc.drawImage(edge, 0, 0, W, S);
      const part = (src: string, top: boolean, hh: number) =>
        Object.assign(document.createElement("img"), {
          src,
          style: `position:absolute;left:0;width:100%;height:${hh}px;${top ? "top:0" : "bottom:0"};display:block;pointer-events:none`,
        });
      const a = part(solid.toDataURL("image/jpeg", 0.88), !tornAtTop, (H - S + 2) / k);
      const b = part(strip.toDataURL("image/png"), tornAtTop, S / k);
      await Promise.all([a.decode(), b.decode()]);
      el.style.setProperty("mask-image", "none", "important");
      el.style.setProperty("-webkit-mask-image", "none", "important");
      el.style.setProperty("background-image", "none", "important");
      if (cs.position === "static") el.style.position = "relative";
      el.append(a, b);
    } catch {
      // Leave this picture as it was.
    }
  }
}
