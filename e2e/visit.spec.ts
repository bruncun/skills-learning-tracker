import { expect, type Page, test } from "@playwright/test";

/** Fresh account each time, so tests never see each other's data. */
async function signUp(page: Page) {
  const email = `${crypto.randomUUID()}@example.com`;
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
