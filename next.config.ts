import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Sentry uses these to show where in our code an error happened. scripts/source-maps.sh
  // uploads them after the build and deletes them, so they are never public.
  productionBrowserSourceMaps: Boolean(process.env.SENTRY_AUTH_TOKEN),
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
