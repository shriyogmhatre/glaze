import type { NextConfig } from "next";
const mediaBase = process.env.R2_PUBLIC_BASE_URL;
const config: NextConfig = {
  poweredByHeader: false,
  turbopack: { root: process.cwd() },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.convex.cloud",
        pathname: "/api/storage/**",
      },
      ...(mediaBase
        ? [
            {
              protocol: "https" as const,
              hostname: new URL(mediaBase).hostname,
              pathname: `${new URL(mediaBase).pathname.replace(/\/$/, "")}/**`,
            },
          ]
        : []),
    ],
    formats: ["image/avif", "image/webp"],
  },
};
export default config;
