import { expect, isolatedTest, test, type Page } from "./fixtures";

function trackHydrationErrors(page: Page) {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error" && /hydrat/i.test(message.text())) errors.push(message.text());
  });
  page.on("pageerror", (error) => {
    if (/hydrat/i.test(error.message)) errors.push(error.message);
  });
  return errors;
}

async function expectReflow(page: Page) {
  expect(await page.evaluate(() => document.body.scrollWidth)).toBeLessThanOrEqual(
    await page.evaluate(() => window.innerWidth),
  );
  await expect(page.getByRole("main")).toHaveCount(1);
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
}

for (const locale of ["en", "ko"]) {
  test.describe(`public page reflow in ${locale}`, () => {
    test.use({ storageState: { cookies: [], origins: [] }, locale });
    test("@smoke keeps public pages usable at 320px", async ({ page, context }) => {
      test.setTimeout(90_000);
      const hydrationErrors = trackHydrationErrors(page);
      await page.setViewportSize({ width: 320, height: 900 });
      await page.emulateMedia({ reducedMotion: "reduce" });
      await context.addCookies([
        { name: "PARAGLIDE_LOCALE", value: locale, domain: "localhost", path: "/" },
      ]);
      for (const path of [
        "/",
        "/login",
        "/explore",
        "/explore-user",
        "/s/invalid",
        "/faq",
        "/support",
        "/legals/privacy",
        "/legals/terms",
        "/missing/page",
      ]) {
        // oxlint-disable-next-line eslint/no-await-in-loop -- Each step navigates the same page.
        await test.step(path, async () => {
          await page.goto(path);
          await expect
            .poll(() => page.evaluate(() => document.documentElement.style.backgroundColor))
            .toBe("");
          await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
          await expectReflow(page);
        });
      }
      expect(hydrationErrors).toEqual([]);
    });
  });

  isolatedTest.describe(`workspace page reflow in ${locale}`, () => {
    isolatedTest.use({ locale });
    isolatedTest(
      "@smoke keeps every editor section and workspace page inside the narrow viewport",
      async ({ page, context }) => {
        isolatedTest.setTimeout(90_000);
        const hydrationErrors = trackHydrationErrors(page);
        await page.setViewportSize({ width: 320, height: 900 });
        await page.emulateMedia({ reducedMotion: "reduce" });
        await context.addCookies([
          { name: "PARAGLIDE_LOCALE", value: locale, domain: "localhost", path: "/" },
        ]);
        for (const section of [
          "profile",
          "positions",
          "educations",
          "projects",
          "certifications",
          "settings",
        ]) {
          // oxlint-disable-next-line eslint/no-await-in-loop -- Each step navigates the same page.
          await isolatedTest.step(section, async () => {
            await page.goto(`/dashboard?section=${section}`);
            await expect(page.locator("[data-dashboard-ready]")).toBeVisible();
            await expect(page.locator("[data-dashboard-skeleton-layer]")).toHaveCount(0);
            await expectReflow(page);
            if (section === "settings") {
              const input = await page.locator("#username").boundingBox();
              const save = await page
                .getByRole("button", {
                  name: locale === "ko" ? "사용자명 저장" : "Save username",
                  exact: true,
                })
                .boundingBox();
              expect(input).not.toBeNull();
              expect(save?.y).toBeGreaterThanOrEqual((input?.y ?? 0) + (input?.height ?? 0));
              const description = await page
                .locator("#language-preference-description")
                .boundingBox();
              expect(description?.width).toBeGreaterThanOrEqual(160);
            }
          });
        }
        for (const path of ["/insights", "/mcp"]) {
          // oxlint-disable-next-line eslint/no-await-in-loop -- Each step navigates the same page.
          await isolatedTest.step(path, async () => {
            await page.goto(path);
            await expect
              .poll(() => page.evaluate(() => document.documentElement.style.backgroundColor))
              .toBe("");
            if (path === "/insights") {
              await expect(page.locator("[data-insights-panel]")).toHaveCount(1);
              await expect(page.locator("[data-insights-panel]")).toBeVisible();
              await expect(page.locator("[data-insights-busy]")).toHaveCount(0);
            }
            await expectReflow(page);
          });
        }
        expect(hydrationErrors).toEqual([]);
      },
    );
  });
}

test("honors reduced motion while retaining button activation and keyboard focus", async ({
  page,
  context,
}) => {
  await context.clearCookies();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("main")).toBeFocused();
  const start = page.getByRole("link", { name: "Get started" });
  await page.keyboard.press("Tab");
  await expect(start).toBeFocused();
  await expect(start).toHaveCSS("outline-style", "solid");
  const box = await start.boundingBox();
  if (!box) throw new Error("Start action is not visible");
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await expect(start).toHaveCSS("scale", "1");
  await page.mouse.up();
  await expect(page).toHaveURL(/\/login/);
});

test("keeps one landmark around route errors and supports retry", async ({ page }) => {
  await page.route("**/api/graphql", (route) =>
    route.fulfill({ status: 503, body: "Unavailable" }),
  );
  await page.goto("/");
  await expect
    .poll(() => page.evaluate(() => document.documentElement.style.backgroundColor))
    .toBe("");
  await page.getByRole("link", { name: "Explore", exact: true }).click();
  await expect(page.getByRole("alert")).toBeVisible();
  await expect(page.getByRole("main")).toHaveCount(1);
  await expect(page.getByRole("link", { name: "Skip to content" })).toHaveCount(1);
  await page.unroute("**/api/graphql");
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByRole("heading", { name: /^explore$/i })).toBeVisible();
  await expect(page.getByRole("main")).toHaveCount(1);
});
