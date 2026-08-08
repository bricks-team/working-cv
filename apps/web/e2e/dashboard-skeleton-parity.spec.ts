import { expect, test } from "@playwright/test";
import { DASHBOARD_LAYOUT_PARITY_TOLERANCE_PX } from "../src/routes/dashboard/-components/dashboard-layout-measurement";

interface ElementRect {
  height: number;
  width: number;
  x: number;
  y: number;
}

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

async function readRect(locator: import("@playwright/test").Locator): Promise<ElementRect> {
  return locator.evaluate((element) => {
    const rect = element.getBoundingClientRect();
    return { height: rect.height, width: rect.width, x: rect.x, y: rect.y };
  });
}

async function readRects(locator: import("@playwright/test").Locator): Promise<ElementRect[]> {
  return locator.evaluateAll((elements) =>
    elements.flatMap((element) => {
      const rect = element.getBoundingClientRect();
      return rect.height > 0 && rect.width > 0
        ? [{ height: rect.height, width: rect.width, x: rect.x, y: rect.y }]
        : [];
    }),
  );
}

function expectMatchingRect(actual: ElementRect, expected: ElementRect) {
  for (const key of ["height", "width", "x", "y"] as const) {
    expect(
      Math.abs(actual[key] - expected[key]),
      `${key}: skeleton=${actual[key]}px loaded=${expected[key]}px`,
    ).toBeLessThanOrEqual(0.5);
  }
}

function expectMatchingRects(actual: ElementRect[], expected: ElementRect[]) {
  expect(actual).toHaveLength(expected.length);
  actual.forEach((rect, index) => {
    const expectedRect = expected[index];
    if (!expectedRect) {
      throw new Error(`Missing loaded geometry at index ${index}`);
    }
    expectMatchingRect(rect, expectedRect);
  });
}

async function expectSectionActionParity(
  page: import("@playwright/test").Page,
  section: string,
  action: string,
  loadedSection?: string,
  listSection?: "positions" | "projects",
) {
  const isProfileSettings = section === "Profile settings";
  const sectionTrigger = isProfileSettings
    ? desktopSections(page).getByTitle(section)
    : desktopSections(page).getByRole("button", { name: section, exact: true });
  await sectionTrigger.click();
  if (isProfileSettings) {
    await page.getByRole("menuitem", { name: section, exact: true }).click();
  }
  const skeletonPanel = page.locator("[data-dashboard-skeleton-panel]");
  await expect(skeletonPanel).toBeVisible();
  const skeletonAction = await readRect(
    skeletonPanel.locator("[data-dashboard-button-skeleton]").filter({ hasText: action }),
  );
  const skeletonControls = await readRects(
    skeletonPanel.locator("[data-dashboard-control-skeleton]"),
  );
  const skeletonCard = listSection
    ? await readRect(skeletonPanel.locator("[data-dashboard-list-card]"))
    : null;
  const loadedAction = page.getByRole("button", { name: action, exact: true });
  await expect(loadedAction).toBeVisible();

  expectMatchingRect(skeletonAction, await readRect(loadedAction));
  if (listSection && skeletonCard) {
    const loadedCard = await readRect(
      page.locator(`[data-dashboard-layout-section="${listSection}"] [data-dashboard-list-card]`),
    );
    const loadedActionRect = await readRect(loadedAction);

    expect(skeletonAction.y + skeletonAction.height).toBeLessThan(skeletonCard.y);
    expect(loadedActionRect.y + loadedActionRect.height).toBeLessThan(loadedCard.y);
    expectMatchingRect(skeletonCard, loadedCard);
  }
  if (loadedSection) {
    const loadedControls = await readRects(
      page.locator(
        `[data-dashboard-layout-section="${loadedSection}"] input:not([aria-hidden="true"]):not([type="hidden"]):not([type="checkbox"]):not([role="combobox"]), [data-dashboard-layout-section="${loadedSection}"] textarea, [data-dashboard-layout-section="${loadedSection}"] [role="combobox"]:not(input), [data-dashboard-layout-section="${loadedSection}"] [data-dashboard-tag-picker-control]`,
      ),
    );
    expectMatchingRects(skeletonControls, loadedControls);
  }
}

