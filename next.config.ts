import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // AVIF first (about half the size of WebP for the big hero cut-out), WebP as the fallback.
  images: { formats: ["image/avif", "image/webp"] },
  // The manual builder reads content/manuals at request time, so ship those files with its routes.
  outputFileTracingIncludes: {
    "/manual": ["./content/manuals/**"],
    "/manual/**": ["./content/manuals/**"],
    "/api/manual/**": ["./content/manuals/**"],
  },
  // Old product links from before "one-shot" became the product word.
  async redirects() {
    return [{ source: "/sagas/:handle", destination: "/one-shots/:handle", permanent: true }];
  },
};

export default nextConfig;
