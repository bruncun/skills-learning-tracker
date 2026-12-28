import { readFile } from "node:fs/promises";
import { expect, type Page, test } from "@playwright/test";

/** Fresh account each time, so tests never see each other's data. */
async function signUp(page: Page, prefix = "") {
  const email = `${prefix}${crypto.randomUUID()}@example.com`;
  await page.goto("/sign-up");
  await page.getByLabel("Name").fill("Ana Test");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill("long enough");
  await page.getByRole("button", { name: "Sign up" }).click();
  await expect(page).toHaveURL("/dashboard");
  return email;
}

async function addSkill(page: Page, name: string) {
  await page.getByRole("button", { name: "Add your first skill" }).click();
  await page.getByLabel("What are you learning?").fill(name);
  await page.getByRole("button", { name: "Add skill" }).click();
}

async function logSession(page: Page, time: string) {
  await page.getByRole("button", { name: "New session" }).click();
  await page.getByRole("menuitem", { name: "Log past session" }).click();
  await page.getByLabel("How long?").fill(time);
  await page.getByRole("button", { name: `Log ${time}` }).click();
}

/** The screen updates before the database answers, so wait for the save itself before reloading. */
const sessionSaved = (page: Page) =>
  page.waitForResponse((response) => response.url().includes("/api/practice/sessions") && response.request().method() === "POST" && response.ok());

const thisWeek = (page: Page) => page.getByRole("definition").filter({ visible: true });

test("sign up, log practice, come back to it", async ({ page }) => {
  const email = await signUp(page);
  await addSkill(page, "Piano");
  const saved = sessionSaved(page);
  await logSession(page, "45m");
  await expect(page.getByText("Nice work! 45m of Piano logged.")).toBeVisible();
  await saved;

  // the server sends the practice with the page
  expect(await (await page.request.get("/dashboard")).text()).toContain("Piano");
  await page.reload();
  await expect(thisWeek(page).filter({ hasText: "45m" }).first()).toBeVisible();

  await page.getByRole("button", { name: "Account menu" }).click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  await expect(page).toHaveURL("/sign-in");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill("long enough");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(thisWeek(page).filter({ hasText: "45m" }).first()).toBeVisible();
});

test("a session that can't be saved is offered again", async ({ page }) => {
  await signUp(page);
  await addSkill(page, "Piano");
  await expect(page.getByRole("button", { name: "New session" })).toBeVisible();
  await page.waitForLoadState("networkidle");

  await page.route("**/api/practice/sessions*", (route) => route.abort());
  await logSession(page, "45m");
  await expect(page.getByRole("alert").getByText("Couldn't save your session.")).toBeVisible();
  await page.unroute("**/api/practice/sessions*");
  const saved = sessionSaved(page);
  await page.getByRole("button", { name: "Try again" }).click(); // fails if something covers it
  await saved;
  await expect(page.getByRole("button", { name: "Try again" })).toBeHidden();

  await page.reload();
  await expect(thisWeek(page).filter({ hasText: "45m" }).first()).toBeVisible();
});

test("practice logged in the demo comes along when signing up", async ({ page }) => {
  await page.goto("/guest");
  await logSession(page, "25m");
  await signUp(page);
  await expect(thisWeek(page).filter({ hasText: "25m" }).first()).toBeVisible();
});

test("a wrong password says so", async ({ page }) => {
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill("demo@example.com");
  await page.getByLabel("Password", { exact: true }).fill("not this one");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText("Invalid email or password")).toBeVisible();
});

test("a session that has ended leads to signing in", async ({ page, context }) => {
  await signUp(page);
  await context.addCookies([{ name: "__Secure-neon-auth.session_token", value: "ended", domain: "localhost", path: "/", secure: true, httpOnly: true }]);
  await page.goto("/dashboard");
  await expect(page).toHaveURL("/sign-in");
});

