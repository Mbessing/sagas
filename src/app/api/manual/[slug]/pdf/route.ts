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
    await page.evaluate(backgroundsToImages);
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

/**
 * Runs in the page before printing, after flattenTornArt. Chrome writes CSS background pictures (paper, full-page
 * art, divider and line drawings, box grain) into the PDF as tiled patterns, and Preview on the Mac draws those in
 * patches, as blocks, or not at all. Plain images it draws fine, so every background picture becomes an <img> in the
 * same place: a stretched or covering picture is the original file, a repeating one is drawn once into a canvas.
 * Pseudo-elements (::before/::after) get a real element in their place. A paper drawn with "multiply" over a plain
 * colour is mixed into one picture, so the PDF has no blending to get wrong either.
 */
async function backgroundsToImages() {
  const PDF_SCALE = 2;
  const css = document.createElement("style");
  document.head.append(css);
  let n = 0;
  const tileCache = new Map<string, string>();
  const load = (src: string) =>
    new Promise<HTMLImageElement>((ok, fail) => {
      const i = new Image();
      i.crossOrigin = "anonymous";
      i.onload = () => ok(i);
      i.onerror = fail;
      i.src = src;
    });
  /** Splits a computed list ("a, b") at top-level commas only. */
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
  const len = (v: string, of: number) => (v.endsWith("%") ? (parseFloat(v) / 100) * of : parseFloat(v));
  /** Where one picture of a layer sits in a box of w×h. */
  const tile = (size: string, pos: string, iw: number, ih: number, w: number, h: number) => {
    let tw: number;
    let th: number;
    if (size === "cover" || size === "contain") {
      const k = size === "cover" ? Math.max(w / iw, h / ih) : Math.min(w / iw, h / ih);
      tw = iw * k;
      th = ih * k;
    } else {
      const [a, b = "auto"] = size.split(/\s+/);
      tw = a === "auto" ? NaN : len(a, w);
      th = b === "auto" ? NaN : len(b, h);
      if (isNaN(tw) && isNaN(th)) [tw, th] = [iw, ih];
      else if (isNaN(tw)) tw = (iw * th) / ih;
      else if (isNaN(th)) th = (ih * tw) / iw;
    }
    const [px = "0%", py = "0%"] = pos.split(/\s+/);
    const at = (v: string, free: number) => (v.endsWith("%") ? (parseFloat(v) / 100) * free : parseFloat(v));
    return { x: at(px, w - tw), y: at(py, h - th), tw, th };
  };
  const urlOf = (v: string) => /^url\(["']?(.*?)["']?\)$/.exec(v)?.[1];

  const jobs: { el: HTMLElement; ps: "" | "::before" | "::after" }[] = [];
  for (const el of Array.from(document.querySelectorAll<HTMLElement>("body *"))) {
    if (el.closest("[data-flat]")) continue;
    for (const ps of ["", "::before", "::after"] as const) {
      const cs = getComputedStyle(el, ps || null);
      if (!cs.backgroundImage.includes("url(") || cs.display === "none") continue;
      if ((cs.maskImage && cs.maskImage !== "none") || (cs.webkitMaskImage && cs.webkitMaskImage !== "none")) continue;
      if (ps && (cs.content === "none" || cs.content === "normal" || !/absolute|fixed/.test(cs.position))) continue;
      jobs.push({ el, ps });
    }
  }

  for (const { el, ps } of jobs) {
    try {
      const cs = getComputedStyle(el, ps || null);
      const imgs = list(cs.backgroundImage);
      const sizes = list(cs.backgroundSize);
      const poss = list(cs.backgroundPosition);
      const reps = list(cs.backgroundRepeat);
      const pick = (a: string[], i: number) => a[i % a.length];
      // The box the pictures fill: the element's own padding or border box, or the pseudo-element's box.
      let host: HTMLElement;
      let w: number;
      let h: number;
      const id = `f${n++}`;
      if (ps) {
        w = parseFloat(cs.width);
        h = parseFloat(cs.height);
        if (!(w > 0 && h > 0)) continue;
        host = document.createElement("div");
        host.dataset.flat = id;
        const keep = ["position", "top", "left", "width", "height", "z-index", "opacity", "transform", "clip-path", "border-radius", "pointer-events", "background-color"];
        for (const k of keep) host.style.setProperty(k, cs.getPropertyValue(k));
        host.style.boxSizing = "border-box";
        host.style.padding = "0";
        host.style.margin = "0";
        host.style.overflow = "hidden";
        // A paper multiplied over a plain colour: mixed into the picture below instead of left to the PDF reader.
        const under = getComputedStyle(el).backgroundColor;
        const bake = cs.mixBlendMode === "multiply" && /^rgb\(/.test(under) ? under : null;
        const clear = /rgba\(.*,\s*0\)$/.test(under) || under === "transparent";
        if (!bake && !clear) host.style.mixBlendMode = cs.mixBlendMode;
        if (ps === "::before") el.prepend(host);
        else el.append(host);
        el.setAttribute(`data-flat-${ps.slice(2)}`, "");
        css.append(`[data-flat-${ps.slice(2)}]${ps} { background-image: none !important; }\n`);
        await fill(host, w, h, bake);
      } else {
        const clipPad = cs.backgroundClip === "padding-box" || cs.backgroundClip === "content-box";
        w = clipPad ? el.clientWidth : el.offsetWidth;
        h = clipPad ? el.clientHeight : el.offsetHeight;
        if (!(w > 0 && h > 0)) continue;
        host = document.createElement("div");
        host.dataset.flat = id;
        const bt = clipPad ? 0 : -parseFloat(cs.borderTopWidth);
        const bl = clipPad ? 0 : -parseFloat(cs.borderLeftWidth);
        host.style.cssText = `position:absolute;top:${bt}px;left:${bl}px;width:${w}px;height:${h}px;overflow:hidden;z-index:-1;pointer-events:none;border-radius:inherit`;
        if (cs.position === "static") el.style.position = "relative";
        el.style.isolation = "isolate";
        el.prepend(host);
        await fill(host, w, h, null);
        el.style.setProperty("background-image", "none", "important");
      }

      /** Draws the layers bottom to top into host: a gradient stays CSS, a picture becomes an <img>. */
      async function fill(into: HTMLElement, W: number, H: number, bakeOver: string | null) {
        for (let i = imgs.length - 1; i >= 0; i--) {
          const layer = imgs[i];
          const src = urlOf(layer);
          const size = pick(sizes, i);
          const pos = pick(poss, i);
          const rep = pick(reps, i);
          if (!src) {
            if (layer === "none") continue;
            const g = document.createElement("div");
            g.style.cssText = `position:absolute;inset:0;background:${layer} ${pos} / ${size} ${rep}`;
            into.append(g);
            continue;
          }
          const img = await load(src);
          const iw = img.naturalWidth || W;
          const ih = img.naturalHeight || H;
          const t = tile(size, pos, iw, ih, W, H);
          const once = /^no-repeat( no-repeat)?$/.test(rep) || (t.tw >= W - 0.5 && t.th >= H - 0.5 && t.x <= 0.5 && t.y <= 0.5);
          let out: HTMLImageElement;
          if (!once && !bakeOver) {
            // A repeating picture (box grain): the same small file placed tile by tile, stored once in the PDF.
            const repX = !/^(no-repeat|repeat-y)/.test(rep);
            const repY = !/^(no-repeat|repeat-x)/.test(rep);
            const xs: number[] = [];
            const ys: number[] = [];
            for (let x = repX ? t.x - Math.ceil(t.x / t.tw) * t.tw : t.x; x < W; x += t.tw) { xs.push(x); if (!repX) break; }
            for (let y = repY ? t.y - Math.ceil(t.y / t.th) * t.th : t.y; y < H; y += t.th) { ys.push(y); if (!repY) break; }
            if (xs.length * ys.length <= 400) {
              // Each placed tile is stored in the PDF again, so keep the tile small: about 150 dpi is plenty for a texture.
              const key = `${src} ${Math.round(t.tw)}`;
              let small = tileCache.get(key);
              if (!small) {
                const k = Math.min(1.6, iw / t.tw);
                const c = Object.assign(document.createElement("canvas"), { width: Math.round(t.tw * k), height: Math.round(t.th * k) });
                c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
                small = c.toDataURL("image/png");
                tileCache.set(key, small);
              }
              for (const x of xs) for (const y of ys) {
                const tileImg = Object.assign(document.createElement("img"), { src: small });
                tileImg.style.cssText = `position:absolute;left:${x}px;top:${y}px;width:${t.tw}px;height:${t.th}px;max-width:none;display:block`;
                into.append(tileImg);
              }
              continue;
            }
          }
          if (once && !bakeOver) {
            out = Object.assign(document.createElement("img"), { src });
            out.style.cssText = `position:absolute;left:${t.x}px;top:${t.y}px;width:${t.tw}px;height:${t.th}px;max-width:none;display:block`;
          } else {
            const k = PDF_SCALE;
            const c = Object.assign(document.createElement("canvas"), { width: Math.round(W * k), height: Math.round(H * k) });
            const g = c.getContext("2d")!;
            if (bakeOver) {
              g.fillStyle = bakeOver;
              g.fillRect(0, 0, c.width, c.height);
              g.globalCompositeOperation = "multiply";
            }
            const rx = once ? [t.x] : [] as number[];
            const ry = once ? [t.y] : [] as number[];
            if (!once) {
              const repX = !/^(no-repeat|repeat-y)/.test(rep);
              const repY = !/^(no-repeat|repeat-x)/.test(rep) && rep !== "repeat-x";
              const sx = repX ? t.x - Math.ceil(t.x / t.tw) * t.tw : t.x;
              const sy = repY ? t.y - Math.ceil(t.y / t.th) * t.th : t.y;
              for (let x = sx; x < W; x += t.tw) { rx.push(x); if (!repX) break; }
              for (let y = sy; y < H; y += t.th) { ry.push(y); if (!repY) break; }
            }
            for (const x of rx) for (const y of ry) g.drawImage(img, x * k, y * k, t.tw * k, t.th * k);
            out = Object.assign(document.createElement("img"), { src: bakeOver ? c.toDataURL("image/jpeg", 0.9) : c.toDataURL("image/png") });
            out.style.cssText = "position:absolute;left:0;top:0;width:100%;height:100%;max-width:none;display:block";
          }
          await out.decode().catch(() => undefined);
          into.append(out);
        }
      }
    } catch {
      // Leave this one as it was.
    }
  }
}
