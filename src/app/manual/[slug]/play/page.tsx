import { notFound } from "next/navigation";
import { readManual } from "@/lib/manual/store";
import { PlayMode } from "@/components/manual/play-mode";
import "./play.css";

export const dynamic = "force-dynamic";

/** Play: run the manual at the table. Reads the same text as Write and the book, and never changes it. */
export default async function PlayPage({ params }: PageProps<"/manual/[slug]/play">) {
  const { slug } = await params;
  const manual = await readManual(slug);
  if (!manual) notFound();
  return <PlayMode initial={manual} />;
}
