import { randomUUID } from "node:crypto";
import { expect, isolatedTest as test, type Page } from "./fixtures";

test.use({ accountHasUsername: false });

async function expectSavedUsername(page: Page, username: string) {
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole("link", { name: "Profile", exact: true }).first()).toBeVisible({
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

test.describe("legal acceptance", () => {
  test.use({ accountHasConsent: false, accountHasUsername: true });

  test("@smoke requires consent for an existing username and persists it after retry", async ({
    page,
  }) => {
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/onboarding\/getting-started$/);
    const checkbox = page.getByRole("checkbox");
    const continueButton = page.getByRole("button", { name: "Continue", exact: true });
    await expect(continueButton).toBeDisabled();
    await checkbox.check();
    await page.route("**/api/legal-acceptance", (route) => route.fulfill({ status: 500 }));
    await continueButton.click();
    await expect(page.getByRole("alert")).toBeVisible();
    await expect(continueButton).toBeEnabled();
    await page.unroute("**/api/legal-acceptance");
    await continueButton.click();
    await expect(page).toHaveURL(/\/dashboard$/);
    await page.reload();
    await expect(page).toHaveURL(/\/dashboard$/);
  });
});

test.describe("OAuth onboarding", () => {
  test.use({ accountHasConsent: false });

  test("@smoke returns to the authorization request after consent and username setup", async ({
    page,
  }) => {
    const callback = "http://localhost:8787/oauth/authorize?client_id=codex&state=onboarding";
    await page.route("**/oauth/authorize?*", (route) =>
      route.fulfill({ status: 200, body: "Authorization resumed" }),
    );
    await page.goto(`/onboarding?callbackUrl=${encodeURIComponent(callback)}`);
    await page.getByRole("checkbox").check();
    await page.getByRole("button", { name: "Continue", exact: true }).click();
    await page
      .getByRole("textbox", { name: "Username", exact: true })
      .fill(`oauth-${randomUUID().slice(0, 8)}`);
    await page.getByRole("button", { name: "Continue", exact: true }).click();
    await expect(page).toHaveURL(callback);
    await expect(page.getByText("Authorization resumed")).toBeVisible();
  });
});

test.describe("consent layout and keyboard", () => {
  test.use({ accountHasConsent: false });
  for (const width of [320, 390, 1280]) {
    test(`aligns wrapped consent and supports keyboard consent at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/onboarding");
      const checkbox = page.getByRole("checkbox");
      await expect(checkbox).toBeEnabled();
      const label = page.locator("label");
      const { controlY, labelY } = await checkbox.evaluate((control) => ({
        controlY: control.getBoundingClientRect().y,
        labelY: control.closest("label")?.getBoundingClientRect().y,
      }));
      expect(controlY).toBe(labelY);
      await expect(page.getByRole("button", { name: "Continue", exact: true })).toBeDisabled();
      await checkbox.focus();
      await page.keyboard.press("Space");
      await expect(checkbox).toBeChecked();
      await expect(page.getByRole("button", { name: "Continue", exact: true })).toBeEnabled();
      await page
        .context()
        .route("**/legals/**", (route) =>
          route.fulfill({ body: "Terms", contentType: "text/html" }),
        );
      const popupPromise = page.waitForEvent("popup");
      await label.getByRole("link", { name: "Terms of Service" }).click();
      const popup = await popupPromise;
      await popup.close();
      await expect(checkbox).toBeChecked();
      await page.screenshot({ path: `/tmp/consent-after-${width}.png` });
    });
  }
});
