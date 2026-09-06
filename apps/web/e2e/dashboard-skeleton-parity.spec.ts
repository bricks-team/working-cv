import { expect, test } from "@playwright/test";

interface ElementRect {
  height: number;
  width: number;
  x: number;
  y: number;
}

async function awaitDashboard(page: import("@playwright/test").Page) {
  await expect(
    page.locator("[data-dashboard-layout-panel]").filter({ visible: true }).first(),
  ).toBeVisible({ timeout: 20_000 });
}

async function holdGraphQL(page: import("@playwright/test").Page) {
  const { promise: gate, resolve: releaseGate } = Promise.withResolvers<void>();
  const { promise: requestBlocked, resolve: resolveRequestBlocked } = Promise.withResolvers<void>();

  await page.route("**/api/graphql", async (route) => {
    resolveRequestBlocked();
    await gate;
    await route.continue();
  });

  return {
    release: async () => {
      releaseGate();
      await page.unrouteAll({ behavior: "wait" });
    },
    waitUntilBlocked: () => requestBlocked,
  };
}

function desktopSections(page: import("@playwright/test").Page) {
  return page.locator('nav[aria-label="CV content"]').filter({ visible: true }).first();
}

function visibleSkeletonPanel(page: import("@playwright/test").Page) {
  return page.locator("[data-dashboard-skeleton-panel]").filter({ visible: true }).first();
}

async function readRect(locator: import("@playwright/test").Locator): Promise<ElementRect> {
  const visibleLocator = locator.filter({ visible: true }).first();
  await expect(visibleLocator).toBeVisible();
  await expect
    .poll(async () => (await visibleLocator.boundingBox())?.height ?? 0)
    .toBeGreaterThan(0);
  return visibleLocator.evaluate((element) => {
    const rect = element.getBoundingClientRect();
    return { height: rect.height, width: rect.width, x: rect.x, y: rect.y };
  });
}

async function readRects(locator: import("@playwright/test").Locator): Promise<ElementRect[]> {
  await expect(locator.filter({ visible: true }).first()).toBeVisible();
  return locator.evaluateAll((elements) =>
    elements.flatMap((element) => {
      const rect = element.getBoundingClientRect();
      return rect.height > 0 && rect.width > 0
        ? [{ height: rect.height, width: rect.width, x: rect.x, y: rect.y }]
        : [];
    }),
  );
}

