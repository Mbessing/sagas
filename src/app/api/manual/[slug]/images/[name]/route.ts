import { readImage } from "@/lib/manual/store";

export const dynamic = "force-dynamic";

const TYPES: Record<string, string> = { png: "image/png", jpg: "image/jpeg", webp: "image/webp" };

/** GET: one of the manual's images. Names never change once saved, so the browser may keep it. */
export async function GET(_req: Request, ctx: RouteContext<"/api/manual/[slug]/images/[name]">) {
  const { slug, name } = await ctx.params;
  const data = await readImage(slug, name);
  if (!data) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(data), {
    headers: { "Content-Type": TYPES[name.split(".").pop()!] ?? "application/octet-stream", "Cache-Control": "private, max-age=31536000, immutable" },
  });
}
