import { globSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

const AA = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];

const PAGES = ["/", "/sign-in", "/sign-up", "/forgot-password", "/reset-password", "/accessibility", "/guest", "/guest?skill=skill-1"];

test("every page is checked here", () => {
  const routes = globSync("src/app/**/page.tsx").map((file) => file.replace(/^src\/app|\/page\.tsx$/g, "") || "/");
  // the dashboard is the demo with someone's own data
  expect(routes.filter((route) => route !== "/dashboard" && !PAGES.includes(route))).toEqual([]);
});

async function audit(page: Page, where: string, rules?: string[]) {
  await page.evaluate(() => document.fonts.ready);
  const axe = new AxeBuilder({ page });
  const { violations } = await (rules ? axe.withRules(rules) : axe.withTags(AA)).analyze();
  expect.soft(violations.map(({ id, nodes }) => `${where}: ${id}: ${nodes.map((n) => n.target).join(" | ")}`)).toEqual([]);
}

const display = (page: Page, contrast: string, text: string) =>
  page.addInitScript(([c, t]) => {
    localStorage.setItem("skilltrack:contrast", c);
    localStorage.setItem("skilltrack:text", t);
  }, [contrast, text]);

async function openLog(page: Page) {
  await page.getByRole("button", { name: "New session" }).click();
  await page.getByRole("menuitem", { name: "Log past session" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
}

for (const theme of ["light", "dark"] as const) {
  for (const contrast of ["standard", "more"]) {
    test(`no accessibility problems, ${theme}, ${contrast} contrast`, async ({ page }) => {
      test.setTimeout(60_000);
      await page.emulateMedia({ colorScheme: theme });
      await display(page, contrast, "standard");
      const check = async (where: string) => {
        await audit(page, where);
        if (contrast === "more") await audit(page, where, ["color-contrast-enhanced"]); // 7 to 1
      };
      for (const path of PAGES) {
        await page.goto(path);
        await check(path);
      }
      await page.goto("/guest");
      await openLog(page);
      await page.getByRole("button", { name: "Add a note" }).click();
      await check("log a session");
      await page.keyboard.press("Escape");
      await expect(page.getByRole("dialog")).toBeHidden();
      for (const item of ["Accessibility", "Export your data"]) {
        await page.getByRole("button", { name: "Account menu" }).click();
        await page.getByRole("menuitem", { name: item }).click();
        await expect(page.getByRole("dialog", { name: item })).toBeVisible();
        await check(item);
        await page.keyboard.press("Escape");
        await expect(page.getByRole("dialog")).toBeHidden();
      }
      await page.getByRole("button", { name: /^Share/ }).filter({ visible: true }).first().click();
      await expect(page.getByRole("dialog", { name: "Share your progress" })).toBeVisible();
      await check("share");
      await page.keyboard.press("Escape");
      await expect(page.getByRole("dialog")).toBeHidden();
      if (await page.getByRole("navigation", { name: "Sections" }).isVisible()) {
        await page.getByRole("button", { name: "History", exact: true }).click();
        await check("history");
      }
    });
  }
}

test("the first Tab offers a way past the menus", async ({ page }) => {
  for (const path of PAGES) {
    await page.goto(path);
    await page.keyboard.press("Tab");
    const skip = page.getByRole("link", { name: "Skip to main content" });
    await expect(skip).toBeFocused();
    await expect(skip).toBeInViewport({ ratio: 1 });
    await page.keyboard.press("Enter");
    await expect(page.getByRole("main")).toBeFocused();
    expect(new URL(page.url()).hash).toBe("");
  }
});

test("a skill's page has its own title, and focus follows", async ({ page }) => {
  await page.goto("/guest");
  await expect(page).toHaveTitle("Demo · Skills Learning Tracker");
  // Playwright's phone doesn't say it is one, so it gets the desktop page first
  if (page.viewportSize()!.width < 768) await expect(page.getByRole("banner")).toBeHidden();
  const link = page.getByRole("main").locator('a[href="?skill=skill-1"]');
  const name = "Spanish";
  await link.press("Enter");
  await expect(page).toHaveTitle(`${name} · Skills Learning Tracker`);
  await expect(page.getByRole("heading", { level: 1, name })).toBeFocused();
  await page.goBack();
  await expect(page).toHaveTitle("Demo · Skills Learning Tracker");
  await expect(link).toBeFocused();

  // and a timer hands the title back
  await page.goto("/guest?skill=skill-1");
  await page.getByRole("button", { name: "Start timer" }).filter({ visible: true }).first().click();
  await expect(page).toHaveTitle(new RegExp(`^\\d+:\\d+ · ${name}$`));
  await page.getByRole("button", { name: "Discard" }).filter({ visible: true }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Discard" }).click();
  await expect(page).toHaveTitle(`${name} · Skills Learning Tracker`);
});

test("closing a dialog goes back to where it was opened", async ({ page }) => {
  await page.goto("/guest");
  await openLog(page);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "New session" })).toBeFocused();
});

test("the year calendar works with a keyboard and says what it shows", async ({ page, isMobile }) => {
  test.skip(isMobile, "phones have the month calendar");
  await page.goto("/guest");
  const calendar = page.getByRole("region", { name: "Practice calendar" });
  await expect(calendar.getByRole("status")).toHaveText(/^You practiced on \d+ days, .+ in all\. Your busiest month was \w+\.$/);
  const everything = await calendar.getByRole("status").textContent();
  await calendar.getByRole("combobox").click();
  await page.getByRole("option", { name: "Spanish" }).click();
  await expect(calendar.getByRole("status")).not.toHaveText(everything!);

  const days = calendar.locator("[data-day]");
  await days.last().focus();
  await page.keyboard.press("ArrowUp"); // the day before
  await expect(days.nth(-2)).toBeFocused();
  await page.keyboard.press("ArrowLeft");
  await expect(days.nth(-9)).toBeFocused();
});