async function chooseStartDate(
  page: import("@playwright/test").Page,
  dialog: import("@playwright/test").Locator,
  label: string,
  year: number,
) {
  await dialog.getByRole("button", { name: new RegExp(`^${label} `) }).click();
  await page.locator(`[data-calendar-month^="${year}-"]`).first().click();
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

function relativeRect(rect: ElementRect, parent: ElementRect): ElementRect {
  return { ...rect, x: rect.x - parent.x, y: rect.y - parent.y };
}

async function expectListRowSkeletonParity(
  page: import("@playwright/test").Page,
  section: "certifications" | "educations" | "positions" | "projects",
  viewport = { height: 900, width: 1280 },
) {
  await page.setViewportSize(viewport);
  await page.goto("about:blank");
  const graphQL = await holdGraphQL(page);
  await page.goto(`/dashboard?section=${section}`);
  await graphQL.waitUntilBlocked();

  const skeletonRow = visibleSkeletonPanel(page)
    .locator("[data-dashboard-list-item-skeleton]")
    .first();
  const expectedRow = await readRect(skeletonRow);
  const expectedRowSpacing = await skeletonRow.evaluate((element) => {
    const style = getComputedStyle(element);
    return { paddingBottom: style.paddingBottom, paddingTop: style.paddingTop };
  });
  const expectedHandle = await readRect(
    skeletonRow.locator("[data-dashboard-drag-handle-skeleton]"),
  );
  const expectedActions = await readRects(skeletonRow.locator("[data-dashboard-button-skeleton]"));

  await graphQL.release();
  await awaitDashboard(page);

  const emptyCard = page.locator("[data-dashboard-list-empty]").filter({ visible: true }).first();
  const emptyRow = (await emptyCard.isVisible()) ? await readRect(emptyCard) : null;

  if (section === "positions") {
    await page.getByRole("button", { name: "Add experience", exact: true }).click();
    const dialog = page.getByRole("dialog", { name: "Add experience" });
    await dialog.getByLabel("Company").fill("Analytical Engines");
    await dialog.getByLabel("Role").fill("Engineer");
    await chooseStartDate(page, dialog, "Start date", 2023);
    await dialog.getByRole("button", { name: "Add experience", exact: true }).click();
    await expect(dialog).not.toBeVisible();
  } else if (section === "projects") {
    await page.getByRole("button", { name: "Add project", exact: true }).click();
    const dialog = page.getByRole("dialog", { name: "Add project" });
    await dialog.getByLabel("Title").fill("Compiler");
    await chooseStartDate(page, dialog, "Start date", 2024);
    await dialog.getByRole("button", { name: "Add project", exact: true }).click();
    await expect(dialog).not.toBeVisible();
  } else if (section === "educations") {
    await page.getByRole("button", { name: "Add education", exact: true }).click();
    const dialog = page.getByRole("dialog", { name: "Add education" });
    await dialog.getByLabel("School or institution").fill("Design University");
    await chooseStartDate(page, dialog, "Start date", 2020);
    await dialog.getByRole("button", { name: "Add education", exact: true }).click();
    await expect(dialog).not.toBeVisible();
  } else {
    await page.getByRole("button", { name: "Add certification", exact: true }).click();
    const dialog = page.getByRole("dialog", { name: "Add certification" });
    await dialog.getByLabel("Certification or course").fill("Service Design");
    await dialog.getByLabel("Issuing organization").fill("Learning Guild");
    await chooseStartDate(page, dialog, "Issue date", 2024);
    await dialog.getByRole("button", { name: "Add certification", exact: true }).click();
    await expect(dialog).not.toBeVisible();
  }

  const loadedRow = page
    .locator("[data-sortable-row]")
    .filter({ has: page.locator(".tabular-nums") })
    .first();
  const loadedButtons = loadedRow.getByRole("button");
  const actualRow = await readRect(loadedRow);
  const actualRowSpacing = await loadedRow.evaluate((element) => {
    const style = getComputedStyle(element);
    return { paddingBottom: style.paddingBottom, paddingTop: style.paddingTop };
  });
  expectMatchingRect(expectedRow, actualRow);
  if (emptyRow) {
    expect(actualRow.height).toBe(emptyRow.height);
    expect(actualRow.width).toBe(emptyRow.width);
  }
  expect(actualRowSpacing).toEqual(expectedRowSpacing);
  if (viewport.width < 640) {
    expect(expectedRow.height).toBe(96);
    expect(expectedRowSpacing).toEqual({ paddingBottom: "12px", paddingTop: "12px" });
  }
  expectMatchingRect(
    relativeRect(expectedHandle, expectedRow),
    relativeRect(await readRect(loadedButtons.nth(0)), actualRow),
  );
  expectMatchingRects(
    expectedActions.map((rect) => relativeRect(rect, expectedRow)),
    [
      relativeRect(await readRect(loadedButtons.nth(2)), actualRow),
      relativeRect(await readRect(loadedButtons.nth(3)), actualRow),
    ],
  );
}

test("keeps sidebar rows and profile action skeletons aligned with loaded controls", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  const graphQL = await holdGraphQL(page);

  await page.goto("/dashboard");
  const skeletonNavigation = desktopSections(page);
  await expect(skeletonNavigation).toBeVisible();
  await graphQL.waitUntilBlocked();
  await page.evaluate(() => document.fonts.ready);
  const skeletonRows = await readRects(
    skeletonNavigation.locator("[data-dashboard-skeleton-navigation-item]"),
  );
  const skeletonAccount = await readRect(
    skeletonNavigation.locator("[data-dashboard-skeleton-account]"),
  );
  const skeletonActions = await readRects(
    visibleSkeletonPanel(page).locator("[data-dashboard-button-skeleton]"),
  );
  const skeletonControls = await readRects(
    visibleSkeletonPanel(page).locator("[data-dashboard-control-skeleton]"),
  );
  await expect(
    visibleSkeletonPanel(page).locator("[data-dashboard-control-skeleton] [data-skeleton-tone]"),
  ).toHaveCount(0);

  await graphQL.release();
  await awaitDashboard(page);
  const navigation = desktopSections(page);
  const loadedRows = [
    ...(await Promise.all(
      ["Profile", "Experience", "Education", "Projects", "Certifications & training"].map((name) =>
        readRect(navigation.getByRole("button", { name, exact: true })),
      ),
    )),
    await readRect(navigation.getByRole("link", { name: "Insights", exact: true })),
    await readRect(navigation.getByRole("link", { name: "MCP connection", exact: true })),
  ];
  const loadedAccount = await readRect(navigation.locator("[data-dashboard-account-menu-trigger]"));
  const loadedActions = await Promise.all(
    ["Choose image", "Add link", "Save profile"].map((name) =>
      readRect(page.getByRole("button", { name, exact: true })),
    ),
  );
  const loadedControls = await readRects(
    page.locator(
      '[data-dashboard-layout-section="profile"] input:not([aria-hidden="true"]):not([type="hidden"]):not([type="file"]):not([type="checkbox"]):not([role="combobox"]), [data-dashboard-layout-section="profile"] textarea, [data-dashboard-layout-section="profile"] [role="combobox"]:not(input), [data-dashboard-layout-section="profile"] [data-dashboard-tag-picker-control]',
    ),
  );
  const saveProfileHeight = (await readRect(page.getByRole("button", { name: "Save profile" })))
    .height;
  const singleLineControlHeights = loadedControls
    .filter(({ height }) => height < 80)
    .map(({ height }) => height);

  expectMatchingRects(skeletonRows, loadedRows);
  expectMatchingRect(skeletonAccount, loadedAccount);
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
    ["Profile", "Experience", "Education", "Projects", "Certifications & training"].map((name) =>
      readRect(navigation.getByRole("button", { name, exact: true })),
    ),
  );

  const [profile, experience, education, projects, certifications] = collapsedRows;
  if (!profile || !experience || !education || !projects || !certifications) {
    throw new Error("Expected five collapsed navigation rows");
  }
  expect(profile.y - (collapsedTrigger.y + collapsedTrigger.height)).toBeGreaterThanOrEqual(4);
  expect(Math.abs(experience.y - (profile.y + profile.height) - 4)).toBeLessThanOrEqual(0.1);
  expect(Math.abs(education.y - (experience.y + experience.height) - 4)).toBeLessThanOrEqual(0.1);
  expect(Math.abs(projects.y - (education.y + education.height) - 4)).toBeLessThanOrEqual(0.1);
  expect(Math.abs(certifications.y - (projects.y + projects.height) - 4)).toBeLessThanOrEqual(0.1);
});