test("keeps sidebar rows and profile action skeletons aligned with loaded controls", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.route("**/api/graphql", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1_500));
    await route.continue();
  });

  await page.goto("/dashboard");
  const skeletonNavigation = desktopSections(page);
  await expect(skeletonNavigation).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  const skeletonRows = (
    await readRects(skeletonNavigation.locator("[data-dashboard-skeleton-navigation-item]"))
  ).slice(0, 3);
  const skeletonActions = await readRects(
    page.locator("[data-dashboard-skeleton-panel] [data-dashboard-button-skeleton]"),
  );
  const skeletonControls = await readRects(
    page.locator("[data-dashboard-skeleton-panel] [data-dashboard-control-skeleton]"),
  );

  await unlockDashboard(page);
  await page.unrouteAll({ behavior: "wait" });
  const navigation = desktopSections(page);
  const loadedRows = await Promise.all(
    ["Profile", "Experience", "Projects"].map((name) =>
      readRect(navigation.getByRole("button", { name, exact: true })),
    ),
  );
  const loadedActions = await Promise.all(
    ["Add link", "Save profile"].map((name) =>
      readRect(page.getByRole("button", { name, exact: true })),
    ),
  );
  const loadedControls = await readRects(
    page.locator(
      '[data-dashboard-layout-section="profile"] input:not([aria-hidden="true"]):not([type="hidden"]):not([type="checkbox"]):not([role="combobox"]), [data-dashboard-layout-section="profile"] textarea, [data-dashboard-layout-section="profile"] [role="combobox"]:not(input), [data-dashboard-layout-section="profile"] [data-dashboard-tag-picker-control]',
    ),
  );
  const saveProfileHeight = (await readRect(page.getByRole("button", { name: "Save profile" })))
    .height;
  const singleLineControlHeights = loadedControls
    .filter(({ height }) => height < 80)
    .map(({ height }) => height);

  expectMatchingRects(skeletonRows, loadedRows);
  expectMatchingRects(skeletonActions, loadedActions);
  expectMatchingRects(skeletonControls, loadedControls);
  expect([...singleLineControlHeights, saveProfileHeight]).toEqual(
    Array.from({ length: singleLineControlHeights.length + 1 }, () => 36),
  );

  await navigation.getByRole("button", { name: "Collapse navigation" }).click();
  await expect(navigation).toHaveAttribute("data-side-navigation-state", "collapsed");
  await page.waitForTimeout(250);
  const collapsedTrigger = await readRect(
    navigation.getByRole("button", { name: "Expand navigation" }),
  );
  const collapsedRows = await Promise.all(
    ["Profile", "Experience", "Projects"].map((name) =>
      readRect(navigation.getByRole("button", { name, exact: true })),
    ),
  );

  const [profile, experience, projects] = collapsedRows;
  if (!profile || !experience || !projects) {
    throw new Error("Expected three collapsed navigation rows");
  }
  expect(profile.y - (collapsedTrigger.y + collapsedTrigger.height)).toBeGreaterThanOrEqual(4);
  expect(experience.y - (profile.y + profile.height)).toBe(4);
  expect(projects.y - (experience.y + experience.height)).toBe(4);
});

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

  const projectCard = page.locator(
    '[data-dashboard-layout-section="projects"] [data-dashboard-list-card]',
  );
  let createdProjectTitle: string | null = null;
  if ((await projectCard.getByRole("button", { name: /^Delete / }).count()) === 0) {
    createdProjectTitle = `Skeleton parity project ${Date.now()}`;
    await page.getByRole("button", { name: "Add project", exact: true }).click();
    const projectDialog = page.getByRole("dialog", { name: "Add project" });
    await projectDialog.getByLabel("Title").fill(createdProjectTitle);
    await projectDialog.getByRole("button", { name: "Add project", exact: true }).click();
    await expect(page.getByText(createdProjectTitle, { exact: true }).first()).toBeVisible();
  }

  try {
    const projectCount = await projectCard.getByRole("button", { name: /^Delete / }).count();
    const skeletonProjectCount = Math.min(projectCount, 3);
    const loadedHeight = await readPanelHeight(
      page,
      '[data-dashboard-layout-panel][data-dashboard-layout-section="projects"]',
    );

    await desktopSections(page).getByRole("button", { name: "Profile", exact: true }).click();
    await expect(page.locator('[data-dashboard-layout-section="profile"]')).toBeVisible();

    await desktopSections(page).getByRole("button", { name: "Projects", exact: true }).click();

    const skeletonPanel = page.locator("[data-dashboard-skeleton-panel]");
    await expect(skeletonPanel).toBeVisible();
    await expect(skeletonPanel.locator("[data-dashboard-list-item-skeleton]")).toHaveCount(
      skeletonProjectCount,
    );
    const skeletonDragHandle = await readRect(
      skeletonPanel.locator("[data-dashboard-drag-handle-skeleton]").first(),
    );
    const projectTextBoneWidths = await skeletonPanel
      .locator("[data-dashboard-list-item-skeleton] [data-skeleton-radius='8'].w-full")
      .evaluateAll((elements) => elements.map((element) => element.getBoundingClientRect().width));
    expect(projectTextBoneWidths).toHaveLength(skeletonProjectCount * 2);
    expect(projectTextBoneWidths.every((width) => width > 0)).toBe(true);
    const skeletonHeight = await readPanelHeight(page, "[data-dashboard-skeleton-panel]");
    await expect(page.locator('[data-dashboard-layout-section="projects"]')).toBeVisible();
    const settledHeight = await readPanelHeight(
      page,
      '[data-dashboard-layout-panel][data-dashboard-layout-section="projects"]',
    );
    const loadedDragHandle = await readRect(
      page
        .locator('[data-dashboard-layout-section="projects"] [data-dashboard-drag-handle]')
        .first(),
    );

    expectMatchingRect(skeletonDragHandle, loadedDragHandle);
    expect(
      Math.abs(skeletonHeight - settledHeight),
      `skeleton=${skeletonHeight}px settled=${settledHeight}px`,
    ).toBeLessThanOrEqual(DASHBOARD_LAYOUT_PARITY_TOLERANCE_PX);
    expect(
      Math.abs(loadedHeight - settledHeight),
      `loaded=${loadedHeight}px settled=${settledHeight}px`,
    ).toBeLessThanOrEqual(DASHBOARD_LAYOUT_PARITY_TOLERANCE_PX);
  } finally {
    if (createdProjectTitle) {
      await expect(page.locator('[data-dashboard-layout-section="projects"]')).toBeVisible();
      await page
        .getByRole("button", { name: `Delete ${createdProjectTitle}`, exact: true })
        .click();
      await page
        .getByRole("dialog", { name: "Confirm" })
        .getByRole("button", { name: "Delete" })
        .click();
      await expect(page.getByText(createdProjectTitle, { exact: true })).toHaveCount(0);
    }
  }
});

test("matches action skeleton geometry across dashboard sections", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/dashboard");
  await unlockDashboard(page);

  await expectSectionActionParity(page, "Experience", "Add experience", undefined, "positions");
  await expectSectionActionParity(page, "Projects", "Add project", undefined, "projects");
  await expectSectionActionParity(page, "Profile settings", "Save username", "settings");
});
