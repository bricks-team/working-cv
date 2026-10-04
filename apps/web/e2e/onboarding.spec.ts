import { randomUUID } from "node:crypto";
import { expect, isolatedTest as test, type Page } from "./fixtures";

test.use({ accountHasUsername: false });

async function expectSavedUsername(page: Page, username: string) {
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole("button", { name: "Profile", exact: true }).first()).toBeVisible({
    timeout: 20_000,
  });
  await page.reload();
  await expect(page).toHaveURL(/\/dashboard$/);
  await page.goto("/dashboard?section=settings");
  await expect(page.getByRole("textbox", { name: "Username", exact: true })).toHaveValue(username);
}

test("@smoke saves an onboarding username and keeps it after a reload", async ({ page }) => {
  const username = `onboarding-${randomUUID().slice(0, 8)}`;
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/onboarding\/getting-started$/);
  await page.getByRole("textbox", { name: "Username", exact: true }).fill(username);
  await page.getByRole("button", { name: "Continue", exact: true }).click();

  await expectSavedUsername(page, username);
});

test("keeps onboarding open for a taken username and allows retrying", async ({ page }) => {
  await page.goto("/onboarding/getting-started");
  const usernameInput = page.getByRole("textbox", { name: "Username", exact: true });
  await usernameInput.fill("e2e-user");
  await page.getByRole("button", { name: "Continue", exact: true }).click();

  await expect(page.getByRole("alert")).toHaveText(
    "Couldn't set that username. Please try a different one.",
  );
  await expect(page).toHaveURL(/\/onboarding\/getting-started$/);
  const username = `onboarding-${randomUUID().slice(0, 8)}`;
  await usernameInput.fill(username);
  await page.getByRole("button", { name: "Continue", exact: true }).click();

  await expectSavedUsername(page, username);
});
