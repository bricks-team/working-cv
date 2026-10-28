import { expect, test } from "./fixtures";

test.use({ storageState: { cookies: [], origins: [] } });

test("@smoke enables consent only after the login form hydrates", async ({ page }) => {
  let release!: () => void;
  const scriptsReady = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/*", async (route) => {
    if (route.request().resourceType() === "script") await scriptsReady;
    await route.continue();
  });
  try {
    await page.goto("/login", { waitUntil: "commit" });
    const checkbox = page.getByRole("checkbox");
    await expect(checkbox).toBeDisabled();
    release();
    await expect(checkbox).toBeEnabled();
    await checkbox.check();
    await expect(checkbox).toBeChecked();
    await expect(page.getByRole("button", { name: "Continue with Google" })).toBeEnabled();
  } finally {
    release();
  }
});

for (const width of [390, 768, 1280]) {
  test(`preserves explore geometry and fades in loaded content at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/login");
    await expect(page.locator("#login-title")).toHaveCSS("opacity", "1", { timeout: 20_000 });
    await expect(page.getByRole("checkbox")).toBeEnabled();
    await page.getByRole("checkbox").check();
    await expect(page.getByRole("button", { name: "Dev login" })).toBeEnabled();
    let release!: () => void;
    const response = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route("**/api/graphql", async (route) => {
      await response;
      await route.fulfill({
        json: {
          data: {
            recentCvs: [
              {
                username: "explore-user",
                displayName: "Explore User",
                avatarUrl: null,
                headline: "Product designer",
                location: "Seoul",
              },
            ],
          },
        },
      });
    });
    await page.evaluate(() => {
      window.history.pushState({}, "", "/explore");
      window.dispatchEvent(new PopStateEvent("popstate"));
    });
    const skeleton = page.locator("[data-explore-skeleton-card]").first();
    await expect(skeleton).toBeVisible();
    const before = await skeleton.boundingBox();
    const heading = await page.getByRole("heading", { level: 1 }).boundingBox();
    const bars = await skeleton
      .locator("[data-skeleton-radius='8']")
      .evaluateAll((elements) => elements.map((element) => element.getBoundingClientRect().height));
    expect(bars).toEqual([15, 14, 14, 12]);
    await page.evaluate(() => {
      document.addEventListener("animationstart", (event) => {
        if (
          !(event.target instanceof HTMLElement) ||
          !event.target.hasAttribute("data-explore-content")
        )
          return;
        event.target.getAnimations().forEach((animation) => {
          animation.pause();
          animation.currentTime = 100;
        });
      });
    });
    await page.screenshot({ path: `/tmp/explore-skeleton-after-${width}.png` });
    release();
    const card = page.getByRole("link", { name: /Explore User/ });
    await expect(card).toBeVisible();
    const after = await card.boundingBox();
    expect(after).toEqual(before);
    expect(await page.getByRole("heading", { level: 1 }).boundingBox()).toEqual(heading);
    const content = page.locator("[data-explore-content]");
    await expect
      .poll(() => content.evaluate((el) => Number(getComputedStyle(el).opacity)))
      .toBeGreaterThan(0);
    const opacity = await content.evaluate((el) => Number(getComputedStyle(el).opacity));
    expect(opacity).toBeGreaterThan(0);
    expect(opacity).toBeLessThan(1);
    await content.evaluate((el) => el.getAnimations().forEach((animation) => animation.finish()));
    await expect(content).toHaveCSS("opacity", "1", { timeout: 20_000 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect(content).toHaveCSS("animation-name", "none");
    await expect(content).toHaveCSS("opacity", "1", { timeout: 20_000 });
    console.log(JSON.stringify({ width, before, after, bars, midpointOpacity: opacity }));
    await page.screenshot({ path: `/tmp/explore-after-${width}.png` });
  });
}

for (const width of [320, 390, 1280]) {
  test(`aligns wrapped consent and supports keyboard consent at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/login");
    await expect(page.locator("#login-title")).toHaveCSS("opacity", "1", { timeout: 20_000 });
    const checkbox = page.getByRole("checkbox");
    await expect(checkbox).toBeEnabled();
    const label = page.locator("label");
    const { controlY, labelY } = await checkbox.evaluate((control) => ({
      controlY: control.getBoundingClientRect().y,
      labelY: control.closest("label")?.getBoundingClientRect().y,
    }));
    expect(controlY).toBe(labelY);
    await expect(page.getByRole("button", { name: "Continue with Google" })).toBeDisabled();
    await checkbox.focus();
    await page.keyboard.press("Space");
    await expect(checkbox).toBeChecked();
    await expect(page.getByRole("button", { name: "Continue with Google" })).toBeEnabled();
    await page
      .context()
      .route("**/legals/**", (route) => route.fulfill({ body: "Terms", contentType: "text/html" }));
    const popupPromise = page.waitForEvent("popup");
    await label.getByRole("link", { name: "Terms of Service" }).click();
    const popup = await popupPromise;
    await popup.close();
    await expect(checkbox).toBeChecked();
    await page.screenshot({ path: `/tmp/login-after-${width}.png` });
  });
}
