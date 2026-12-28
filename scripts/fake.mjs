// Runs the app against scripts/fake-neon.mjs: `npm run dev:fake`, or `--built` for a production build.
import { spawn, spawnSync } from "node:child_process";

const appPort = process.env.PORT ?? "3100";
const neonPort = String(Number(appPort) + 1000);
const env = {
  ...process.env,
  FAKE_NEON_PORT: neonPort,
  NEXT_PUBLIC_NEON_AUTH_URL: `http://localhost:${neonPort}/auth`,
  NEXT_PUBLIC_NEON_DATA_API_URL: `http://localhost:${neonPort}/data`,
  AI_GATEWAY_URL: `http://localhost:${neonPort}/ai`,
  AI_GATEWAY_API_KEY: "fake",
  NEXT_DIST_DIR: ".next-e2e", // apart from .next, so it can run next to `npm run dev` or a build
};
const next = "node_modules/next/dist/bin/next";
const built = process.argv.includes("--built");

if (built) {
  const build = spawnSync("node", [next, "build"], { env, encoding: "utf8" });
  if (build.status !== 0) {
    console.error(build.stdout + build.stderr);
    process.exit(1);
  }
}
const running = [
  spawn("node", ["scripts/fake-neon.mjs"], { env, stdio: "inherit" }),
  spawn("node", [next, built ? "start" : "dev", "-p", appPort], { env, stdio: "inherit" }),
];
const stop = () => running.forEach((child) => child.kill());
running.forEach((child) => child.on("exit", stop));
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
