import { NextResponse } from "next/server";
import { buildModel } from "@/lib/manual/model";
import { readManual } from "@/lib/manual/store";

export const dynamic = "force-dynamic";

/**
 * The saved manual as data: /manual/<slug>/model. Every entity with its id, fields, player and DM text,
 * and links. The Foundry, Obsidian and Notion exporters read this; see docs/manual-data-model.md.
 */
export async function GET(_req: Request, ctx: RouteContext<"/manual/[slug]/model">) {
  const { slug } = await ctx.params;
  const manual = await readManual(slug);
  if (!manual) return NextResponse.json({ error: "No manual with that name." }, { status: 404 });
  return NextResponse.json({ schema: 1, ...buildModel(manual) });
}
