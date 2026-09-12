import { expect, test } from "@playwright/test";

test("keeps the selected insights window through navigation", async ({ page }) => {
  await page.goto("/insights");

  const ranges = page.getByRole("tablist", { name: "Time range" });
  const last24Hours = ranges.getByRole("tab", { name: "Last 24 hours" });
  const last7Days = ranges.getByRole("tab", { name: "Last 7 days" });
  await expect(last24Hours).toHaveAttribute("aria-selected", "true", { timeout: 20_000 });

  await last7Days.click();
  await expect(last7Days).toHaveAttribute("aria-selected", "true");
  await expect(page).toHaveURL(/[?&]preset=7d/);

  await page.reload();
  await expect(last7Days).toHaveAttribute("aria-selected", "true", { timeout: 20_000 });

  await page.getByRole("link", { name: "Profile" }).filter({ visible: true }).first().click();
  await expect(page).toHaveURL(/\/dashboard/);
  await page.goBack();
  await expect(last7Days).toHaveAttribute("aria-selected", "true", { timeout: 20_000 });
});
