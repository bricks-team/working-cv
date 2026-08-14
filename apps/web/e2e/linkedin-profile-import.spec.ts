import { expect, test } from "@playwright/test";

test("reviews a LinkedIn archive locally on desktop and mobile", async ({ page }) => {
  const consoleErrors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") consoleErrors.push(message.text());
  });
  page.on("pageerror", (error) => consoleErrors.push(error.message));

  await page.route("**/api/auth/list-accounts", (route) =>
    route.fulfill({
      body: JSON.stringify([
        { accountId: "linkedin-member", id: "linkedin-account", providerId: "linkedin" },
      ]),
      contentType: "application/json",
      status: 200,
    }),
  );

  await page.goto("/dashboard?section=settings");
  const importButton = page.getByRole("button", { name: "Import archive" });
  await expect(importButton).toBeVisible({ timeout: 20_000 });
  const desktopImportBox = await importButton.boundingBox();
  await page.getByLabel("Choose a LinkedIn archive file").setInputFiles({
    buffer: Buffer.from(
      "Company Name,Title,Started On,Finished On,Location\nAcme,Engineer,2024-01,,Seoul",
    ),
    mimeType: "text/csv",
    name: "Positions.csv",
  });

  const dialog = page.getByRole("dialog", { name: "Review LinkedIn data" });
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText("read only in this browser");
  await expect(dialog).toContainText("without an employment type");

  const employmentType = dialog.getByRole("combobox", { name: "Employment type" });
  await expect(employmentType).toHaveText("Full-time");
  const desktopDialogBox = await dialog.boundingBox();
  const desktopSelectBox = await employmentType.boundingBox();
  expect(desktopDialogBox?.height).toBeLessThanOrEqual(900 - 32);
  expect(desktopDialogBox?.width).toBeLessThanOrEqual(672);
  expect(desktopSelectBox?.height).toBeLessThan(desktopImportBox?.height ?? 0);

  await page.setViewportSize({ height: 844, width: 390 });
  const mobileDialogBox = await dialog.boundingBox();
  expect(mobileDialogBox?.height).toBeLessThanOrEqual(844 - 32);
  expect(mobileDialogBox?.width).toBeLessThanOrEqual(390 - 32);
  await expect(dialog.getByRole("button", { name: "Import selected" })).toBeVisible();
  expect(consoleErrors).toEqual([]);
});
