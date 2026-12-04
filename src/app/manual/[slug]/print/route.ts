import { manualDocument, renderManual } from "@/lib/manual/render";
import { readManual } from "@/lib/manual/store";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { chunkOf, missingIcons, registerIcons } from "@/lib/manual/game-icons";
import type { Variant } from "@/lib/manual/types";

export const dynamic = "force-dynamic";

/**
 * The saved manual as one paged HTML document: /manual/<slug>/print?variant=playtest|print
 * The PDF script (npm run manual:pdf) prints this page. Add &autoprint=1 to open the print dialog.
 */
export async function GET(request: Request, ctx: RouteContext<"/manual/[slug]/print">) {
  const { slug } = await ctx.params;
  const manual = await readManual(slug);
  if (!manual) return new Response("No manual with that name.", { status: 404 });
  // Icons outside the built-in set: read the files they are in.
  const need = missingIcons(manual.chapters.map((c) => c.source).join("\n"));
  for (const k of new Set(need.map(chunkOf))) {
    try {
      registerIcons(JSON.parse(await readFile(path.join(process.cwd(), "public/manual-assets/game-icons", `${k}.json`), "utf8")));
    } catch {}
  }
  const url = new URL(request.url);
  const v = url.searchParams.get("variant");
  const variant: Variant = v === "print" || v === "screen" ? v : "playtest";
  const html = manualDocument(renderManual(manual), {
    variant,
    base: url.origin,
    autoprint: url.searchParams.get("autoprint") === "1",
  });
  return new Response(html, {
    headers: { "content-type": "text/html; charset=utf-8", "x-robots-tag": "noindex", "cache-control": "no-store" },
  });
}
