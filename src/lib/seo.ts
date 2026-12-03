import type { Metadata } from "next";
import { SITE } from "@/lib/site";

export const HOME_TITLE = "Sagas · Ready-to-play 5E one-shots in a box";
export const HOME_DESCRIPTION =
  "Ready-to-play 5E-compatible one-shots in a box for 3–6 players and a DM: manual, maps, tokens, dice, character sheets and an adaptive Pocket Bard soundtrack.";

/** Share images (1200 × 630) in /public/og, made by scripts/make-og.mjs. */
export const OG = {
  home: { url: "/og/home.jpg", alt: "Sagas: ready-to-play 5E-compatible one-shots in a box" },
  saga: (handle: string, title: string) => ({ url: `/og/${handle}.jpg`, alt: `${title}, a Sagas one-shot` }),
};

/**
 * Per-page metadata: title, description, canonical URL and share cards.
 * Next.js replaces (not merges) openGraph and twitter from the layout, so every page sets them all here.
 */
export function pageMeta({
  title,
  description,
  path,
  image = OG.home,
  absoluteTitle = false,
}: {
  title: string;
  description: string;
  path: string;
  image?: { url: string; alt: string };
  absoluteTitle?: boolean;
}): Metadata {
  const shareTitle = absoluteTitle ? title : `${title} · ${SITE.name}`;
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      siteName: SITE.name,
      locale: "en",
      url: path,
      title: shareTitle,
      description,
      images: [{ url: image.url, width: 1200, height: 630, alt: image.alt }],
    },
    twitter: { card: "summary_large_image", title: shareTitle, description, images: [image.url] },
  };
}

/** Renders schema.org data for search engines. */
export function jsonLd(data: object) {
  return { __html: JSON.stringify(data).replace(/</g, "\\u003c") };
}
