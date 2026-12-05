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
    await page.evaluate(masksToClips);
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

/**
 * Runs in the page before printing. A CSS mask (torn art edges, divider lines, small box icons) becomes a soft mask
 * in the PDF, which Apple's PDF viewer (Preview, Safari) ignores or fills solid. Every shape we mask with is a solid
 * SVG drawing, so each masked element is redrawn as an inline SVG that clips its colour or picture to those shapes
 * instead. A clip is plain PDF that every viewer draws, and it stays vector.
 */
async function masksToClips() {
  const NS = "http://www.w3.org/2000/svg";
  const svgCache = new Map<string, { vb: number[]; paths: { d: string; t: string }[] } | null>();
  const shapesOf = async (url: string) => {
    if (!svgCache.has(url)) {
      try {
        const txt = await (await fetch(url)).text();
        const doc = new DOMParser().parseFromString(txt, "image/svg+xml");
        const root = doc.documentElement;
        const vb = (root.getAttribute("viewBox") ?? "").split(/[\s,]+/).map(Number);
        // Each path with the transforms of the groups around it (the edge files flip or turn one drawing).
        const paths = Array.from(doc.querySelectorAll("path")).map((p) => {
          const chain: string[] = [];
          for (let e: Element | null = p; e && e !== root; e = e.parentElement) {
            const t = e.getAttribute("transform");
            if (t) chain.unshift(t);
          }
          return { d: p.getAttribute("d") ?? "", t: chain.join(" ") };
        });
        const ok = vb.length === 4 && paths.length > 0 && root.getAttribute("preserveAspectRatio") === "none";
        svgCache.set(url, ok ? { vb, paths } : null);
      } catch {
        svgCache.set(url, null);
      }
    }
    return svgCache.get(url) ?? null;
  };
  const list = (v: string) => {
    const out: string[] = [];
    let depth = 0;
    let cur = "";
    for (const ch of v) {
      if (ch === "(") depth++;
      if (ch === ")") depth--;
      if (ch === "," && !depth) {
        out.push(cur.trim());
        cur = "";
      } else cur += ch;
    }
    out.push(cur.trim());
    return out;
  };
  /** Splits "a b" at top-level spaces (calc() stays whole). */
  const words = (v: string) => {
    const out: string[] = [];
    let depth = 0;
    let cur = "";
    for (const ch of v) {
      if (ch === "(") depth++;
      if (ch === ")") depth--;
      if (ch === " " && !depth) {
        if (cur) out.push(cur);
        cur = "";
      } else cur += ch;
    }
    if (cur) out.push(cur);
    return out;
  };
  /** A length: px, %, or calc() of those added and subtracted. */
  const len = (v: string, of: number): number => {
    const c = /^calc\((.*)\)$/.exec(v);
    if (c) {
      let sum = 0;
      for (const m of c[1].replace(/\s+/g, " ").matchAll(/([+-])?\s*(-?[\d.]+)(px|%)/g)) {
        const n = (m[3] === "%" ? (parseFloat(m[2]) / 100) * of : parseFloat(m[2])) * (m[1] === "-" ? -1 : 1);
        sum += n;
      }
      return sum;
    }
    return v.endsWith("%") ? (parseFloat(v) / 100) * of : parseFloat(v);
  };
  const box = (size: string, pos: string, w: number, h: number, iw: number, ih: number) => {
    let tw: number;
    let th: number;
    if (size === "cover" || size === "contain") {
      const k = size === "cover" ? Math.max(w / iw, h / ih) : Math.min(w / iw, h / ih);
      [tw, th] = [iw * k, ih * k];
    } else {
      const [a, b = "auto"] = words(size);
      tw = a === "auto" ? w : len(a, w);
      th = b === "auto" ? h : len(b, h);
    }
    const [px = "0%", py = "0%"] = words(pos);
    const at = (v: string, free: number) => (v.endsWith("%") && !v.startsWith("calc") ? (parseFloat(v) / 100) * free : len(v, free));
    return { x: at(px, w - tw), y: at(py, h - th), w: tw, h: th };
  };
  let n = 0;
  const targets: { el: HTMLElement; ps: "" | "::before" | "::after" }[] = [];
  for (const el of Array.from(document.querySelectorAll<HTMLElement>("body *"))) {
    for (const ps of ["", "::before", "::after"] as const) {
      const cs = getComputedStyle(el, ps || null);
      const m = cs.maskImage && cs.maskImage !== "none" ? cs.maskImage : cs.webkitMaskImage;
      if (!m || m === "none" || cs.display === "none") continue;
      if (ps && (cs.content === "none" || cs.content === "normal" || !/absolute|fixed/.test(cs.position))) continue;
      targets.push({ el, ps });
    }
  }
  for (const { el, ps } of targets) {
    const cs = getComputedStyle(el, ps || null);
    const w = ps ? parseFloat(cs.width) : el.offsetWidth;
    const h = ps ? parseFloat(cs.height) : el.offsetHeight;
    if (!(w > 0 && h > 0)) continue;
    const masks = list(cs.maskImage && cs.maskImage !== "none" ? cs.maskImage : cs.webkitMaskImage);
    const sizes = list(cs.maskSize || cs.webkitMaskSize);
    const poss = list(cs.maskPosition || cs.webkitMaskPosition);
    // The shapes to clip to, in the element's own pixels.
    const shapes: string[] = [];
    let ok = true;
    for (let i = 0; i < masks.length && ok; i++) {
      const layer = masks[i];
      const size = sizes[i % sizes.length] ?? "auto";
      const pos = poss[i % poss.length] ?? "0% 0%";
      const url = /^url\(["']?(.*?)["']?\)$/.exec(layer)?.[1];
      if (url) {
        const s = await shapesOf(url);
        if (!s) ok = false;
        else {
          const b = box(size, pos, w, h, s.vb[2], s.vb[3]);
          const t = `translate(${b.x} ${b.y}) scale(${b.w / s.vb[2]} ${b.h / s.vb[3]}) translate(${-s.vb[0]} ${-s.vb[1]})`;
          for (const p of s.paths) shapes.push(`<path transform="${t} ${p.t}" d="${p.d}"/>`);
        }
      } else if (/^linear-gradient\(rgb\(0, 0, 0\), rgb\(0, 0, 0\)\)$|^linear-gradient\(#000, #000\)$/.test(layer)) {
        const b = box(size, pos, w, h, w, h);
        shapes.push(`<rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}"/>`);
      } else ok = false;
    }
    if (!ok || !shapes.length) continue;
    // What shows through: the background colour, then the picture (cover/centre like the CSS).
    const id = `pdfclip${n++}`;
    const fillParts: string[] = [];
    const bgc = cs.backgroundColor;
    if (bgc && !/rgba\(.*,\s*0\)$/.test(bgc) && bgc !== "transparent") fillParts.push(`<rect width="${w}" height="${h}" fill="${bgc}"/>`);
    const bgUrl = /url\(["']?(.*?)["']?\)/.exec(cs.backgroundImage)?.[1];
    if (bgUrl) {
      const fit = cs.backgroundSize === "contain" ? "xMidYMid meet" : cs.backgroundSize === "cover" ? "xMidYMid slice" : "none";
      fillParts.push(`<image href="${bgUrl.replace(/"/g, "&quot;")}" width="${w}" height="${h}" preserveAspectRatio="${fit}"/>`);
    }
    if (!fillParts.length) continue;
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("width", String(w));
    svg.setAttribute("height", String(h));
    svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
    svg.innerHTML = `<defs><clipPath id="${id}">${shapes.join("")}</clipPath></defs><g clip-path="url(#${id})">${fillParts.join("")}</g>`;
    if (ps) {
      const host = document.createElement("div");
      for (const k of ["position", "top", "left", "width", "height", "z-index", "opacity", "transform", "pointer-events"]) host.style.setProperty(k, cs.getPropertyValue(k));
      host.style.margin = "0";
      host.append(svg);
      svg.style.display = "block";
      if (ps === "::before") el.prepend(host);
      else el.append(host);
      const mark = `data-noclip-${ps.slice(2)}`;
      el.setAttribute(mark, "");
      const st = document.createElement("style");
      st.textContent = `[${mark}]${ps} { visibility: hidden !important; }`;
      document.head.append(st);
    } else if (el.tagName === "HR" || el.childElementCount === 0 && !el.textContent?.trim() && cs.position === "static") {
      // An empty block such as the divider: the drawing takes its place in the flow.
      svg.style.cssText = `display:block;width:${w}px;height:${h}px;margin:${cs.margin};overflow:visible`;
      el.replaceWith(svg);
    } else {
      svg.style.cssText = "position:absolute;left:0;top:0;pointer-events:none;overflow:visible";
      if (cs.position === "static") el.style.position = "relative";
      for (const k of ["mask", "-webkit-mask"]) el.style.setProperty(k, "none", "important");
      el.style.setProperty("background", "none", "important");
      el.append(svg);
    }
  }
}
