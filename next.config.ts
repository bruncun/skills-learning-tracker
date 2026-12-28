import type { NextConfig } from "next";

const SESSION = { type: "cookie", key: "__Secure-neon-auth.session_token" } as const;

const nextConfig: NextConfig = {
  // pages are static, with the parts that depend on the person streamed in
  cacheComponents: true,
  partialPrefetching: true,
  // decided before any page is sent, so nobody sees one that isn't for them
  redirects: async () => [
    ...["/", "/sign-in", "/sign-up"].map((source) => ({ source, has: [SESSION], destination: "/dashboard", permanent: false })),
    { source: "/dashboard", missing: [SESSION], destination: "/sign-in", permanent: false },
  ],
  distDir: process.env.NEXT_DIST_DIR || ".next", // scripts/fake.mjs builds next to the normal one
  // Lets Sentry show where in our code an error happened. The code is public anyway.
  productionBrowserSourceMaps: true,
  // next dev would otherwise add its own instructions to AGENTS.md, and suggest upgrades nobody asked for
  agentRules: false,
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
