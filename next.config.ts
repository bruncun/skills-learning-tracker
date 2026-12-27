import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  distDir: process.env.NEXT_DIST_DIR || ".next", // scripts/fake.mjs builds next to the normal one
  // Lets Sentry show where in our code an error happened. The code is public anyway.
  productionBrowserSourceMaps: true,
  // next dev would otherwise tell agents to start upgrades nobody asked for
  experimental: { agentUpgrade: false },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
