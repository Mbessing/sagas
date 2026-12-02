import type { MetadataRoute } from "next";
import { PRODUCTS } from "@/lib/products";
import { SITE } from "@/lib/site";

/** Every public page. The design system is left out on purpose (see robots.ts). */
export default function sitemap(): MetadataRoute.Sitemap {
  const page = (path: string, priority: number) => ({ url: `${SITE.url}${path}`, changeFrequency: "weekly" as const, priority });
  return [
    page("/", 1),
    ...PRODUCTS.map((p) => page(`/one-shots/${p.handle}`, 0.9)),
    page("/faq", 0.6),
    page("/about", 0.5),
    page("/gift", 0.4),
    page("/returns", 0.3),
    page("/terms", 0.1),
    page("/privacy", 0.1),
    page("/cookies", 0.1),
  ];
}
