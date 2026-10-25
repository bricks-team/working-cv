import { expect, test } from "./fixtures";

test.use({ timezoneId: "America/Los_Angeles" });

for (const daily of [false, true]) {
  test(`reads ${daily ? "daily" : "hourly"} buckets with hover, click and keyboard`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.route("**/api/graphql", async (route) => {
      if (!route.request().postData()?.includes("InsightsRouteQuery")) return route.continue();
      await route.fulfill({
        json: {
          data: {
            viewer: {
              id: "insights-detail-fixture",
              publicSnapshot: null,
              viewStats: {
                asOf: "2026-10-05T12:30:00Z",
                totalViews: 1234,
                windowUniques: 12,
                days: [{ day: "2026-10-05", views: 1234, uniques: 12 }],
                hours: [{ hour: "2026-10-05T12", views: 1234, uniques: 12 }],
                breakdown: [],
              },
            },
          },
        },
      });
    });
    await page.goto(daily ? "/insights?from=2026-10-04&to=2026-10-05" : "/insights");
    const bars = page.locator("button[data-insights-bar]");
    const detail = page.locator("[data-insights-chart-detail]");
    await expect(bars).toHaveCount(daily ? 2 : 24, { timeout: 20_000 });

    await bars.last().hover();
    await expect(detail).toContainText("Monday");
    await expect(detail).toContainText("Oct 5, 2026");
    await expect(detail).toContainText("1,234");
    await expect(detail).toContainText("12");
    if (!daily) await expect(detail).toContainText("5:00");
    await bars.last().click();
    await page.mouse.move(0, 0);
    await expect(detail).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(detail).not.toBeVisible();

    await bars.last().focus();
    await page.keyboard.press("ArrowLeft");
    await expect(bars.nth(daily ? 0 : 22)).toBeFocused();
    await expect(detail).toContainText(daily ? "Sunday" : "4:00");
    await expect(detail).toContainText("Views0");
    await page.keyboard.press("Home");
    await expect(bars.first()).toBeFocused();
    await page.keyboard.press("End");
    await expect(bars.last()).toBeFocused();
    await expect(detail).toContainText("1,234");
    await page.getByRole("heading", { name: "CV insights", exact: true, level: 2 }).click();
    await expect(detail).not.toBeVisible();
    if (daily) {
      await page.goto("/insights?from=2025-10-06&to=2026-10-05");
      await expect(bars).toHaveCount(365);
      await bars.last().click();
      await expect(detail).toContainText("Monday");
      await page.keyboard.press("Home");
      await expect(bars.first()).toBeFocused();
      await expect(detail).toContainText("Oct 6, 2025");
      expect(
        await bars.first().evaluate((bar) => bar.getBoundingClientRect().width),
      ).toBeGreaterThan(0);
    }
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
      ),
    ).toBe(true);
  });
}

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

test("opens insights when the server function transport is unavailable after dashboard load", async ({
  page,
}) => {
  await page.goto("/dashboard");
  await expect(page.getByRole("link", { name: "Insights", exact: true }).first()).toBeVisible();
  let serverFunctionRequests = 0;
  await page.route("**/_serverFn/**", (route) => {
    serverFunctionRequests += 1;
    return route.abort();
  });

  await page.getByRole("link", { name: "Insights", exact: true }).first().click();
  await expect(page.locator("[data-insights-busy]")).toHaveCount(0, { timeout: 20_000 });
  await expect(page.getByRole("link", { name: "Insights", exact: true }).first()).toHaveAttribute(
    "aria-current",
    "page",
  );
  expect(serverFunctionRequests).toBe(0);
});

