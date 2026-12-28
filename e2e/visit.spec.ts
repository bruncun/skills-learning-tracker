import { readFile } from "node:fs/promises";
import { expect, type Page, test } from "@playwright/test";
import { ROOM } from "../src/lib/summary";
import { chooseInAccountMenu, openLog, signIn } from "./helpers";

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
  await openLog(page);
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

  await chooseInAccountMenu(page, "Sign out");
  await expect(page).toHaveURL("/sign-in");
  await signIn(page, email, "long enough");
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
  await signIn(page, "demo@example.com", "not this one");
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
    await placeholder.locator(".skeleton[inert]").evaluate((element) => document.getElementById("B:0")!.replaceWith(...element.parentElement!.childNodes));
    await expect(placeholder.locator(".skeleton[inert]")).toBeVisible();

    const layout = (on: Page) =>
      on.locator("h1, h2, dt, .flare, [data-day], main ul > li").filter({ visible: true }).evaluateAll((all) =>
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

test("bars float clear of the screen's edges, at the bottom of the page too", async ({ page, isMobile }) => {
  test.skip(!isMobile, "about Safari on iPhones");
  for (const path of ["/guest", "/guest?skill=skill-1"]) {
    await page.goto(path);
    // this browser doesn't call itself a phone, so the server sends the desktop page first
    await expect(page.getByRole("banner")).toBeHidden();
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
    const { edges, covered } = await page.evaluate(() => {
      const visible = [...document.querySelectorAll<HTMLElement>("body *")].filter((e) => e.checkVisibility());
      const bars = visible.filter((e) => ["fixed", "sticky"].includes(getComputedStyle(e).position) && e.getBoundingClientRect().height > 1 && getComputedStyle(e).pointerEvents !== "none");
      const top = Math.min(...bars.map((e) => e.getBoundingClientRect().top));
      const last = Math.max(...visible.filter((e) => e.matches("main .card, main button")).map((e) => e.getBoundingClientRect().bottom));
      return {
        edges: bars.map((e) => e.getBoundingClientRect()).filter((b) => b.left < 8 || b.top < 8 || innerWidth - b.right < 8 || innerHeight - b.bottom < 8).length,
        covered: last > top,
      };
    });
    expect({ edges, covered }, path).toEqual({ edges: 0, covered: false });
  }
});

test("the dashboards fit a laptop's window", async ({ page, isMobile }) => {
  test.skip(isMobile, "phones scroll");
  await page.setViewportSize({ width: 1440, height: 800 });
  for (const path of ["/guest", "/guest?skill=skill-1"]) {
    await page.goto(path);
    expect(await page.evaluate(() => document.documentElement.scrollHeight), path).toBeLessThanOrEqual(800);
  }
});

test("a long history scrolls inside its tile", async ({ page, isMobile }) => {
  test.skip(isMobile, "phones list one day at a time");
  await page.goto("/guest");
  const height = () => page.evaluate(() => document.documentElement.scrollHeight);
  const before = await height();
  const rows = page.getByRole("region", { name: "Recent sessions" }).getByRole("listitem");
  const shown = await rows.count();
  await page.getByRole("button", { name: "Show more" }).click();
  expect(await rows.count()).toBeGreaterThan(shown);
  expect(await height()).toBe(before);
});

test("more skills go to the side, not down the page", async ({ page, isMobile }) => {
  test.skip(isMobile, "the button to add one is on another tab");
  await page.goto("/guest");
  const height = () => page.evaluate(() => document.documentElement.scrollHeight);
  const before = await height();
  for (const name of ["Piano", "Chess", "Drawing"]) {
    await page.getByRole("button", { name: "Add skill" }).click();
    await page.getByLabel("What are you learning?").fill(name);
    await page.getByRole("dialog").getByRole("button", { name: "Add skill" }).click();
    await expect(page.getByRole("link", { name })).toBeInViewport({ ratio: 1 });
  }
  expect(await height()).toBe(before);
  // sideways only, and pointing at one moves nothing
  const list = page.getByRole("region", { name: "Skills" }).getByRole("list");
  const size = () => list.evaluate((el) => [el.scrollHeight - el.clientHeight, el.getBoundingClientRect().height, getComputedStyle(el).overflowY]);
  const still = await size();
  expect(still[0]).toBe(0);
  await list.getByRole("listitem").last().hover();
  await page.waitForTimeout(300);
  expect(await size()).toEqual(still);
  await page.getByRole("button", { name: "Earlier skills" }).click();
  await expect(page.getByRole("main").getByRole("link", { name: "Spanish" })).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole("button", { name: "Earlier skills" })).toBeDisabled();
});