test("renders every fixed profile settings row in the initial skeleton", async ({ page }) => {
  const graphQL = await holdGraphQL(page);

  await page.goto("/dashboard?section=settings");
  await graphQL.waitUntilBlocked();
  const skeletonRows = await visibleSkeletonPanel(page)
    .locator("[data-dashboard-settings-row-skeleton]")
    .count();
  expect(skeletonRows).toBeGreaterThan(0);

  await graphQL.release();
  await awaitDashboard(page);
  const settingsPanel = page.locator('[data-dashboard-layout-section="settings"]');
  await expect(settingsPanel).toBeVisible();
  // The skeleton has to stand in for every row the loaded page renders, or the page jumps.
  await expect(settingsPanel.locator("[data-dashboard-settings-row]")).toHaveCount(skeletonRows);
});

test("matches the desktop profile panel before and after loading", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  const graphQL = await holdGraphQL(page);

  await page.goto("/dashboard");

  const skeletonPanel = visibleSkeletonPanel(page);
  await expect(skeletonPanel).toBeVisible();
  await graphQL.waitUntilBlocked();
  const skeletonRect = await readRect(skeletonPanel);

  await graphQL.release();
  await awaitDashboard(page);

  const loadedPanel = page.locator(
    '[data-dashboard-layout-panel][data-dashboard-layout-section="profile"]',
  );
  await expect(loadedPanel).toBeVisible();
  expectMatchingRect(skeletonRect, await readRect(loadedPanel));
});

test("does not flash a skeleton between loaded dashboard sections", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/dashboard");
  await awaitDashboard(page);

  await desktopSections(page).getByRole("button", { name: "Projects", exact: true }).click();
  await expect(page.locator('[data-dashboard-layout-section="projects"]')).toBeVisible();
  await expect(page.locator("[data-dashboard-skeleton-panel]")).toHaveCount(0);

  await desktopSections(page).getByRole("button", { name: "Experience", exact: true }).click();
  await expect(page.locator('[data-dashboard-layout-section="positions"]')).toBeVisible();
  await expect(page.locator("[data-dashboard-skeleton-panel]")).toHaveCount(0);
});

