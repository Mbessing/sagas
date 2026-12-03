import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/design-system", "/api/", "/manual"] },
    sitemap: `${SITE.url}/sitemap.xml`,
  };
}