test("forms open without the page going away", async ({ page }) => {
  await page.goto("/guest");
  await page.evaluate(() => {
    new MutationObserver(() => {
      if (document.querySelector(".skeleton")) document.title = "flashed";
    }).observe(document.body, { childList: true, subtree: true });
  });
  await openLog(page);
  await expect(page).not.toHaveTitle("flashed");
});

test("AI writes about the week, and the app does when it can't", async ({ page }) => {
  const asked: string[] = [];
  page.on("request", (request) => request.url().includes("/api/summary") && asked.push(request.url()));
  const week = page.getByRole("region", { name: "Your week" }).filter({ visible: true });
  await page.goto("/guest");
  await expect(week).toContainText(/last week/);
  expect(asked).toHaveLength(0); // the demo sends nothing
  // a streak that ends today is said once, where it can be kept
  await expect(page.getByRole("region", { name: "Practice next" }).filter({ visible: true })).toContainText(/Practice \w+ today/);
  await expect(week).not.toContainText("streak");

  await signUp(page);
  await addSkill(page, "Piano");
  const saved = sessionSaved(page);
  await logSession(page, "45m");
  await expect(week).toContainText("This is your first week.");
  await saved;
  await page.reload();
  await expect(week).toContainText("Made up by the stand-in.");
  await page.reload(); // still there, without asking again
  await expect(week).toContainText("Made up by the stand-in.");
  expect(asked).toHaveLength(1);

  await page.evaluate(() => sessionStorage.clear());
  await page.reload(); // in a new tab too: the server sends what AI wrote with the page
  await expect(week).toContainText("Made up by the stand-in.");
  expect(await (await page.request.get("/dashboard")).text()).toContain(">Made up by the stand-in.");
  expect(asked).toHaveLength(1);

  // about new practice, AI can't answer
  const savedMore = sessionSaved(page);
  await logSession(page, "15m");
  await savedMore;
  await page.route("**/api/summary", (route) => route.abort());
  await page.reload();
  await expect(week.getByText("This is your first week.")).toBeVisible();
  await expect(week).not.toContainText("stand-in");
});

test("nothing moves when AI's words arrive, however long", async ({ page }) => {
  const words = (length: number) => "You kept a steady rhythm across several skills and one of them took most of your time while two others waited for their turn at the weekend, as they did before.".slice(0, length);
  let arrive = () => {};
  const asked = new Promise<void>((done) => (arrive = done));
  await page.route("**/api/summary", async (route) => {
    await asked;
    await route.fulfill({ json: { week: words(ROOM.week), nudge: words(ROOM.nudge), patterns: {}, questions: {}, milestones: {} } });
  });
  const layout = () => page.locator("main h2, main li").filter({ visible: true }).evaluateAll((all) => all.map((element) => Math.round(element.getBoundingClientRect().y)));
  const written = page.getByRole("region", { name: "Your week" }).getByText(words(ROOM.week)).filter({ visible: true });
  await signUp(page, "demo"); // its own account, which AI has not written about yet
  await expect(written).toBeHidden();
  const before = await layout();
  arrive();
  await expect(written).toBeVisible();
  expect(await layout()).toEqual(before);
});

test("the demo says so, with a timer running too", async ({ page }) => {
  await page.goto("/guest");
  const notice = page.getByText("Made-up data. Change anything.").filter({ visible: true });
  await expect(notice).toBeVisible();
  await page.getByRole("button", { name: "New session" }).click();
  await page.getByRole("menuitem", { name: "Start timer" }).click();
  await page.getByRole("button", { name: "Start a Spanish timer" }).filter({ visible: true }).last().click();
  await expect(page.getByRole("button", { name: "Finish and log" })).toBeVisible();
  await expect(notice).toBeVisible();
});

