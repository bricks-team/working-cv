import { expect, test } from "@playwright/test";
import { DASHBOARD_LAYOUT_PARITY_TOLERANCE_PX } from "../src/routes/dashboard/-components/dashboard-layout-measurement";

interface ElementRect {
  height: number;
  width: number;
  x: number;
  y: number;
}

async function unlockDashboard(page: import("@playwright/test").Page) {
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

async function readPanelHeight(page: import("@playwright/test").Page, selector: string) {
  const panel = page.locator(selector).filter({ visible: true }).first();
  await expect(panel).toBeVisible();
  return panel.evaluate((element) => element.getBoundingClientRect().height);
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
  await page
    .getByRole("option", { name: new RegExp(`^Choose .+ ${year}$`) })
    .first()
    .click();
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
  await unlockDashboard(page);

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

async function expectSectionActionParity(
  page: import("@playwright/test").Page,
  section: "certifications" | "educations" | "positions" | "projects" | "settings",
  action: string,
  loadedSection?: string,
  viewport = { height: 900, width: 1280 },
) {
  await page.setViewportSize(viewport);
  await page.goto("about:blank");
  const graphQL = await holdGraphQL(page);
  await page.goto(`/dashboard?section=${section}`);
  const skeletonPanel = visibleSkeletonPanel(page);
  await expect(skeletonPanel).toBeVisible();
  await graphQL.waitUntilBlocked();
  await page.evaluate(() => document.fonts.ready);
  const skeletonAction = await readRect(
    skeletonPanel.locator("[data-dashboard-button-skeleton]").filter({ hasText: action }),
  );
  const skeletonControls = loadedSection
    ? await readRects(skeletonPanel.locator("[data-dashboard-control-skeleton]"))
    : [];
  await graphQL.release();
  await unlockDashboard(page);
  const loadedAction = page.getByRole("button", { name: action, exact: true });
  await expect(loadedAction).toBeVisible();

  expectMatchingRect(skeletonAction, await readRect(loadedAction));
  if (loadedSection) {
    const loadedControls = await readRects(
      page.locator(
        `[data-dashboard-layout-section="${loadedSection}"] input:not([aria-hidden="true"]):not([type="hidden"]):not([type="file"]):not([type="checkbox"]):not([role="combobox"]), [data-dashboard-layout-section="${loadedSection}"] textarea, [data-dashboard-layout-section="${loadedSection}"] [role="combobox"]:not(input), [data-dashboard-layout-section="${loadedSection}"] [data-dashboard-tag-picker-control]`,
      ),
    );
    expectMatchingRects(skeletonControls, loadedControls);
  }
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
  const skeletonRows = (
    await readRects(skeletonNavigation.locator("[data-dashboard-skeleton-navigation-item]"))
  ).slice(0, 5);
  const skeletonActions = await readRects(
    visibleSkeletonPanel(page).locator("[data-dashboard-button-skeleton]"),
  );
  const skeletonControls = await readRects(
    visibleSkeletonPanel(page).locator("[data-dashboard-control-skeleton]"),
  );

  await graphQL.release();
  await unlockDashboard(page);
  const navigation = desktopSections(page);
  const loadedRows = await Promise.all(
    ["Profile", "Experience", "Education", "Projects", "Certifications & training"].map((name) =>
      readRect(navigation.getByRole("button", { name, exact: true })),
    ),
  );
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

test("keeps the profile panel skeleton within the loaded panel height budget", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  const graphQL = await holdGraphQL(page);

  await page.goto("/dashboard");

  const skeletonPanel = visibleSkeletonPanel(page);
  await expect(skeletonPanel).toBeVisible();
  await graphQL.waitUntilBlocked();
  const skeletonHeight = await readPanelHeight(page, "[data-dashboard-skeleton-panel]");

  await graphQL.release();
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

test("does not flash a skeleton between loaded dashboard sections", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/dashboard");
  await unlockDashboard(page);

  await desktopSections(page).getByRole("button", { name: "Projects", exact: true }).click();
  await expect(page.locator('[data-dashboard-layout-section="projects"]')).toBeVisible();
  await expect(page.locator("[data-dashboard-skeleton-panel]")).toHaveCount(0);

  await desktopSections(page).getByRole("button", { name: "Experience", exact: true }).click();
  await expect(page.locator('[data-dashboard-layout-section="positions"]')).toBeVisible();
  await expect(page.locator("[data-dashboard-skeleton-panel]")).toHaveCount(0);
});

test("mounts the dashboard refresh skeleton only once", async ({ page }) => {
  await page.addInitScript(() => {
    const state = window as Window & { dashboardSkeletonMounts?: number };
    const mountedSkeletons = new WeakSet<Element>();
    state.dashboardSkeletonMounts = 0;

    const recordMount = (element: Element) => {
      if (mountedSkeletons.has(element)) return;
      mountedSkeletons.add(element);
      state.dashboardSkeletonMounts = (state.dashboardSkeletonMounts ?? 0) + 1;
    };

    document.querySelectorAll("[data-dashboard-skeleton-section]").forEach(recordMount);

    new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        for (const node of mutation.addedNodes) {
          if (!(node instanceof Element)) continue;
          if (node.matches("[data-dashboard-skeleton-section]")) {
            recordMount(node);
          }
          node.querySelectorAll("[data-dashboard-skeleton-section]").forEach(recordMount);
        }
      }
    }).observe(document, { childList: true, subtree: true });
  });

  await page.goto("/dashboard");
  await unlockDashboard(page);

  expect(
    await page.evaluate(
      () => (window as Window & { dashboardSkeletonMounts?: number }).dashboardSkeletonMounts ?? 0,
    ),
  ).toBe(1);
});

