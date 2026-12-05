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
    // A form post (Export opens the PDF in a new tab) or JSON.
    if ((req.headers.get("content-type") ?? "").includes("form")) {
      const f = await req.formData();
      body = { html: String(f.get("html") ?? ""), name: String(f.get("name") ?? "") };
    } else body = await req.json();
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
      headers: { "content-type": "application/pdf", "content-disposition": `inline; filename="${name}.pdf"`, "cache-control": "no-store" },
    });
  } catch (e) {
    console.error("PDF export failed", e);
    return new Response("Could not make the PDF. Close this tab and try again in a minute.", { status: 500, headers: { "content-type": "text/plain; charset=utf-8" } });
  } finally {
    await browser?.close();
  }
}
