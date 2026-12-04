import { notFound } from "next/navigation";
import { buildModel } from "@/lib/manual/model";
import { sceneFlow } from "@/lib/manual/scene-flow";
import { readManual } from "@/lib/manual/store";
import { parseSettings } from "@/lib/manual/render";
import { Prototype, type ProtoScene } from "@/components/manual/prototype";

export const dynamic = "force-dynamic";

/** UX prototype of the modes (Write, Story, World, Book, Play) on a real manual. Not wired to saving. */
export default async function PrototypePage({ params }: PageProps<"/manual/[slug]/prototype">) {
  const { slug } = await params;
  const manual = await readManual(slug);
  if (!manual) notFound();
  const model = buildModel(manual);
  const flow = sceneFlow(model.entities);
  const scenes: ProtoScene[] = flow.scenes.map((s) => {
    const src = manual.chapters.find((c) => c.name === s.file)?.source ?? "";
    const body = src.replace(/```[\s\S]*?```/g, "").replace(/^:::.*$/gm, "");
    const summary = body.split(/\n\s*\n/).map((p) => p.trim()).find((p) => p && !p.startsWith("#") && !p.startsWith("|") && !p.startsWith("-")) ?? "";
    const readAloud = [...src.matchAll(/^:::read-aloud[^\n]*\n([\s\S]*?)\n:::/gm)].map((m) => m[1].trim());
    const sections = [...src.matchAll(/^##\s+(.+)$/gm)].map((m) => m[1].trim());
    const foes = [...src.matchAll(/```quickstats\n([\s\S]*?)```/g)].flatMap((m) =>
      m[1].split("\n").filter((l) => l.startsWith("- ")).map((l) => {
        const [name, ...rest] = l.slice(2).split("|").map((x) => x.trim());
        const f = Object.fromEntries(rest.map((r) => [r.split(":")[0].trim(), r.slice(r.indexOf(":") + 1).trim()]));
        return { name, ac: f.ac, hp: f.hp, key: f.key };
      }),
    );
    const npcs = model.entities.filter((e) => e.kind === "npc" && e.scene === s.id).map((e) => ({ name: e.name, role: e.player.role ?? "", wants: e.dm.wants ?? "" }));
    const items = model.entities.filter((e) => e.kind === "item" && e.scene === s.id).map((e) => e.name);
    return { ...s, summary: summary.replace(/\[\[([^\]|]+)\|?([^\]]*)\]\]/g, (_, id, l) => l || id), readAloud, sections, foes, npcs, items };
  });
  return <Prototype title={parseSettings(manual.settings).settings.title} flow={flow} scenes={scenes} />;
}
