import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Old product links from before "one-shot" became the product word.
  async redirects() {
    return [{ source: "/sagas/:handle", destination: "/one-shots/:handle", permanent: true }];
  },
};

export default nextConfig;