test("disables the skeleton shimmer when reduced motion is requested", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const graphQL = await holdGraphQL(page);
  await page.goto("/dashboard?section=educations");
  await graphQL.waitUntilBlocked();

  const animationNames = await visibleSkeletonPanel(page)
    .locator("[data-skeleton-tone]")
    .evaluateAll((elements) =>
      elements.map((element) => getComputedStyle(element, "::after").animationName),
    );
  expect(animationNames.length).toBeGreaterThan(0);
  expect(new Set(animationNames)).toEqual(new Set(["none"]));

  await graphQL.release();
  await awaitDashboard(page);
});

test("matches a representative list skeleton row after loading", async ({ page }) => {
  await expectListRowSkeletonParity(page, "positions");
});

test("matches a representative list skeleton row after loading on mobile", async ({ page }) => {
  const mobile = { height: 844, width: 390 };
  await expectListRowSkeletonParity(page, "projects", mobile);
});

test("matches the mobile dashboard frame and profile controls after loading", async ({ page }) => {
  await page.setViewportSize({ height: 844, width: 390 });
  const graphQL = await holdGraphQL(page);
  await page.goto("/dashboard");
  await graphQL.waitUntilBlocked();

  const skeletonFrame = await readRect(page.locator("[data-dashboard-content]"));
  const skeletonPanel = await readRect(visibleSkeletonPanel(page));
  const skeletonHeader = await readRect(page.locator("[data-dashboard-mobile-header]"));
  const skeletonMenu = await readRect(
    page.locator("[data-dashboard-mobile-header] [data-skeleton-tone]"),
  );
  const skeletonActions = await readRects(
    visibleSkeletonPanel(page).locator("[data-dashboard-button-skeleton]"),
  );
  const skeletonControls = await readRects(
    visibleSkeletonPanel(page).locator("[data-dashboard-control-skeleton]"),
  );

  await graphQL.release();
  await awaitDashboard(page);

  expectMatchingRect(skeletonFrame, await readRect(page.locator("[data-dashboard-content]")));
  expectMatchingRect(
    skeletonPanel,
    await readRect(
      page.locator('[data-dashboard-layout-panel][data-dashboard-layout-section="profile"]'),
    ),
  );
  expectMatchingRect(
    skeletonHeader,
    await readRect(page.locator("[data-dashboard-mobile-header]")),
  );
  expectMatchingRect(
    skeletonMenu,
    await readRect(page.getByRole("button", { name: "Open navigation" })),
  );
  expectMatchingRects(
    skeletonActions,
    await Promise.all(
      ["Choose image", "Add link", "Save profile"].map((name) =>
        readRect(page.getByRole("button", { exact: true, name })),
      ),
    ),
  );
  expectMatchingRects(
    skeletonControls,
    await readRects(
      page.locator(
        '[data-dashboard-layout-section="profile"] input:not([aria-hidden="true"]):not([type="hidden"]):not([type="file"]):not([type="checkbox"]):not([role="combobox"]), [data-dashboard-layout-section="profile"] textarea, [data-dashboard-layout-section="profile"] [role="combobox"]:not(input), [data-dashboard-layout-section="profile"] [data-dashboard-tag-picker-control]',
      ),
    ),
  );
});

test("keeps profile links aligned with dashboard list rows", async ({ page }) => {
  await page.goto("/dashboard");
  await awaitDashboard(page);
  await page.getByRole("button", { name: "Add link" }).click();
  const dialog = page.getByRole("dialog", { name: "Add link" });
  await dialog.getByLabel("Label").fill("GitHub");
  await dialog.getByLabel("URL").fill("https://github.com/bricks-team");
  await dialog.getByRole("button", { name: "Save" }).click();

  const linkContent = page.locator("[data-profile-link-row]", { hasText: "GitHub" });
  const linkRow = linkContent.locator("xpath=ancestor::*[@data-sortable-row]");
  await expect(linkRow).toBeVisible();
  const geometry = await linkRow.evaluate((row) => {
    const handle = row.querySelector<HTMLElement>("[data-dashboard-drag-handle]");
    if (!handle) throw new Error("Link row drag handle is missing");
    return {
      borderRadius: getComputedStyle(row).borderRadius,
      height: row.getBoundingClientRect().height,
      iconHeight: handle.getBoundingClientRect().height,
    };
  });

  expect(geometry.height).toBe(64);
  expect(geometry.iconHeight).toBe(32);
  expect(geometry.borderRadius).toBe("10px");
});

