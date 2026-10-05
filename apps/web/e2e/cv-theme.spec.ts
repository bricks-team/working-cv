import { expect, isolatedTest as test, type Page } from "./fixtures";

test.use({ locale: "en-US" });

async function openThemeSettings(page: Page) {
  await page.goto("/dashboard?section=settings");
  await expect(page.locator("[data-dashboard-ready]")).toBeVisible({ timeout: 20_000 });
  await page.getByRole("tab", { name: "Theme", exact: true }).click();
  await expect(page.getByRole("figure", { name: "CV theme preview" })).toBeVisible();
}

test("keeps theme guidance in a help bubble", async ({ page }) => {
  await openThemeSettings(page);
  const scope = page.getByText("Applies to your public CV and shared links.", { exact: false });
  await expect(scope).not.toBeVisible();
  const help = page.getByRole("button", { name: "About CV themes", exact: true });
  await help.focus();
  await page.keyboard.press("Enter");
  await expect(scope).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(scope).not.toBeVisible();
  await expect(help).toBeFocused();
});

async function expectThemeSaved(page: Page) {
  await expect(page.locator('[data-snackbar-content][role="status"]')).toHaveText(
    "CV theme updated.",
  );
  await page.getByRole("button", { name: "Close notification" }).click();
}

async function expectNoHorizontalOverflow(page: Page) {
  await expect
    .poll(() =>
      page.evaluate(
        () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
      ),
    )
    .toBe(true);
}

test("saves a custom HEX background and keeps it usable on mobile after reload", async ({
  page,
}) => {
  test.setTimeout(60_000);
  await openThemeSettings(page);

  const hexColor = page.getByRole("textbox", { name: "HEX color", exact: true });
  await hexColor.fill("#123abc");
  await page.getByRole("button", { name: "Apply color", exact: true }).click();
  await expectThemeSaved(page);
  await expect(hexColor).toHaveValue("#123ABC");
  await expect(page.getByRole("figure", { name: "CV theme preview" })).toHaveCSS(
    "background-color",
    "rgb(18, 58, 188)",
  );

  await page.setViewportSize({ height: 844, width: 390 });
  await page.reload();
  await expect(page.locator("[data-dashboard-ready]")).toBeVisible({ timeout: 20_000 });
  await page.getByRole("tab", { name: "Theme", exact: true }).click();

  await expect(hexColor).toHaveValue("#123ABC");
  await expect(page.getByRole("figure", { name: "CV theme preview" })).toHaveCSS(
    "background-color",
    "rgb(18, 58, 188)",
  );
  await expectNoHorizontalOverflow(page);

  await page.getByRole("radio", { name: "Lavender", exact: true }).click();
  await expectThemeSaved(page);
  await expect(page.getByRole("radio", { name: "Lavender", exact: true })).toBeChecked();
  await expectNoHorizontalOverflow(page);
});

test("keeps PDF paper colors independent from the dark app and saved CV theme", async ({
  page,
}) => {
  test.setTimeout(60_000);
  await page.setViewportSize({ height: 844, width: 390 });
  await page.emulateMedia({ colorScheme: "dark" });
  await openThemeSettings(page);
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

  await page.getByRole("radio", { name: "Midnight", exact: true }).click();
  await expectThemeSaved(page);
  await page.getByRole("tab", { name: "Profile settings", exact: true }).click();
  await page.getByRole("button", { name: "Save as PDF", exact: true }).click();

  const dialog = page.getByRole("dialog", { name: "Choose PDF content", exact: true });
  const preview = dialog.getByRole("figure", { name: "PDF theme preview" });
  await expect(dialog).toBeVisible();
  await expect(preview).toHaveCSS("background-color", "rgb(255, 255, 255)");
  await expect(dialog.getByRole("radiogroup", { name: "Paper color", exact: true })).toBeVisible();
  await expect(dialog.getByRole("radiogroup", { name: "Decoration", exact: true })).toHaveCount(0);

  await dialog.getByRole("radio", { name: "Sand", exact: true }).click();
  await expect(dialog.getByRole("radio", { name: "Sand", exact: true })).toBeChecked();
  await expect(preview).toHaveCSS("background-color", "rgb(255, 248, 237)");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expectNoHorizontalOverflow(page);
  expect(await dialog.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true);

  await dialog.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await page.getByRole("tab", { name: "Theme", exact: true }).click();
  await expect(page.getByRole("radio", { name: "Midnight", exact: true })).toBeChecked();
});
