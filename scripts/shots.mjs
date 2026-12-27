// Pictures of a page on phone and desktop, light and dark: `npm run shots -- /dashboard`.
// Uses the app from `npm run dev:fake` if it is running, or starts it. Saves to shots/.
import { spawn } from "node:child_process";
import { mkdir } from "node:fs/promises";
import { chromium } from "@playwright/test";

const path = process.argv[2] ?? "/dashboard";
const base = `http://localhost:${process.env.PORT ?? 3100}`;
const up = () => fetch(`${base}/sign-in`).then((r) => r.ok, () => false);

let server;
if (!(await up())) {
  server = spawn("node", ["scripts/fake.mjs"], { stdio: "ignore" });
  for (let i = 0; i < 60 && !(await up()); i++) await new Promise((r) => setTimeout(r, 500));
}

const browser = await chromium.launch();
try {
  await mkdir("shots", { recursive: true });
  for (const [device, width, height] of [["desktop", 1280, 850], ["phone", 390, 844]]) {
    const context = await browser.newContext({ baseURL: base, viewport: { width, height }, reducedMotion: "reduce" });
    const page = await context.newPage();
    page.on("pageerror", (error) => console.log(`page error (${device}): ${error.message}`));
    if (path.startsWith("/dashboard")) {
      await page.goto("/sign-in");
      await page.getByLabel("Email").fill("demo@example.com");
      await page.getByLabel("Password", { exact: true }).fill("practice");
      await page.getByRole("button", { name: "Sign in" }).click();
      await page.waitForURL("**/dashboard");
    }
    for (const theme of ["light", "dark"]) {
      await page.emulateMedia({ colorScheme: theme });
      await page.goto(path);
      await page.locator(".skeleton").waitFor({ state: "detached" });
      await page.evaluate(() => document.fonts.ready);
      const file = `shots/${path.replace(/\W+/g, "-").replace(/^-|-$/g, "") || "home"}-${device}-${theme}.png`;
      await page.screenshot({ path: file, style: "nextjs-portal { display: none }" }); // without the dev badge
      console.log(file);
    }
    await context.close();
  }
} finally {
  await browser.close();
  server?.kill();
}
