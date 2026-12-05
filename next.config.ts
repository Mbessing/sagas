import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // AVIF first (about half the size of WebP for the big hero cut-out), WebP as the fallback.
  // Chrome for Export PDF: loaded from node_modules at run time, not bundled.
  serverExternalPackages: ["@sparticuz/chromium", "playwright-core"],
  images: { formats: ["image/avif", "image/webp"] },
  // The manual builder reads content/manuals at request time, so ship those files with its routes.
  outputFileTracingIncludes: {
    "/manual": ["./content/manuals/**"],
    "/manual/**": ["./content/manuals/**"],
    "/api/manual/**": ["./content/manuals/**"],
    // Export PDF runs Chrome on the server: ship the packed Chromium with that route.
    // playwright-core reads files (browsers.json …) that the tracer can't see, so ship the whole package.
    "/api/manual/\\[slug\\]/pdf": ["./node_modules/@sparticuz/chromium/**", "./node_modules/playwright-core/**"],
  },
  // Old product links from before "one-shot" became the product word.
  async redirects() {
    return [{ source: "/sagas/:handle", destination: "/one-shots/:handle", permanent: true }];
  },
};

export default nextConfig;