// one of these is always on another day than the server
for (const timezoneId of ["Pacific/Kiritimati", "Pacific/Pago_Pago"]) {
  test(`nothing moves when the practice arrives, in ${timezoneId}`, async ({ browser, baseURL }, { project }) => {
    const { viewport } = project.use;
    const context = await browser.newContext({ baseURL, viewport, timezoneId });
    const page = await context.newPage();
    await signUp(page, "slow-"); // the placeholder only shows when the database is slow
    await addSkill(page, "Piano");
    const saved = sessionSaved(page);
    await logSession(page, "45m");
    await saved;
    await page.reload();
    await expect(thisWeek(page).filter({ hasText: "45m" }).first()).toBeVisible();

    // without scripts, the practice never takes the placeholder's place
    const early = await browser.newContext({ baseURL, viewport, timezoneId, javaScriptEnabled: false, storageState: await context.storageState() });
    const placeholder = await early.newPage();
    await placeholder.goto("/dashboard");
    // React's own script would put it on the page like this
    await placeholder.locator(".skeleton").evaluate((element) => document.getElementById("B:0")!.replaceWith(...element.parentElement!.childNodes));
    await expect(placeholder.locator(".skeleton")).toBeVisible();

    const layout = (on: Page) =>
      on.locator("h1, h2, dt, .lucide-flame.size-12, [data-day], main ul > li").filter({ visible: true }).evaluateAll((all) =>
        all.map((element) => {
          const { x, y } = element.getBoundingClientRect();
          return [element.getAttribute("data-day") ?? element.tagName, Math.round(x), Math.round(y)].join(" ");
        }),
      );
    expect(await layout(placeholder)).toEqual(await layout(page));
    await early.close();
    await context.close();
  });
}

test("the demo comes from the server until it is changed, then keeps the changes", async ({ page }) => {
  const sent = async () => (await page.request.get("/guest")).text();
  await page.goto("/guest");
  expect(await sent()).toContain("AI Engineering");
  await logSession(page, "25m");
  expect(await sent()).not.toContain("AI Engineering");
  const today = thisWeek(page).first();
  const total = await today.textContent();
  await page.reload();
  await expect(today).toHaveText(total!);
});

test("forms open without the page going away", async ({ page }) => {
  await page.goto("/guest");
  await page.evaluate(() => {
    new MutationObserver(() => {
      if (document.querySelector(".skeleton")) document.title = "flashed";
    }).observe(document.body, { childList: true, subtree: true });
  });
  await page.getByRole("button", { name: "New session" }).click();
  await page.getByRole("menuitem", { name: "Log past session" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page).not.toHaveTitle("flashed");
});

test("AI writes about the week only for someone who turned it on", async ({ page }) => {
  const asked: string[] = [];
  page.on("request", (request) => request.url().includes("/api/summary") && asked.push(request.url()));
  const openInsights = async () => {
    if (page.viewportSize()!.width >= 768) return;
    const skills = page.getByRole("button", { name: "Skills", exact: true }); // on phones they are in this tab
    await expect(async () => {
      await skills.click();
      await expect(skills).toHaveAttribute("aria-current", "page", { timeout: 500 });
    }).toPass(); // the first tap can come before the page listens
  };

  await page.goto("/guest");
  await openInsights();
  await expect(page.getByText("An example, written for this demo.")).toBeVisible();
  expect(asked).toHaveLength(0);

  await page.goto("/sign-in");
  await page.getByLabel("Email").fill("demo@example.com");
  await page.getByLabel("Password", { exact: true }).fill("practice");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL("/dashboard");
  await openInsights();
  await expect(page.getByText(/^You practiced \d days? (this|last) week/).filter({ visible: true })).toBeVisible(); // the app's own words
  expect(asked).toHaveLength(0);
  await page.getByRole("button", { name: "Write it with AI" }).click();
  await expect(page.getByText(/A made-up week about \d+ sessions/)).toBeVisible();
  expect(asked).toHaveLength(1);

  await page.reload(); // still there, without asking again
  await openInsights();
  await expect(page.getByText(/A made-up week about \d+ sessions/)).toBeVisible();
  expect(asked).toHaveLength(1);
  await page.getByRole("button", { name: "Turn AI off" }).click();
  await page.reload();
  await openInsights();
  await expect(page.getByRole("button", { name: "Write it with AI" })).toBeVisible();
  expect(asked).toHaveLength(1);
});

test("the question after a session leads to its note", async ({ page }) => {
  await signUp(page);
  await addSkill(page, "Piano");
  await logSession(page, "45m");
  await page.getByRole("button", { name: "Write it down" }).click();
  await expect(page.getByLabel("Notes")).toBeFocused();
  await expect(page.getByLabel("Notes")).toHaveAccessibleDescription(/Piano.*\?$/);
  await page.getByLabel("Notes").fill("The left hand");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Session updated")).toBeVisible();
});

test("a sharing card downloads in the chosen shape", async ({ page }) => {
  await page.goto("/guest");
  await page.getByRole("button", { name: /^Share/ }).click();
  await page.getByText("Streak", { exact: true }).click();
  await expect(page.getByRole("img", { name: /^My streak.*8 days in a row/ })).toBeVisible();
  await page.getByText("Wide", { exact: true }).click();
  const card = (await page.locator("canvas").boundingBox())!;
  const box = (await page.locator("canvas").locator("..").boundingBox())!;
  expect(card.width / card.height).toBeCloseTo(1200 / 675, 1);
  expect(card.y >= box.y && card.y + card.height <= box.y + box.height && card.width <= box.width).toBe(true);
  const downloading = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download" }).click();
  const file = await downloading;
  expect(file.suggestedFilename()).toBe("streak-current-wide.png");
  const png = await readFile(await file.path());
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 675]);
});

