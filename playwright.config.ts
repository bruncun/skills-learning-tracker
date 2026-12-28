import { defineConfig } from "@playwright/test";

const port = process.env.PORT ?? "3100";

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  workers: process.env.CI || process.env.CLAUDE_CODE_REMOTE ? "100%" : undefined, // nothing else needs those machines
  forbidOnly: Boolean(process.env.CI),
  reporter: "line",
  timeout: 20_000,
  use: { baseURL: `http://localhost:${port}`, trace: "retain-on-failure", reducedMotion: "reduce" },
  projects: [
    { name: "desktop", use: { viewport: { width: 1280, height: 850 } } },
    { name: "phone", use: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } },
  ],
  webServer: {
    command: "node scripts/fake.mjs --built",
    url: `http://localhost:${port}/sign-in`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    env: { PORT: port },
  },
});
