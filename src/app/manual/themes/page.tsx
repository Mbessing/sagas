import { ThemeStudio } from "@/components/manual/theme-studio";
import { parseSettings } from "@/lib/manual/render";
import { listManuals, listThemes, readManual, storeKind } from "@/lib/manual/store";

export const dynamic = "force-dynamic";
export const metadata = { title: "Manual themes" };

/** Make and change the themes manuals use. */
export default async function ThemesPage({ searchParams }: { searchParams: Promise<{ theme?: string; from?: string }> }) {
  const { theme, from } = await searchParams;
  const manuals = (await Promise.all((await listManuals()).map(readManual))).filter((m) => m !== null);
  return (
    <ThemeStudio
      initial={await listThemes()}
      store={storeKind()}
      open={theme}
      from={from}
      manuals={manuals.map((m) => {
        const s = parseSettings(m.settings).settings;
        return { slug: m.slug, title: s.title, theme: typeof s.theme === "string" ? s.theme : "" };
      })}
    />
  );
}
