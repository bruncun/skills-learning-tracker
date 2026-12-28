import { expect, type Page } from "@playwright/test";

/** The account that already has practice (scripts/fake-neon.mjs). */
export async function signIn(page: Page, email = "demo@example.com", password = "practice") {
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
}

export async function openLog(page: Page) {
  await page.getByRole("button", { name: "New session" }).click();
  await page.getByRole("menuitem", { name: "Log past session" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
}

export async function chooseInAccountMenu(page: Page, item: string) {
  await page.getByRole("button", { name: "Account menu" }).click();
  await page.getByRole("menuitem", { name: item }).click();
}
