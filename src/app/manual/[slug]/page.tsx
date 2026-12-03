import { notFound } from "next/navigation";
import { ManualEditor } from "@/components/manual/manual-editor";
import { readManual, storeKind } from "@/lib/manual/store";

export const dynamic = "force-dynamic";

export default async function ManualEditorPage({ params }: PageProps<"/manual/[slug]">) {
  const { slug } = await params;
  const manual = await readManual(slug);
  if (!manual) notFound();
  return <ManualEditor initial={manual} store={storeKind()} />;
}