test("practice exports as a spreadsheet file", async ({ page }) => {
  await signUp(page);
  await addSkill(page, "Piano");
  await logSession(page, "45m");
  await page.getByRole("button", { name: "Account menu" }).click();
  await page.getByRole("menuitem", { name: "Export your data" }).click();
  const downloading = page.waitForEvent("download");
  await page.getByRole("button", { name: /CSV/ }).click();
  const csv = await readFile(await (await downloading).path(), "utf8");
  expect(csv).toMatch(/^\uFEFFDate,Skill,Minutes,Notes\r\n\d{4}-\d{2}-\d{2},Piano,45,\r\n$/);
});

test("extending a streak is celebrated, without moving the page or logging twice", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await signUp(page);
  await addSkill(page, "Piano");
  await page.getByRole("button", { name: "New session" }).click();
  await page.getByRole("menuitem", { name: "Log past session" }).click();
  await page.getByLabel("How long?").fill("45m");
  await page.getByRole("button", { name: "Yesterday" }).click();
  await page.getByRole("button", { name: "Log 45m" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);

  const streak = page.getByRole("region", { name: "Streak" });
  const before = await streak.boundingBox();
  await page.getByRole("button", { name: "New session" }).click();
  await page.getByRole("menuitem", { name: "Log past session" }).click();
  await page.getByLabel("How long?").fill("1h");
  // a second Enter arrives while the form is on its way out
  await page.getByLabel("How long?").press("Enter");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("status").getByText("2 days in a row.")).toBeVisible();
  await expect(thisWeek(page).filter({ hasText: /^(1h|1h 45m)$/ }).first()).toBeVisible(); // counted up to
  await expect(page.getByRole("button", { name: /Piano.*1h.*Today/ })).toHaveCount(test.info().project.name === "desktop" ? 1 : 0);
  expect(await streak.boundingBox()).toEqual(before);
});

test("what was logged after the sign-in expired is saved after signing in again", async ({ page, context }) => {
  const email = await signUp(page);
  await addSkill(page, "Piano");
  await expect(page.getByRole("button", { name: "New session" })).toBeVisible();
  await page.waitForLoadState("networkidle");
  await context.addCookies([{ name: "__Secure-neon-auth.session_token", value: "ended", domain: "localhost", path: "/", secure: true, httpOnly: true }]);
  await logSession(page, "45m");
  await expect(page).toHaveURL("/sign-in"); // stays put if the browser asks whether to leave

  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill("long enough");
  const saved = sessionSaved(page);
  await page.getByRole("button", { name: "Sign in" }).click();
  await saved;
  await page.reload();
  await expect(thisWeek(page).filter({ hasText: "45m" }).first()).toBeVisible();
});
