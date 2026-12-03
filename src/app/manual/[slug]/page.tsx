import { notFound } from "next/navigation";
import { ManualEditor } from "@/components/manual/manual-editor";
import { parseSettings } from "@/lib/manual/render";
import { listManuals, listThemes, readManual, storeKind } from "@/lib/manual/store";

export const dynamic = "force-dynamic";

export default async function ManualEditorPage({ params }: PageProps<"/manual/[slug]">) {
  const { slug } = await params;
  const manual = await readManual(slug);
  if (!manual) notFound();
  const others = await Promise.all((await listManuals()).map(readManual));
  const manuals = others.filter((m) => m !== null).map((m) => ({ slug: m.slug, title: parseSettings(m.settings).settings.title }));
  return <ManualEditor initial={manual} store={storeKind()} manuals={manuals} themes={await listThemes()} />;
}
