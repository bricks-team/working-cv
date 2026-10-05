import { expect, isolatedTest, test } from "./fixtures";

const payload = JSON.stringify({
  profile: { displayName: "Skeleton Reader", headline: "Designer", phone: "010-1234-5678" },
  positions: [
    {
      id: "position",
      company: "Studio",
      role: "Designer",
      employmentType: "full-time",
      showInCv: true,
      startDate: "2024-01",
      endDate: "2026-06",
    },
  ],
  positionOrder: ["position"],
  projects: [],
  projectOrder: [],
  educations: [],
  educationOrder: [],
  certifications: [],
  certificationOrder: [],
});

for (const locale of ["en", "ko"]) {
  test.describe(locale, () => {
    test.use({ locale });
    for (const viewportWidth of [390, 768, 1280]) {
      for (const section of [
        "profile",
        "settings",
        "positions",
        "educations",
        "projects",
        "certifications",
      ]) {
        test(`maps ${section} loading layout in ${locale} at ${viewportWidth}px`, async ({
          page,
          context,
        }, testInfo) => {
          await page.setViewportSize({ width: viewportWidth, height: 900 });
          await context.addCookies([
            { name: "PARAGLIDE_LOCALE", value: locale, domain: "localhost", path: "/" },
          ]);
          await page.emulateMedia({ reducedMotion: "reduce" });
          let release!: () => void;
          const pending = new Promise<void>((resolve) => {
            release = resolve;
          });
          await page.route("**/api/graphql", async (route) => {
            await pending;
            await route.fulfill({
              json: {
                data: {
                  viewer: {
                    id: "skeleton-viewer",
                    preferredLocale: "auto",
                    shareToken: null,
                    publicSnapshot: null,
                    document: { payload, revision: 1, version: 1 },
                  },
                },
              },
            });
          });
          await page.goto(`/dashboard?section=${section}`);
          const loading = page.locator("[data-dashboard-skeleton-layer]");
          await expect(loading).toBeVisible();
          await page.evaluate(() => document.fonts.ready);
          const selector =
            section === "profile"
              ? "form, input:not([type=file]):not([type=hidden]), textarea, fieldset"
              : section === "settings"
                ? "[data-layout-skeleton] section, [data-dashboard-settings-row]"
                : "[data-sortable-row]";
          const boxes = await loading.locator(selector).evaluateAll((elements) =>
            elements.map((el) => {
              const { x, y, width, height } = el.getBoundingClientRect();
              return { x, y, width, height };
            }),
          );
          if (section === "settings") {
            await expect(loading.locator("figure, input[type=color]")).toHaveCount(0);
            await expect(loading.locator('[id^="cv-theme-"]')).toHaveCount(0);
          }
          if (section === "profile" || section === "settings") {
            await expect(loading.locator("[data-layout-skeleton]")).toHaveAttribute("inert", "");
            await expect(loading.getByRole("textbox")).toHaveCount(0);
          }
          await page.screenshot({ path: testInfo.outputPath("loading.png"), fullPage: true });
          release();
          const ready = page.locator("[data-dashboard-ready]");
          await expect(ready).toBeVisible();
          await expect(loading).toHaveCount(0);
          if (section === "profile" || section === "settings") {
            const loadedSelector =
              section === "settings"
                ? "[data-dashboard-layout-panel] section section, [data-dashboard-settings-row]"
                : selector;
            const after = await ready.locator(loadedSelector).evaluateAll((elements) =>
              elements.map((el) => {
                const { x, y, width, height } = el.getBoundingClientRect();
                return { x, y, width, height };
              }),
            );
            expect(after).toEqual(boxes);
          } else if (section === "positions") {
            expect(await ready.locator("[data-sortable-row]").first().boundingBox()).toEqual(
              boxes[0],
            );
          } else {
            expect(await ready.locator("[data-dashboard-list-card]").boundingBox()).toEqual(
              boxes[0],
            );
          }
          expect(
            await page.evaluate(
              () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
            ),
          ).toBeLessThanOrEqual(0);
          await page.screenshot({ path: testInfo.outputPath("loaded.png"), fullPage: true });
        });
      }
    }
  });
}

