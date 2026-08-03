import { expect, test } from "@playwright/test";
import { DASHBOARD_LAYOUT_PARITY_TOLERANCE_PX } from "../src/app/(protected)/dashboard/_components/dashboard-layout-measurement";

async function unlockDashboard(page: import("@playwright/test").Page) {
  const profileButton = page.getByRole("button", { name: "Profile" }).first();
  await expect(profileButton).toBeVisible({ timeout: 20_000 });
}

async function readPanelHeight(page: import("@playwright/test").Page, selector: string) {
  return page
    .locator(selector)
    .first()
    .evaluate((element) => element.getBoundingClientRect().height);
}

function desktopSections(page: import("@playwright/test").Page) {
  return page.locator('nav[aria-label="CV sections"]').first();
}

test("keeps the profile panel skeleton within the loaded panel height budget", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.route("**/api/graphql", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1_500));
    await route.continue();
  });

  await page.goto("/dashboard");

  const skeletonPanel = page.locator("[data-dashboard-skeleton-panel]");
  await expect(skeletonPanel).toBeVisible();
  const skeletonHeight = await readPanelHeight(page, "[data-dashboard-skeleton-panel]");

  await unlockDashboard(page);

  const loadedPanel = page.locator(
    '[data-dashboard-layout-panel][data-dashboard-layout-section="profile"]',
  );
  await expect(loadedPanel).toBeVisible();
  const loadedHeight = await readPanelHeight(
    page,
    '[data-dashboard-layout-panel][data-dashboard-layout-section="profile"]',
  );

  expect(
    Math.abs(skeletonHeight - loadedHeight),
    `skeleton=${skeletonHeight}px loaded=${loadedHeight}px`,
  ).toBeLessThanOrEqual(DASHBOARD_LAYOUT_PARITY_TOLERANCE_PX);
});

test("keeps section transition skeletons aligned with loaded list panels", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/dashboard");
  await unlockDashboard(page);

  await desktopSections(page).getByRole("button", { name: "Projects", exact: true }).click();
  await expect(page.locator('[data-dashboard-layout-section="projects"]')).toBeVisible();

  const loadedHeight = await readPanelHeight(
    page,
    '[data-dashboard-layout-panel][data-dashboard-layout-section="projects"]',
  );

  await desktopSections(page).getByRole("button", { name: "Profile", exact: true }).click();
  await expect(page.locator('[data-dashboard-layout-section="profile"]')).toBeVisible();

  await desktopSections(page).getByRole("button", { name: "Projects", exact: true }).click();

  const skeletonPanel = page.locator("[data-dashboard-skeleton-panel]");
  await expect(skeletonPanel).toBeVisible();
  const skeletonHeight = await readPanelHeight(page, "[data-dashboard-skeleton-panel]");
  await expect(page.locator('[data-dashboard-layout-section="projects"]')).toBeVisible();
  const settledHeight = await readPanelHeight(
    page,
    '[data-dashboard-layout-panel][data-dashboard-layout-section="projects"]',
  );

  expect(
    Math.abs(skeletonHeight - settledHeight),
    `skeleton=${skeletonHeight}px settled=${settledHeight}px`,
  ).toBeLessThanOrEqual(DASHBOARD_LAYOUT_PARITY_TOLERANCE_PX);
  expect(
    Math.abs(loadedHeight - settledHeight),
    `loaded=${loadedHeight}px settled=${settledHeight}px`,
  ).toBeLessThanOrEqual(DASHBOARD_LAYOUT_PARITY_TOLERANCE_PX);
});