async function expectInsightsSkeletonParity(
  page: import("@playwright/test").Page,
  viewport: { height: number; width: number },
) {
  await page.setViewportSize(viewport);
  await page.goto("/dashboard");
  await awaitDashboard(page);

  // The pending frame only renders on a client navigation, so the loader query
  // is held after the dashboard has already hydrated.
  const drawerTrigger = page.getByRole("button", { name: "Open navigation" });
  if (await drawerTrigger.isVisible()) {
    await drawerTrigger.click();
  }
  const insightsLink = page
    .getByRole("link", { name: "Insights" })
    .filter({ visible: true })
    .first();
  await expect(insightsLink).toBeVisible();

  const graphQL = await holdGraphQL(page);
  await insightsLink.click();
  await graphQL.waitUntilBlocked();

  const skeleton = page.locator("[data-insights-panel-skeleton]");
  await expect(skeleton).toBeVisible();
  const skeletonPanel = await readRect(skeleton);
  const skeletonHeader = await readRect(skeleton.locator("> div").first());
  const skeletonCards = await readRects(skeleton.locator("[data-insights-summary-card]"));
  const skeletonDetails = await readRects(skeleton.locator("[data-insights-detail-metric]"));
  const skeletonRows = await readRects(skeleton.locator("tr"));

  await graphQL.release();

  const panel = page.locator("[data-insights-panel]");
  await expect(panel).toBeVisible({ timeout: 20_000 });
  await expect(panel.locator("[data-insights-detail-metric]")).toHaveCount(3);
  const tableHeaders = panel.locator("[data-insights-table] thead th");
  await expect(tableHeaders).toHaveCount(4);
  await expect(tableHeaders.first()).toHaveCSS("text-align", "start");
  await expect(tableHeaders.nth(1)).toHaveCSS("text-align", "end");
  expectMatchingRect(skeletonPanel, await readRect(panel));
  expectMatchingRect(skeletonHeader, await readRect(panel.locator("> div").first()));
  expectMatchingRects(
    skeletonCards,
    await readRects(panel.locator("[data-insights-summary-card]")),
  );
  expectMatchingRects(
    skeletonDetails,
    await readRects(panel.locator("[data-insights-detail-metric]")),
  );
  expectMatchingRects(skeletonRows, await readRects(panel.locator("tr")));
}

test("keeps the insights skeleton aligned with the loaded panel", async ({ page }) => {
  await expectInsightsSkeletonParity(page, { height: 900, width: 1280 });
});

test("keeps the insights skeleton aligned on mobile", async ({ page }) => {
  await expectInsightsSkeletonParity(page, { height: 844, width: 390 });
});

test("keeps the chosen insights window through a reload and the back button", async ({ page }) => {
  await page.setViewportSize({ height: 900, width: 1280 });
  await page.goto("/insights");

  const chipRow = page.getByRole("tablist", { name: "Time range" });
  await expect(chipRow.getByRole("tab", { name: "Custom range" })).toBeVisible({
    timeout: 20_000,
  });
  // The lazy calendar chip must already occupy its final width by first paint.
  const settledRow = await readRect(chipRow);
  await page.waitForTimeout(1_000);
  expectMatchingRect(await readRect(chipRow), settledRow);

  // The rolling window is the default, so an address without a preset selects it.
  await expect(chipRow.getByRole("tab", { name: "Last 24 hours" })).toHaveAttribute(
    "aria-selected",
    "true",
  );

  const weekly = chipRow.getByRole("tab", { name: "Last 7 days" });
  await weekly.click();
  await expect(weekly).toHaveAttribute("aria-selected", "true");
  await expect(page).toHaveURL(/[?&]preset=7d/);

  await page.reload();
  await expect(chipRow.getByRole("tab", { name: "Last 7 days" })).toHaveAttribute(
    "aria-selected",
    "true",
    { timeout: 20_000 },
  );

  await page.getByRole("link", { name: "Profile" }).filter({ visible: true }).first().click();
  await awaitDashboard(page);
  await page.goBack();
  await expect(chipRow.getByRole("tab", { name: "Last 7 days" })).toHaveAttribute(
    "aria-selected",
    "true",
    { timeout: 20_000 },
  );
});