for (const viewportWidth of [390, 768, 1280]) {
  for (const address of ["/skeleton-reader", "/s/abcdefghijklmnopqrstuv"]) {
    test(`maps public CV columns for ${address} at ${viewportWidth}px`, async ({
      page,
    }, testInfo) => {
      await page.setViewportSize({ width: viewportWidth, height: 900 });
      await page.goto("/support");
      await page.waitForLoadState("networkidle");
      let release!: () => void;
      const pending = new Promise<void>((resolve) => {
        release = resolve;
      });
      await page.route("**/api/graphql", async (route) => {
        await pending;
        const cv = {
          id: "skeleton-reader",
          username: "skeleton-reader",
          avatarUrl: "/favicon.svg",
          publicSnapshot: { payload, version: 1 },
        };
        await route.fulfill({ json: { data: { cvByUsername: cv, cvByShareToken: cv } } });
      });
      await page.evaluate((destination) => {
        window.history.pushState({}, "", destination);
        window.dispatchEvent(new PopStateEvent("popstate"));
      }, address);
      const skeleton = page.locator("[data-cv-skeleton]");
      await expect(skeleton).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      const identity = await skeleton.locator("[data-cv-skeleton-identity]").boundingBox();
      const summary = await skeleton
        .locator("[data-cv-skeleton-entry-summary]")
        .first()
        .boundingBox();
      const columns = await skeleton
        .locator("[data-cv-skeleton-entry]")
        .first()
        .locator(":scope > *")
        .evaluateAll((els) =>
          els.map((el) => {
            const box = el.getBoundingClientRect();
            return { x: box.x, width: box.width };
          }),
        );
      await page.screenshot({ path: testInfo.outputPath("loading.png"), fullPage: true });
      release();
      const ready = page.locator("[data-public-cv]");
      await expect(ready).toBeVisible();
      const loadedSummary = await ready
        .locator("[data-public-cv-entry-content]")
        .first()
        .locator(":scope > div")
        .first()
        .boundingBox();
      expect(loadedSummary?.height).toBe(summary?.height);
      const loadedIdentity = await ready.locator("[data-public-cv-identity]").boundingBox();
      expect(loadedIdentity).toMatchObject({
        x: identity?.x,
        y: identity?.y,
        height: identity?.height,
      });
      expect(
        await ready
          .locator("[data-public-cv-entry]")
          .first()
          .locator(":scope > *")
          .evaluateAll((els) =>
            els.map((el) => {
              const box = el.getBoundingClientRect();
              return { x: box.x, width: box.width };
            }),
          ),
      ).toEqual(columns);
      await page.screenshot({ path: testInfo.outputPath("loaded.png"), fullPage: true });
    });
  }
}

for (const viewportWidth of [390, 1280]) {
  for (const address of ["/login", "/mcp"]) {
    test(`maps session-loading ${address} at ${viewportWidth}px`, async ({
      page,
      context,
    }, testInfo) => {
      if (address === "/login") await context.clearCookies();
      await page.setViewportSize({ width: viewportWidth, height: 900 });
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto("/support");
      await page.waitForLoadState("networkidle");
      let release!: () => void;
      const pending = new Promise<void>((resolve) => {
        release = resolve;
      });
      await page.route("**/_serverFn/**", async (route) => {
        await pending;
        await route.continue();
      });
      await page.evaluate((destination) => {
        history.pushState({}, "", destination);
        dispatchEvent(new PopStateEvent("popstate"));
      }, address);
      const skeleton = page.locator("[data-layout-skeleton]");
      await expect(skeleton).toBeVisible();
      await expect(page.getByRole("status")).toHaveText(
        address === "/login" ? "Loading sign-in page" : "Loading dashboard",
      );
      const selector = address === "/login" ? "h1,button" : "h1,h2:not(.sr-only),pre";
      const boxes = await skeleton.locator(selector).evaluateAll((els) =>
        els.map((el) => {
          const { x, y, width, height } = el.getBoundingClientRect();
          return { x, y, width, height };
        }),
      );
      await page.screenshot({ path: testInfo.outputPath("loading.png"), fullPage: true });
      release();
      await expect(skeleton).toHaveCount(0);
      const loaded =
        address === "/login"
          ? page.locator("#main-content")
          : page.locator("[data-dashboard-content]");
      expect(
        await loaded.locator(selector).evaluateAll((els) =>
          els.map((el) => {
            const { x, y, width, height } = el.getBoundingClientRect();
            return { x, y, width, height };
          }),
        ),
      ).toEqual(boxes);
    });
  }
}

isolatedTest.describe("onboarding pending layout", () => {
  isolatedTest.use({ accountHasUsername: false });
  for (const viewportWidth of [390, 1280]) {
    isolatedTest(`maps username setup at ${viewportWidth}px`, async ({ page }, testInfo) => {
      await page.setViewportSize({ width: viewportWidth, height: 900 });
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto("/support");
      await page.waitForLoadState("networkidle");
      let release!: () => void;
      const pending = new Promise<void>((resolve) => {
        release = resolve;
      });
      await page.route("**/_serverFn/**", async (route) => {
        await pending;
        await route.continue();
      });
      await page.evaluate(() => {
        history.pushState({}, "", "/onboarding/getting-started");
        dispatchEvent(new PopStateEvent("popstate"));
      });
      const skeleton = page.locator("[data-layout-skeleton]");
      await expect(skeleton).toBeVisible();
      await expect(page.getByRole("status")).toHaveText("Loading username setup");
      const boxes = await skeleton.locator("h1,input,button").evaluateAll((els) =>
        els.map((el) => {
          const { x, y, width, height } = el.getBoundingClientRect();
          return { x, y, width, height };
        }),
      );
      await page.screenshot({ path: testInfo.outputPath("loading.png"), fullPage: true });
      release();
      await expect(skeleton).toHaveCount(0);
      expect(
        await page
          .locator("#main-content")
          .locator("h1,input,button")
          .evaluateAll((els) =>
            els.map((el) => {
              const { x, y, width, height } = el.getBoundingClientRect();
              return { x, y, width, height };
            }),
          ),
      ).toEqual(boxes);
    });
  }
});
