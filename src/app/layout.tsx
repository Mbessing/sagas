import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";
import { StyleSwitcher } from "@/components/style-switcher";
import { IMAGES } from "@/lib/images";
import { SITE } from "@/lib/site";
import { styleBootScript } from "@/lib/styles";

const FONTS =
  "https://fonts.googleapis.com/css2?family=Pirata+One&family=IBM+Plex+Mono:wght@400;600&family=Alegreya+SC:wght@500;700&family=Alegreya:ital,wght@0,400;0,600;1,400&family=Alegreya+Sans+SC:wght@500;700&family=Cinzel+Decorative:wght@700&family=Cinzel:wght@600;700&family=Crimson+Pro:wght@400;600&family=Uncial+Antiqua&family=Spectral:wght@400;600&family=Barlow+Condensed:wght@500;600&family=Cormorant+Upright:wght@500;600&family=EB+Garamond:ital,wght@0,400;0,600;1,400&family=Marcellus+SC&family=Grenze+Gotisch:wght@600;700&family=Lora:wght@400;600&family=Josefin+Sans:wght@400;600&family=Julius+Sans+One&family=Gentium+Book+Plus:wght@400;700&family=UnifrakturCook:wght@700&family=Cormorant+SC:wght@500;700&family=Alfa+Slab+One&family=Source+Sans+3:wght@400;600&family=Oswald:wght@500;600&family=Fraunces:opsz,wght,SOFT@9..144,700..900,100&family=Courier+Prime:wght@400;700&family=Bebas+Neue&family=Germania+One&family=Karla:wght@400;600&display=swap";

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: "Sagas · Complete D&D one-shots in a box",
  description: "Complete one-night adventures for 3–5 players and a Game Master. Maps, heroes, tokens, dice and a GM screen in one box. 5e compatible.",
  openGraph: { title: "Sagas · Complete D&D one-shots in a box", description: "Maps, heroes, tokens, dice and a GM screen for 3–5 players. Open it at seven. Finish by midnight.", type: "website", images: IMAGES.social.src ? [{ url: IMAGES.social.src, width: 1200, height: 630 }] : undefined },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-style="raw" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: styleBootScript }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* All styles' fonts load together so the switcher is instant */}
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
