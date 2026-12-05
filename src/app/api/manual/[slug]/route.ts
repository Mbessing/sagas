import { NextResponse } from "next/server";
import { deleteFile, deleteManual, isSafeFile, readManual, storeKind, writeFile } from "@/lib/manual/store";

export const dynamic = "force-dynamic";

/** GET: the manual's files as saved. */
export async function GET(_req: Request, ctx: RouteContext<"/api/manual/[slug]">) {
  const { slug } = await ctx.params;
  const manual = await readManual(slug);
  if (!manual) return NextResponse.json({ error: "No manual with that name." }, { status: 404 });
  return NextResponse.json({ ...manual, store: storeKind() });
}

/** POST { file, source }: save one file (a chapter or manual.yml). POST { file, delete: true }: remove a chapter. */
export async function POST(req: Request, ctx: RouteContext<"/api/manual/[slug]">) {
  const { slug } = await ctx.params;
  let body: { file?: string; source?: string; delete?: boolean };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Bad request." }, { status: 400 });
  }
  const { file, source } = body;
  if (body.delete && file && file !== "manual.yml" && isSafeFile(file)) {
    try {
      await deleteFile(slug, file);
      return NextResponse.json({ ok: true });
    } catch (e) {
      return NextResponse.json({ error: (e as Error).message, detail: (e as { detail?: string }).detail }, { status: 500 });
    }
  }
  if (!file || typeof source !== "string" || !isSafeFile(file)) {
    return NextResponse.json({ error: "File names must look like 05-the-hall.md." }, { status: 400 });
  }
  if (source.length > 400_000) return NextResponse.json({ error: "That file is too big." }, { status: 413 });
  try {
    await writeFile(slug, file, source);
    return NextResponse.json({ ok: true, store: storeKind() });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message, detail: (e as { detail?: string }).detail }, { status: 500 });
  }
}

/** DELETE: remove the whole manual. */
export async function DELETE(_req: Request, ctx: RouteContext<"/api/manual/[slug]">) {
  const { slug } = await ctx.params;
  try {
    await deleteManual(slug);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message, detail: (e as { detail?: string }).detail }, { status: 500 });
  }
}
