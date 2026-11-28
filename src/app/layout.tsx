import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";
import { StyleSwitcher } from "@/components/style-switcher";
import { IMAGES } from "@/lib/images";
import { SITE } from "@/lib/site";
import { styleBootScript } from "@/lib/styles";

const FONTS =
  "https://fonts.googleapis.com/css2?family=Pirata+One&family=IBM+Plex+Mono:wght@400;600&family=Alegreya+SC:wght@500;700&family=Alegreya:ital,wght@0,400;0,600;1,400&family=Alegreya+Sans+SC:wght@500;700&family=Cinzel+Decorative:wght@700&family=Cinzel:wght@600;700&family=Crimson+Pro:wght@400;600&family=Uncial+Antiqua&family=Spectral:wght@400;600&family=Barlow+Condensed:wght@500;600&display=swap";

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: "Sagas · A whole adventure in one box",
  description: "Complete one-night adventures for 3–5 players and a Game Master. Maps, heroes, tokens, dice and a GM screen in one box. 5e compatible.",
  openGraph: { title: "Sagas · A whole adventure in one box", description: "Maps, heroes, tokens, dice and a GM screen for 3–5 players. Open it at seven. Finish by midnight.", type: "website", images: IMAGES.social.src ? [{ url: IMAGES.social.src, width: 1200, height: 630 }] : undefined },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-style="raw" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: styleBootScript }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* All four styles' fonts load together so the switcher is instant */}
        <link rel="stylesheet" href={FONTS} />
      </head>
      <body>
        {children}
        <StyleSwitcher />
        <Analytics />
      </body>
    </html>
  );
}
