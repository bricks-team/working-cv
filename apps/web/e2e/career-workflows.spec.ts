import { expect, test, type Page } from "./fixtures";

async function saveProfile(page: Page, displayName: string) {
  await page.goto("/dashboard?section=profile");
  await page.getByLabel("Display name").fill(displayName);
  await page.getByLabel("Headline").fill("Engineer");
  await page.getByRole("button", { name: "Save profile", exact: true }).click();
  await expect(page.getByText("Profile saved.", { exact: true })).toBeVisible();
}

async function openSettings(page: Page) {
  await page.goto("/dashboard?section=settings");
  await expect(page.getByRole("button", { name: "Save username", exact: true })).toBeVisible();
}

test("@smoke previews and restores a named version and a portable backup without publishing", async ({
  page,
}, testInfo) => {
  await saveProfile(page, "Version A");
  await page.getByRole("button", { name: "Preview CV", exact: true }).click();
  const preview = page.getByRole("dialog", { name: "Preview CV", exact: true });
  await expect(preview.getByRole("heading", { name: "Version A", exact: true })).toBeVisible();
  await preview.getByRole("button", { name: "Close preview", exact: true }).last().click();

  await openSettings(page);
  await page.getByLabel("Version name").fill("Engineering application");
  await page.getByRole("button", { name: "Save current version", exact: true }).click();
  await expect(page.getByText("Engineering application", { exact: true })).toBeVisible();
  await page.screenshot({
    path: testInfo.outputPath("career-workflows-desktop.png"),
    fullPage: true,
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({
    path: testInfo.outputPath("career-workflows-mobile.png"),
    fullPage: true,
  });
  await page.setViewportSize({ width: 1280, height: 720 });

  await saveProfile(page, "Version B");
  await openSettings(page);
  await page.getByRole("button", { name: "Preview and apply", exact: true }).click();
  await expect(preview.getByRole("heading", { name: "Version A", exact: true })).toBeVisible();
  await preview.getByRole("button", { name: "Replace private draft", exact: true }).click();
  await expect(preview).toBeHidden();
  await expect(page.getByRole("combobox", { name: "Who can see it" })).toHaveText("Only me");
  await page.getByRole("tab", { name: "History", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Preview and restore", exact: true }).first(),
  ).toBeVisible();

  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download JSON", exact: true }).click();
  const download = await downloadPromise;
  const stream = await download.createReadStream();
  const chunks = await stream.toArray();
  const backup = Buffer.concat(chunks);
  expect(JSON.parse(backup.toString("utf8"))).toMatchObject({
    format: "working-cv-account-export",
    version: 2,
  });

  await saveProfile(page, "Version C");
  await openSettings(page);
  await page.getByRole("tab", { name: "Restore backup", exact: true }).click();
  await page
    .getByLabel("Backup JSON file")
    .setInputFiles({ name: "backup.json", mimeType: "application/json", buffer: backup });
  await expect(preview.getByRole("heading", { name: "Version A", exact: true })).toBeVisible();
  await preview.getByRole("button", { name: "Replace private draft", exact: true }).click();
  await expect(preview).toBeHidden();
  await expect(page.getByRole("combobox", { name: "Who can see it" })).toHaveText("Only me");
  await page.goto("/dashboard?section=profile");
  await expect(page.getByLabel("Display name")).toHaveValue("Version A");
});
