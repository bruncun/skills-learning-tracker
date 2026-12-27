import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Lets Sentry show where in our code an error happened. The code is public anyway.
  productionBrowserSourceMaps: true,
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