test("contrast and text size apply at once and stay after a reload", async ({ page }) => {
  await page.goto("/guest");
  await page.getByRole("button", { name: "Account menu" }).click();
  await page.getByRole("menuitem", { name: "Accessibility" }).click();
  await page.getByText("High", { exact: true }).click();
  await page.getByText("Largest", { exact: true }).click();
  const html = page.locator("html");
  for (const reload of [false, true]) {
    if (reload) await page.reload();
    await expect(html).toHaveAttribute("data-contrast", "more");
    await expect(html).toHaveCSS("font-size", "20px");
  }
});

test("high contrast is on when the system asks for it", async ({ page }) => {
  await page.emulateMedia({ contrast: "more" });
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-contrast", "more");
});

test("the largest text fits", async ({ page, isMobile }) => {
  await display(page, "more", "largest");
  const fits = async (where: string) =>
    expect.soft(
      await page.evaluate(() =>
        [...document.querySelectorAll("body, main, section, .card, dl, dd, button, h1, h2, h3")]
          .filter((e) => e.checkVisibility() && !e.closest(".sr-only") && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== "inline")
          .filter((e) => !e.querySelector(".truncate") && !e.matches(".truncate"))
          .map((e) => `${e.tagName}.${e.className} ${e.scrollWidth}>${e.clientWidth}`),
      ),
      where,
    ).toEqual([]);
  for (const width of isMobile ? [360, 390] : [768, 1024, 1280]) {
    await page.setViewportSize({ width, height: 850 });
    for (const path of PAGES) {
      await page.goto(path);
      await fits(`${path} at ${width}`);
    }
    await page.goto("/guest");
    await openLog(page);
    await fits(`log at ${width}`);
  }
  if (isMobile) return;
  const day = await page.locator("[data-day]").first().boundingBox();
  expect(day!.width).toBeGreaterThanOrEqual(24);
});

test("reduced motion can be turned on", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/guest");
  const html = page.locator("html");
  await expect(html).toHaveAttribute("data-motion", "full");
  await page.getByRole("button", { name: "Account menu" }).click();
  await page.getByRole("menuitem", { name: "Accessibility" }).click();
  await page.getByText("Reduced", { exact: true }).click();
  await expect(html).toHaveAttribute("data-motion", "reduced");
  const moving = await page.evaluate(() => document.getAnimations().length);
  expect(moving).toBe(0);
  await page.reload();
  await expect(html).toHaveAttribute("data-motion", "reduced");
});

test("log, move between skills and read history without a mouse", async ({ page }) => {
  await page.goto("/guest");
  await page.waitForLoadState("networkidle");
  const heading = page.getByRole("main").getByRole("heading", { level: 1 });

  await page.keyboard.press("l");
  await page.getByLabel("How long?").fill("25"); // focused already
  await expect(page.getByLabel("How long?")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByText(/25m of \w+ logged/)).toBeVisible();
  await expect(page.getByRole("dialog")).toBeHidden();

  await page.keyboard.press("]");
  await expect(heading).toHaveText("Spanish");
  await expect(heading).toBeFocused();
  await page.keyboard.press("]");
  await expect(heading).toHaveText("Guitar");
  await page.keyboard.press("[");
  await expect(heading).toHaveText("Spanish");
  await page.goBack();
  await page.goBack();
  await page.goBack();
  await expect(heading).toHaveText(/Guest/);

  await page.keyboard.press("h");
  const rows = page.locator("[data-rows] button");
  await expect(rows.first()).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(rows.nth(1)).toBeFocused();
  await expect(rows.nth(1)).toBeInViewport({ ratio: 1 });
});

test("shortcuts stay out of the way of typing, and can be turned off", async ({ page }) => {
  await page.goto("/guest");
  await page.waitForLoadState("networkidle");
  await page.keyboard.press("l");
  await page.getByLabel("How long?").press("h");
  await expect(page.getByLabel("How long?")).toHaveValue("h");
  await expect(page.getByRole("dialog")).toHaveCount(1);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeHidden();

  await page.getByRole("button", { name: "Account menu" }).click();
  await page.getByRole("menuitem", { name: "Accessibility" }).click();
  await page.getByText("Off", { exact: true }).click();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeHidden();
  await page.keyboard.press("l");
  await expect(page.getByRole("dialog")).toBeHidden();
});

test("the timer and deleted sessions are announced", async ({ page }) => {
  await page.goto("/guest?skill=skill-1");
  await page.waitForLoadState("networkidle");
  const said = page.locator("[data-announcer]");
  await page.getByRole("button", { name: "Start timer" }).filter({ visible: true }).first().click();
  await expect(said).toHaveText("Spanish timer started.");
  await page.getByRole("button", { name: "Open the Spanish timer" }).filter({ visible: true }).click(); // the page behind is hidden, the announcements aren't
  await page.getByRole("dialog").getByRole("button", { name: "Pause" }).click();
  await expect(said).toHaveText("Spanish timer paused at under a minute.");
  expect(await said.evaluate((element) => Boolean(element.closest("[aria-hidden=true], [inert]")))).toBe(false);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeHidden();
  await page.getByRole("button", { name: "Resume timer" }).filter({ visible: true }).click();
  await expect(said).toHaveText(/running again/);

  await page.keyboard.press("h");
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "Delete" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click();
  await expect(said).toHaveText(/^Session deleted\./);
});