test("animates the refresh skeleton while preserving its layout", async ({ page }) => {
  const graphQL = await holdGraphQL(page);
  await page.goto("/dashboard?section=educations");
  await graphQL.waitUntilBlocked();

  const animations = await visibleSkeletonPanel(page)
    .locator("[data-skeleton-tone]")
    .evaluateAll((elements) =>
      elements.map((element) => {
        const style = getComputedStyle(element, "::after");
        return {
          duration: style.animationDuration,
          name: style.animationName,
          playState: style.animationPlayState,
        };
      }),
    );
  expect(animations.length).toBeGreaterThan(0);
  expect(
    animations.every(
      ({ duration, name, playState }) =>
        duration !== "0s" && name.includes("skeleton-shimmer") && playState === "running",
    ),
  ).toBe(true);

  await graphQL.release();
  await unlockDashboard(page);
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
  await unlockDashboard(page);
});

test("renders a visible drag handle bone for list skeleton rows", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  const graphQL = await holdGraphQL(page);

  await page.goto("/dashboard?section=projects");
  await graphQL.waitUntilBlocked();
  const handle = visibleSkeletonPanel(page)
    .locator("[data-dashboard-drag-handle-skeleton]")
    .first();
  await expect(handle).toBeVisible();
  await expect.poll(async () => (await handle.boundingBox())?.height ?? 0).toBe(32);
  await expect
    .poll(async () => (await handle.locator(":scope > *").first().boundingBox())?.height ?? 0)
    .toBe(16);

  const geometry = await handle.evaluate((element) => {
    const bone = element.firstElementChild;
    if (!(bone instanceof HTMLElement)) throw new Error("Drag handle bone is missing");
    const handleRect = element.getBoundingClientRect();
    const boneRect = bone.getBoundingClientRect();

    return {
      boneBackgroundColor: getComputedStyle(bone).backgroundColor,
      boneHeight: boneRect.height,
      boneWidth: boneRect.width,
      handleHeight: handleRect.height,
      handleWidth: handleRect.width,
    };
  });

  expect(Math.abs(geometry.boneHeight - 16)).toBeLessThanOrEqual(0.1);
  expect(Math.abs(geometry.boneWidth - 16)).toBeLessThanOrEqual(0.1);
  expect(Math.abs(geometry.handleHeight - 32)).toBeLessThanOrEqual(0.1);
  expect(Math.abs(geometry.handleWidth - 32)).toBeLessThanOrEqual(0.1);
  expect(geometry.boneBackgroundColor).not.toBe("rgba(0, 0, 0, 0)");
  await graphQL.release();
});

test("matches list skeleton row geometry after loading", async ({ page }) => {
  await expectListRowSkeletonParity(page, "positions");
  await expectListRowSkeletonParity(page, "educations");
  await expectListRowSkeletonParity(page, "projects");
  await expectListRowSkeletonParity(page, "certifications");
});

test("matches list skeleton row geometry after loading on mobile", async ({ page }) => {
  const mobile = { height: 844, width: 390 };
  await expectListRowSkeletonParity(page, "positions", mobile);
  await expectListRowSkeletonParity(page, "educations", mobile);
  await expectListRowSkeletonParity(page, "projects", mobile);
  await expectListRowSkeletonParity(page, "certifications", mobile);
});

test("matches action skeleton geometry across dashboard sections", async ({ page }) => {
  await expectSectionActionParity(page, "positions", "Add experience");
  await expectSectionActionParity(page, "educations", "Add education");
  await expectSectionActionParity(page, "projects", "Add project");
  await expectSectionActionParity(page, "certifications", "Add certification");
  await expectSectionActionParity(page, "settings", "Save username", "settings");
});

test("matches action skeleton geometry across dashboard sections on mobile", async ({ page }) => {
  const mobile = { height: 844, width: 390 };
  await expectSectionActionParity(page, "positions", "Add experience", undefined, mobile);
  await expectSectionActionParity(page, "educations", "Add education", undefined, mobile);
  await expectSectionActionParity(page, "projects", "Add project", undefined, mobile);
  await expectSectionActionParity(page, "certifications", "Add certification", undefined, mobile);
  await expectSectionActionParity(page, "settings", "Save username", "settings", mobile);
});

test("matches the mobile dashboard frame and profile controls after loading", async ({ page }) => {
  await page.setViewportSize({ height: 844, width: 390 });
  const graphQL = await holdGraphQL(page);
  await page.goto("/dashboard");
  await graphQL.waitUntilBlocked();

  const skeletonFrame = await readRect(page.locator("[data-dashboard-content]"));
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
  await unlockDashboard(page);

  expectMatchingRect(skeletonFrame, await readRect(page.locator("[data-dashboard-content]")));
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
  await unlockDashboard(page);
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
