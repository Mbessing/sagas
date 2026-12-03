import { NextResponse } from "next/server";
import { history, readManualAt } from "@/lib/manual/store";

export const dynamic = "force-dynamic";

/** GET: the saved versions of a manual. GET ?sha=…: the manual's files in that version. */
export async function GET(req: Request, ctx: RouteContext<"/api/manual/[slug]/history">) {
  const { slug } = await ctx.params;
  const sha = new URL(req.url).searchParams.get("sha");
  try {
    if (sha) {
      const m = await readManualAt(slug, sha);
      return m ? NextResponse.json(m) : NextResponse.json({ error: "That version could not be read." }, { status: 404 });
    }
    return NextResponse.json({ versions: await history(slug) });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