test("a milestone comes with what AI wrote ahead", async ({ page }) => {
  await signUp(page);
  await addSkill(page, "Piano");
  for (const time of ["24h", "20h"]) {
    const saved = sessionSaved(page);
    await logSession(page, time);
    await saved;
  }
  await page.reload();
  await expect(page.getByText("Made up by the stand-in.").filter({ visible: true })).toBeVisible();
  await logSession(page, "6h");
  await expect(page.getByText(/^You've reached 50 hours of Piano\. Made up by the stand-in/)).toBeVisible();
});

test("a session on another day is picked in the calendar", async ({ page }) => {
  await page.goto("/guest");
  await page.getByRole("button", { name: "New session" }).click();
  await page.getByRole("menuitem", { name: "Log past session" }).click();
  await page.getByRole("button", { name: "Another day" }).click();
  const calendar = page.getByRole("dialog", { name: "Choose a date" });
  await calendar.getByRole("button", { name: "Go to the Previous Month" }).click();
  await calendar.getByRole("button", { name: /\b10\b/ }).click();
  await expect(calendar).toBeHidden();
  await expect(page.getByRole("button", { name: /\b10\b/, pressed: true })).toBeVisible();
});

test("the note field asks a question of its own for each skill", async ({ page }) => {
  await page.goto("/guest");
  await openLog(page);
  const form = page.getByRole("dialog");
  const questionFor = async (skill: string) => {
    await form.getByText(skill, { exact: true }).click();
    return form.locator("label[for=note]").textContent();
  };
  expect(await questionFor("Spanish")).not.toBe(await questionFor("Guitar"));
  await expect(page.getByRole("button", { name: "Log session", exact: true })).toBeInViewport({ ratio: 1 });
});

test("a skill's page has its habit, and a goal to start with", async ({ page }) => {
  await page.goto("/guest");
  await page.getByRole("link", { name: /^TypeScript/ }).filter({ visible: true }).first().click();
  await expect(page.getByRole("region", { name: "Trend" })).toContainText("You practice");
  const goal = page.getByRole("region", { name: /goal/i });
  await expect(goal).toContainText(/Lately you practice about .+ a week/);
  await goal.getByRole("button", { name: "Set this goal" }).click();
  await expect(goal.getByRole("heading", { name: "Weekly goal" })).toBeFocused();
  await expect(goal).toContainText("this week");
});

test("a sharing card downloads in the chosen shape", async ({ page }) => {
  await page.goto("/guest");
  await page.getByRole("button", { name: /^Share/ }).click();
  await page.getByText("Month", { exact: true }).click();
  await expect(page.getByRole("img", { name: /^My month.*practiced on/ })).toBeVisible();
  await page.getByText("Wide", { exact: true }).click();
  const card = (await page.locator("canvas").boundingBox())!;
  const box = (await page.locator("canvas").locator("..").boundingBox())!;
  expect(card.width / card.height).toBeCloseTo(1200 / 675, 1);
  expect(card.y >= box.y && card.y + card.height <= box.y + box.height && card.width <= box.width).toBe(true);
  const downloading = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download" }).click();
  const file = await downloading;
  expect(file.suggestedFilename()).toBe("month-wide.png");
  const png = await readFile(await file.path());
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 675]);
});