for (const { width, empty, locale } of [
  ...[390, 768, 1280].flatMap((viewportWidth) =>
    [false, true].map((emptyResponse) => ({
      width: viewportWidth,
      empty: emptyResponse,
      locale: "en",
    })),
  ),
  { width: 390, empty: false, locale: "ko" },
  { width: 1280, empty: false, locale: "ko" },
]) {
  test(`matches ${empty ? "empty" : "populated"} insights geometry through loading at ${width}px in ${locale}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.context().addCookies(
      ["PARAGLIDE_LOCALE", "WORKING_CV_LANGUAGE_PREFERENCE"].map((name) => ({
        name,
        value: locale,
        url: `http://localhost:${process.env.E2E_WEB_PORT ?? "3000"}`,
      })),
    );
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
                totalViews: empty ? 0 : 1234,
                windowUniques: empty ? 0 : 12,
                days: [],
                hours: empty
                  ? []
                  : [{ hour: new Date().toISOString().slice(0, 13), views: 1234, uniques: 12 }],
                breakdown: empty
                  ? []
                  : [
                      { dimension: "source", value: "linkedin.com", views: 12 },
                      { dimension: "device", value: "desktop", views: 12 },
                      { dimension: "browser", value: "Chrome", views: 12 },
                    ],
              },
            },
          },
        },
      });
    });
    await page.goto("/insights");
    await expect(page.locator("html")).toHaveAttribute("lang", locale);
    await expect(
      page
        .locator(
          width < 768
            ? "[data-dashboard-mobile-header]"
            : '[data-telemetry-click="dashboard.insights"]',
        )
        .first(),
    ).toBeVisible();
    await expect(page.locator("[data-insights-busy]")).toBeAttached();
    const panel = page.locator("[data-insights-panel]");
    const before = await panel.boundingBox();
    const cards = await page
      .locator("[data-insights-summary-card]")
      .evaluateAll((elements) => elements.map((el) => el.getBoundingClientRect().toJSON()));
    const chart = page.locator("[data-insights-chart]");
    const chartBefore = await chart.boundingBox();
    const barsBefore = await chart
      .locator("[data-insights-bar]")
      .evaluateAll((elements) => elements.map((el) => el.getBoundingClientRect().toJSON()));
    const valuesBefore = await panel
      .locator("[data-insights-value]")
      .evaluateAll((elements) => elements.map((el) => el.getBoundingClientRect().toJSON()));
    const breakdowns = page.locator("[data-insights-breakdown]");
    const rowsBefore = await breakdowns.evaluateAll((elements) =>
      elements.map((el) => el.querySelector("li")?.getBoundingClientRect().toJSON()),
    );
    if (width >= 768)
      await expect(
        page.getByRole("button", {
          name: locale === "ko" ? "내비게이션 접기" : "Collapse navigation",
          exact: true,
        }),
      ).toBeVisible();
    await page.screenshot({ path: test.info().outputPath("pending.png"), fullPage: true });
    release();
    await expect(page.locator("[data-insights-busy]")).toHaveCount(0, { timeout: 20_000 });
    const after = await panel.boundingBox();
    expect(after).toEqual(before);
    expect(
      await page
        .locator("[data-insights-summary-card]")
        .evaluateAll((elements) => elements.map((el) => el.getBoundingClientRect().toJSON())),
    ).toEqual(cards);
    expect(await chart.boundingBox()).toEqual(chartBefore);
    expect(
      await panel
        .locator("[data-insights-value]")
        .evaluateAll((elements) => elements.map((el) => el.getBoundingClientRect().toJSON())),
    ).toEqual(valuesBefore);
    if (!empty) {
      const barsAfter = await chart.locator("[data-insights-bar-fill]").evaluateAll((elements) =>
        elements.map((el) => ({
          ...el.getBoundingClientRect().toJSON(),
          background: getComputedStyle(el).backgroundColor,
        })),
      );
      expect(barsAfter.map(({ x, width: barWidth }) => ({ x, width: barWidth }))).toEqual(
        barsBefore.map(({ x, width: barWidth }) => ({ x, width: barWidth })),
      );
      expect(Math.max(...barsAfter.map((bar) => bar.height))).toBe(barsBefore[0]?.height);
      expect(
        barsAfter.every((bar) => !["rgba(0, 0, 0, 0)", "transparent"].includes(bar.background)),
      ).toBe(true);
    }
    const rowsAfter = empty
      ? []
      : await breakdowns.evaluateAll((elements) =>
          elements.map((el) => el.querySelector("li")?.getBoundingClientRect().toJSON()),
        );
    if (!empty) expect(rowsAfter).toEqual(rowsBefore);
    else
      await expect(page.getByText("No views recorded yet.", { exact: true }).first()).toBeVisible();
    await test.info().attach("geometry.json", {
      body: JSON.stringify(
        {
          width,
          panelBefore: before,
          panelAfter: after,
          chartBefore,
          chartAfter: await chart.boundingBox(),
          rowsBefore,
          rowsAfter,
        },
        null,
        2,
      ),
      contentType: "application/json",
    });
    await page.screenshot({ path: test.info().outputPath("loaded.png"), fullPage: true });
  });
}

