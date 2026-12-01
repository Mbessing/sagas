import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";
import { StyleSwitcher } from "@/components/style-switcher";
import { IMAGES } from "@/lib/images";
import { SITE } from "@/lib/site";
import { DEFAULT_STYLE, styleBootScript } from "@/lib/styles";

const FONTS =
  "https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@500;600;700&family=Inter:wght@400;600&family=Cinzel+Decorative:wght@700&family=Cinzel:wght@600;700&family=Crimson+Pro:wght@400;600&family=Pirata+One&family=IBM+Plex+Mono:wght@400;600&family=Fraunces:opsz,wght,SOFT@9..144,700..900,100&family=Karla:wght@400;600&family=DM+Serif+Display&family=Manrope:wght@400;600;700&display=swap";

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: "Sagas · Premium one-shot adventures",
  description: "Ready-to-play 5E-compatible one-shots in a box, for 3–6 players and a DM. DM manual, maps, tokens, dice, character sheets and an original soundtrack.",
  openGraph: { title: "Sagas · Premium one-shot adventures", description: "Ready-to-play 5E-compatible one-shots. Maps, characters, tokens, dice and a DM screen in one box.", type: "website", images: IMAGES.social.src ? [{ url: IMAGES.social.src, width: 1200, height: 630 }] : undefined },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-style={DEFAULT_STYLE} suppressHydrationWarning>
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
