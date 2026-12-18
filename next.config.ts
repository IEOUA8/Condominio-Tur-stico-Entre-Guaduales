import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    loader: "custom",
    loaderFile: "./static-image-loader.ts",
    deviceSizes: [640, 960, 1440, 1920],
    imageSizes: [128, 320],
  },
  async headers() {
    return [{ source: "/prepared-images/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] }];
  },
};

export default nextConfig;
