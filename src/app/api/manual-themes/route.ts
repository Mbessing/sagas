import { NextResponse } from "next/server";
import { deleteTheme, listThemes, storeKind, writeTheme } from "@/lib/manual/store";
import { SAFE_THEME_ID } from "@/lib/manual/themes";

export const dynamic = "force-dynamic";

/** GET: every theme. */
export async function GET() {
  return NextResponse.json({ themes: await listThemes(), store: storeKind() });
}

/** POST { id, source }: save a theme (content/manual-themes/<id>.yml). POST { id, delete: true }: remove it. */
export async function POST(req: Request) {
  let body: { id?: string; source?: string; delete?: boolean };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Bad request." }, { status: 400 });
  }
  const { id, source } = body;
  if (!id || !SAFE_THEME_ID.test(id)) return NextResponse.json({ error: "Theme ids look like norse or day-zero." }, { status: 400 });
  try {
    if (body.delete) await deleteTheme(id);
    else if (typeof source === "string" && source.length < 400_000) await writeTheme(id, source);
    else return NextResponse.json({ error: "Bad request." }, { status: 400 });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message, detail: (e as { detail?: string }).detail }, { status: 500 });
  }
}
