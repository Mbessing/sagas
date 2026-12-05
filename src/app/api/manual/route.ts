import { NextResponse } from "next/server";
import { parseSettings } from "@/lib/manual/render";
import { listManuals, readManual, storeKind } from "@/lib/manual/store";

export const dynamic = "force-dynamic";

/** GET: every manual with its chapters (file and title), for "Add to manual" in the Library. */
export async function GET() {
  const manuals = (await Promise.all((await listManuals()).map(readManual))).filter((m) => m !== null);
  return NextResponse.json({
    store: storeKind(),
    manuals: manuals.map((m) => ({
      slug: m.slug,
      title: parseSettings(m.settings).settings.title || m.slug,
      chapters: m.chapters.map((c) => ({ file: c.name, title: c.source.match(/^#\s+(.+)$/m)?.[1]?.trim() || c.name })),
    })),
  });
}
