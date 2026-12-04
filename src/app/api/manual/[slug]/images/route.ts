import { NextResponse } from "next/server";
import { isSafeImage, writeImage } from "@/lib/manual/store";

export const dynamic = "force-dynamic";

/** POST form-data { file, name }: save an image (already made small by the browser) and return its URL. */
export async function POST(req: Request, ctx: RouteContext<"/api/manual/[slug]/images">) {
  const { slug } = await ctx.params;
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  const name = String(form?.get("name") ?? "");
  if (!(file instanceof Blob) || !isSafeImage(name)) return NextResponse.json({ error: "Bad request." }, { status: 400 });
  if (file.size > 2_000_000) return NextResponse.json({ error: "That image is too big." }, { status: 413 });
  try {
    await writeImage(slug, name, Buffer.from(await file.arrayBuffer()));
    return NextResponse.json({ ok: true, url: `/api/manual/${slug}/images/${name}` });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message, detail: (e as { detail?: string }).detail }, { status: 500 });
  }
}
