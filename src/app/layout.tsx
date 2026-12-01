import { HashLinkFix } from "@/components/hash-link-fix";
import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/next";
import { Barlow_Condensed, Cinzel, Cinzel_Decorative, Crimson_Pro, Inter } from "next/font/google";
import "./globals.css";
import { StyleSwitcher } from "@/components/style-switcher";
import { SITE, stageBootScript } from "@/lib/site";
import { HOME_DESCRIPTION, HOME_TITLE, pageMeta } from "@/lib/seo";
import { DEFAULT_STYLE, styleBootScript } from "@/lib/styles";

/** Self-hosted by Next.js: no request to Google at page load, no render-blocking font CSS,
 *  and size-matched fallbacks so text doesn't jump when the font arrives.
 *  themes.css uses the --font-* variables. All styles' fonts load together so the switcher is instant. */
const barlow = Barlow_Condensed({ subsets: ["latin"], weight: ["500", "600", "700"], variable: "--font-barlow", display: "swap" });
const inter = Inter({ subsets: ["latin"], weight: ["400", "600"], variable: "--font-inter", display: "swap" });
const cinzelDeco = Cinzel_Decorative({ subsets: ["latin"], weight: "700", variable: "--font-cinzel-deco", display: "swap" });
const cinzel = Cinzel({ subsets: ["latin"], weight: ["600", "700"], variable: "--font-cinzel", display: "swap", preload: false });
const crimson = Crimson_Pro({ subsets: ["latin"], weight: ["400", "600"], variable: "--font-crimson", display: "swap", preload: false });
const FONT_VARS = [barlow, inter, cinzelDeco, cinzel, crimson].map((f) => f.variable).join(" ");

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  ...pageMeta({ title: HOME_TITLE, description: HOME_DESCRIPTION, path: "/", absoluteTitle: true }),
  title: { default: HOME_TITLE, template: "%s · Sagas" },
  applicationName: SITE.name,
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={FONT_VARS} data-style={DEFAULT_STYLE} data-stage={SITE.stage} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: styleBootScript + stageBootScript }} />
      </head>
      <body>
        {children}
        <StyleSwitcher />
        <HashLinkFix />
        <Analytics />
      </body>
    </html>
  );
}