test("shows statistics skeletons during filter requests and keeps the latest selection", async ({
  page,
}) => {
  await page.goto("/dashboard");
  await expect(page.getByRole("textbox", { name: "Display name", exact: true })).toBeVisible({
    timeout: 20_000,
  });
  const today = new Date().toISOString().slice(0, 10);
  const hour = new Date().toISOString().slice(0, 13);
  const variables: { from: string | null; to: string | null; hours: number | null }[] = [];
  let release30Days!: () => void;
  const thirtyDayGate = new Promise<void>((resolve) => {
    release30Days = resolve;
  });
  let release7Days!: () => void;
  const sevenDayGate = new Promise<void>((resolve) => {
    release7Days = resolve;
  });
  await page.route("**/api/graphql", async (route) => {
    if (!route.request().postData()?.includes("InsightsRouteQuery")) return route.continue();
    const input = route.request().postDataJSON().variables;
    variables.push(input);
    const days = input.hours
      ? 1
      : Math.round((Date.parse(input.to) - Date.parse(input.from)) / 86400000) + 1;
    if (days === 30) await thirtyDayGate;
    if (days === 7) await sevenDayGate;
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
  const ranges = page.getByRole("tablist", { name: "Time range" });
  const last24Hours = ranges.getByRole("tab", { name: "Last 24 hours", exact: true });
  const last7Days = ranges.getByRole("tab", { name: "Last 7 days", exact: true });
  const last30Days = ranges.getByRole("tab", { name: "Last 30 days", exact: true });
  const panel = page.locator("[data-insights-panel]");
  const history = panel.locator("[data-insights-history]");
  const summary = page.locator("[data-insights-summary-card]").nth(1);
  await expect(summary).toHaveText("Views in this period1");
  await history.locator("summary").click();
  await expect(history).toHaveAttribute("open", "");
  await last30Days.click();
  await expect(page.locator("[data-insights-busy]")).toBeAttached();
  await expect(last30Days).toHaveAttribute("aria-selected", "true");
  await expect(page).toHaveURL(/[?&]preset=30d/);
  await expect(panel.locator("[data-insights-value] [data-skeleton-tone]")).toHaveCount(3);
  await expect(summary).toHaveText("Views in this period");
  await expect(panel.locator("[data-insights-chart] [data-skeleton-tone]")).toHaveCount(30);
  await expect(
    panel
      .locator("[data-insights-breakdown]")
      .filter({ has: page.locator("[data-skeleton-tone]") }),
  ).toHaveCount(3);
  await expect(history.locator("[data-skeleton-tone]")).toBeVisible();
  await expect(history).toHaveAttribute("inert", "");
  await expect(page.locator("nav [data-skeleton-tone]")).toHaveCount(0);
  await expect(last24Hours).toBeEnabled();
  await expect(last7Days).toBeEnabled();
  await expect(page.locator("output[aria-busy]")).toHaveCount(0);
  await page.screenshot({ path: test.info().outputPath("filter-loading.png"), fullPage: true });
  release30Days();
  await expect(summary).toHaveText("Views in this period30");
  await expect(page.locator("[data-insights-busy]")).toHaveCount(0);
  await expect(panel.locator("[data-skeleton-tone]")).toHaveCount(0);
  await expect(history).not.toHaveAttribute("inert");

  const sevenDayRequest = page.waitForRequest((request) => {
    if (!request.postData()?.includes("InsightsRouteQuery")) return false;
    const { from, to, hours } = request.postDataJSON().variables;
    return hours === null && Date.parse(to) - Date.parse(from) === 6 * 86400000;
  });
  await last7Days.click();
  const pendingRequest = await sevenDayRequest;
  await expect(page.locator("[data-insights-busy]")).toBeAttached();
  await expect(panel.locator("[data-insights-chart] [data-skeleton-tone]")).toHaveCount(7);
  await last24Hours.click();
  await expect(summary).toHaveText("Views in this period1");
  await expect(page.locator("[data-insights-busy]")).toHaveCount(0, { timeout: 20_000 });
  const lateResponse = page.waitForResponse((response) => response.request() === pendingRequest);
  release7Days();
  await (await lateResponse).finished();
  await expect(last24Hours).toHaveAttribute("aria-selected", "true");
  await expect(page).toHaveURL(/[?&]preset=24h/);
  await expect(summary).toHaveText("Views in this period1");
  await expect(panel.locator("[data-skeleton-tone]")).toHaveCount(0);
  expect(variables.some((input) => input.hours === 24 && input.from === null)).toBe(true);
  expect(variables.filter((input) => input.hours === null).length).toBeGreaterThanOrEqual(2);
});

test("keeps the collapsed navigation mounted while a filter changes with slow authentication", async ({
  page,
}) => {
  await page.goto("/insights");
  await expect(page.locator("[data-insights-summary-card]").first()).toContainText("Total views");
  await expect(page.locator("[data-insights-busy]")).toHaveCount(0, { timeout: 20_000 });
  await page.getByRole("button", { name: "Collapse navigation", exact: true }).click();
  const toggle = page.getByRole("button", { name: "Expand navigation", exact: true });
  await expect(toggle).toBeVisible();
  const original = await toggle.elementHandle();
  let sessionRequests = 0;
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/*", async (route) => {
    if (
      route.request().url().includes("/_serverFn/") ||
      route.request().url().includes("/api/auth/get-session")
    ) {
      sessionRequests += 1;
      await gate;
    }
    if (route.request().postData()?.includes("InsightsRouteQuery")) await gate;
    await route.continue();
  });
  await page.getByRole("tab", { name: "Last 30 days", exact: true }).click();
  await expect(page.locator("[data-insights-busy]")).toBeAttached();
  await expect(page.locator("[data-insights-value] [data-skeleton-tone]")).toHaveCount(3);
  await expect(page.locator("[data-insights-chart] [data-skeleton-tone]")).toHaveCount(30);
  await expect(page.locator("nav [data-skeleton-tone]")).toHaveCount(0);
  await expect(page.getByRole("tab", { name: "Last 30 days", exact: true })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await expect(toggle).toBeVisible();
  expect(await original?.evaluate((element) => element.isConnected)).toBe(true);
  expect(sessionRequests).toBe(0);
  release();
  await expect(page.locator("[data-insights-busy]")).toHaveCount(0, { timeout: 20_000 });
  await expect(toggle).toBeVisible();
  expect(await original?.evaluate((element) => element.isConnected)).toBe(true);
  expect(sessionRequests).toBe(0);
});

test("opens breakdown help and toggles detailed statistics with the keyboard", async ({ page }) => {
  await page.goto("/insights");
  await expect(page.locator("[data-insights-busy]")).toHaveCount(0, { timeout: 20_000 });
  const history = page.locator("[data-insights-history]");
  const summary = history.locator("summary");
  await expect(summary).toHaveText("Detailed statistics by period");
  await expect(history).not.toHaveAttribute("inert");
  await summary.focus();
  await page.keyboard.press("Enter");
  await expect(history).toHaveAttribute("open", "");
  await page.keyboard.press("Space");
  await expect(history).not.toHaveAttribute("open");

  const help = page.getByRole("button", { name: "About Referring sites counts" });
  await help.click();
  await expect(page.getByText("View counts by category.", { exact: false })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByText("View counts by category.", { exact: false })).not.toBeVisible();
  await expect(help).toBeFocused();
});
