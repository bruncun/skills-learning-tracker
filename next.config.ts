import type { NextConfig } from "next";
import { AUTH_PATH, NEON_AUTH_URL } from "./src/lib/neon-urls";

const nextConfig: NextConfig = {
  async rewrites() {
    return [{ source: `${AUTH_PATH}/:path*`, destination: `${NEON_AUTH_URL}/:path*` }];
  },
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