test("sharing hands a streak or a milestone card to another app, and downloading stays possible", async ({ page }) => {
  await page.addInitScript(() => {
    navigator.canShare = () => true;
    navigator.share = async (data) => {
      document.title = data?.files?.map(({ name, size }) => `${name} ${size > 10_000 ? "drawn" : "empty"}`).join() ?? "";
    };
  });
  await page.goto("/guest");
  await page.evaluate(() => {
    const day = (ago: number) => new Date(Date.now() - ago * 86_400_000 - new Date().getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
    const skills = [{ id: "a", name: "Guitar", color: "#7c3aed", goal_type: null, goal_hours: null, created_at: "2026-01-01" }];
    const sessions = Array.from({ length: 31 }, (_, i) => ({ id: `${i}`, skill_id: "a", duration_minutes: 100, practiced_on: day(i), notes: null, created_at: "2026-01-01" }));
    sessionStorage.setItem("skilltrack:guest", JSON.stringify({ skills, sessions, savedOn: day(0) }));
  });
  await page.reload();
  await page.getByRole("button", { name: /^Share/ }).click();
  const dialog = page.getByRole("dialog");
  for (const [kind, words] of [["Streak", /^30-day streak reached.*31 days in a row/], ["Milestone", /^Milestone reached.*50h of Guitar/]] as const) {
    await dialog.getByText(kind, { exact: true }).click();
    await expect(dialog.getByRole("img", { name: words })).toBeVisible();
    await dialog.getByRole("button", { name: "Share", exact: true }).click();
    await expect(page).toHaveTitle(`${kind.toLowerCase()}-square.png drawn`);
  }
  await expect(dialog.getByRole("button", { name: "Download" })).toBeVisible();
});

test("practice exports as a spreadsheet file", async ({ page }) => {
  await signUp(page);
  await addSkill(page, "Piano");
  await logSession(page, "45m");
  await chooseInAccountMenu(page, "Export your data");
  const downloading = page.waitForEvent("download");
  await page.getByRole("button", { name: /CSV/ }).click();
  const csv = await readFile(await (await downloading).path(), "utf8");
  expect(csv).toMatch(/^\uFEFFDate,Skill,Minutes,Notes\r\n\d{4}-\d{2}-\d{2},Piano,45,\r\n$/);
});

test("extending a streak is celebrated, without moving the page or logging twice", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await signUp(page);
  await addSkill(page, "Piano");
  await openLog(page);
  await page.getByLabel("How long?").fill("45m");
  await page.getByRole("button", { name: "Yesterday" }).click();
  await page.getByRole("button", { name: "Log 45m" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);

  const streak = page.getByRole("region", { name: "Streak" });
  const before = await streak.boundingBox();
  await openLog(page);
  await page.getByLabel("How long?").fill("1h");
  // two quick presses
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

test("going back from a skill returns to the same place, past other skills too", async ({ page }) => {
  await page.setViewportSize({ width: page.viewportSize()!.width, height: 500 });
  await page.goto("/guest");
  await page.waitForLoadState("networkidle"); // keys work once the page has started
  await page.evaluate(() => scrollTo(0, 200));
  await page.getByRole("main").getByRole("link", { name: "Spanish" }).evaluate((link: HTMLElement) => link.click());
  await expect(page.getByRole("heading", { level: 1, name: "Spanish" })).toBeVisible();
  await page.keyboard.press("]");
  await expect(page.getByRole("heading", { level: 1, name: "Guitar" })).toBeVisible();
  await page.getByRole("link", { name: "Back to dashboard" }).click();
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(200);
});

test("a timer in the demo leaves the real one alone", async ({ page }) => {
  await signUp(page);
  await addSkill(page, "Piano");
  await page.getByRole("button", { name: "New session" }).click();
  await page.getByRole("menuitem", { name: "Start timer" }).click();
  await expect(page.getByRole("button", { name: "Finish and log" })).toBeVisible();
  await page.goto("/guest");
  await expect(page.getByRole("button", { name: "Finish and log" })).toBeHidden();
  await page.getByRole("button", { name: /^Start timer for/ }).click();
  await expect(page.getByRole("button", { name: "Finish and log" })).toBeVisible();
  await page.goto("/dashboard");
  await expect(page.getByRole("button", { name: "Open the Piano timer" })).toBeVisible();
});

test("a weekly goal can't be longer than a week", async ({ page }) => {
  await signUp(page);
  await page.getByRole("button", { name: "Add your first skill" }).click();
  await page.getByLabel("What are you learning?").fill("Piano");
  await page.getByText("Weekly", { exact: true }).click();
  await page.getByLabel("Goal in hours").fill("169");
  await page.getByRole("button", { name: "Add skill" }).click();
  await expect(page.getByText("Enter at most 168 hours.")).toBeVisible();
});

test("the largest text fits on a small phone", async ({ page, isMobile }) => {
  test.skip(!isMobile, "about phones");
  await page.setViewportSize({ width: 320, height: 640 });
  await page.addInitScript(() => localStorage.setItem("skilltrack:text", "largest"));
  await page.goto("/guest");
  await expect(page.getByRole("banner")).toBeHidden(); // the phone page is up
  const streak = page.getByRole("region", { name: "Streak" });
  const right = async (on: typeof streak) => { const box = (await on.boundingBox())!; return box.x + box.width; };
  expect(await right(streak.getByRole("definition"))).toBeLessThan(await right(streak));
  // the whole name, not cut to nothing
  expect(await page.getByRole("main").getByRole("link", { name: "Spanish" }).evaluate((link) => link.scrollWidth - link.clientWidth)).toBe(0);
});
