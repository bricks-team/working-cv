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

for (const width of [390, 1280]) {
  test(`keeps insights geometry through loading and empty responses at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/dashboard");
    await expect(page.getByRole("textbox", { name: "Display name", exact: true })).toBeVisible({
      timeout: 20_000,
    });
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route("**/api/graphql", async (route) => {
      if (!route.request().postData()?.includes("InsightsRouteQuery")) return route.continue();
      await gate;
      await route.fulfill({
        json: {
          data: {
            viewer: {
              id: "insights-fixture",
              publicSnapshot: null,
              viewStats: {
                asOf: new Date().toISOString(),
                totalViews: 0,
                windowUniques: 0,
                days: [],
                hours: [],
                breakdown: [],
              },
            },
          },
        },
      });
    });
    await page.evaluate(() => {
      history.pushState({}, "", "/insights");
      window.dispatchEvent(new PopStateEvent("popstate"));
    });
    await expect(page.locator("[data-insights-busy]")).toBeAttached();
    const panel = page.locator("[data-insights-panel]");
    const before = await panel.boundingBox();
    const cards = await page
      .locator("[data-insights-summary-card]")
      .evaluateAll((elements) => elements.map((el) => el.getBoundingClientRect().toJSON()));
    await page.screenshot({ path: test.info().outputPath("pending.png"), fullPage: true });
    release();
    await expect(page.locator("[data-insights-busy]")).toHaveCount(0);
    const after = await panel.boundingBox();
    expect(after).toEqual(before);
    expect(
      await page
        .locator("[data-insights-summary-card]")
        .evaluateAll((elements) => elements.map((el) => el.getBoundingClientRect().toJSON())),
    ).toEqual(cards);
    await expect(page.getByText("No views recorded yet.").filter({ visible: true })).toBeVisible();
    await page.screenshot({ path: test.info().outputPath("loaded.png"), fullPage: true });
  });
}

test("refetches filter data, keeps content during slow requests, and handles rapid selection", async ({
  page,
}) => {
  await page.goto("/dashboard");
  await expect(page.getByRole("textbox", { name: "Display name", exact: true })).toBeVisible({
    timeout: 20_000,
  });
  const today = new Date().toISOString().slice(0, 10);
  const hour = new Date().toISOString().slice(0, 13);
  const variables: { from: string | null; to: string | null; hours: number | null }[] = [];
  await page.route("**/api/graphql", async (route) => {
    if (!route.request().postData()?.includes("InsightsRouteQuery")) return route.continue();
    const input = route.request().postDataJSON().variables;
    variables.push(input);
    const days = input.hours
      ? 1
      : Math.round((Date.parse(input.to) - Date.parse(input.from)) / 86400000) + 1;
    await new Promise((resolve) => setTimeout(resolve, days === 7 ? 1600 : 300));
    await route.fulfill({
      json: {
        data: {
          viewer: {
            id: "insights-fixture",
            publicSnapshot: null,
            viewStats: {
              asOf: new Date().toISOString(),
              totalViews: 99,
              windowUniques: days,
              days: input.hours ? [] : [{ day: today, views: days, uniques: days }],
              hours: input.hours ? [{ hour, views: 1, uniques: 1 }] : [],
              breakdown: [{ dimension: "source", value: "linkedin.com", views: days }],
            },
          },
        },
      },
    });
  });
  await page.getByRole("link", { name: "Insights", exact: true }).filter({ visible: true }).click();
  const summary = page.locator("[data-insights-summary-card]").nth(1);
  await expect(summary).toHaveText("Views in this period1");
  await page.getByRole("tab", { name: "Last 7 days", exact: true }).click();
  await expect(page.locator("[data-insights-busy]")).toBeAttached();
  await expect(summary).toHaveText("Views in this period1");
  await expect(page.locator("output[aria-busy]")).toHaveCount(0);
  await expect(summary).toHaveText("Views in this period7");
  await page.getByRole("tab", { name: "Last 30 days", exact: true }).click();
  await expect(summary).toHaveText("Views in this period30");
  await page.getByRole("tab", { name: "Last 7 days", exact: true }).click();
  await page.getByRole("tab", { name: "Last 24 hours", exact: true }).click();
  await expect(summary).toHaveText("Views in this period1");
  await expect(page.locator("[data-insights-busy]")).toHaveCount(0);
  expect(variables.some((input) => input.hours === 24 && input.from === null)).toBe(true);
  expect(variables.filter((input) => input.hours === null).length).toBeGreaterThanOrEqual(2);
});
