import { expect, test } from "./fixtures";

test("@smoke keeps the workspace sidebar mounted across sections and pages", async ({ page }) => {
  const hydrationErrors: string[] = [];
  page.on("pageerror", (error) => {
    if (error.message.includes("Hydration")) hydrationErrors.push(error.message);
  });
  page.on("console", (message) => {
    if (message.type() === "error" && message.text().includes("Hydration"))
      hydrationErrors.push(message.text());
  });
  await page.goto("/dashboard");
  await expect(page.locator("[data-dashboard-ready]")).toBeVisible();
  const sidebar = page.getByRole("navigation", { name: "CV content" }).first();
  const originalSidebar = await sidebar.elementHandle();
  if (!originalSidebar) throw new Error("Workspace sidebar is missing");
  const requests: string[] = [];
  page.on("request", (request) => {
    if (request.resourceType() === "document" || request.url().includes("/_serverFn/")) {
      requests.push(request.url());
    }
  });
  await page.getByRole("button", { name: "Collapse navigation" }).click();
  await sidebar.getByRole("link", { name: "Experience", exact: true }).press("Enter");
  await expect(page).toHaveURL(/section=positions/);
  await expect(sidebar).toHaveAttribute("data-side-navigation-state", "collapsed");
  await sidebar.getByRole("link", { name: "Projects", exact: true }).click();
  await expect(page).toHaveURL(/section=projects/);
  await page.goBack();
  await expect(page).toHaveURL(/section=positions/);
  await page.goForward();
  await expect(page).toHaveURL(/section=projects/);
  const visit = async (label: string, path: string) => {
    await sidebar.getByRole("link", { name: label, exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`${path.replace("?", "\\?")}$`));
    await expect(sidebar).toHaveAttribute("data-side-navigation-state", "collapsed");
    expect(await originalSidebar.evaluate((element) => element.isConnected)).toBe(true);
  };
  await visit("MCP connections", "/mcp");
  await visit("Insights", "/insights");
  await visit("Profile", "/dashboard?section=profile");
  await expect(page.locator("[data-dashboard-ready]")).toBeVisible();
  expect(requests).toEqual([]);
  expect(hydrationErrors).toEqual([]);
});

test("preserves unsaved edits when workspace navigation and sign-out are cancelled", async ({
  page,
}) => {
  await page.goto("/dashboard");
  await expect(page.locator("[data-dashboard-ready]")).toBeVisible();
  await expect(page.locator("[data-dashboard-skeleton-layer]")).toHaveCount(0);
  const displayName = page.getByRole("textbox", { name: "Display name", exact: true });
  await displayName.fill("Unsaved workspace draft");
  const cancel = async (action: () => Promise<void>) => {
    const confirmation = page.waitForEvent("dialog");
    const pending = action();
    const dialog = await confirmation;
    expect(dialog.type()).toBe("confirm");
    await dialog.dismiss();
    await pending;
  };
  await cancel(() => page.getByRole("link", { name: "MCP connections", exact: true }).click());
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(displayName).toHaveValue("Unsaved workspace draft");
  const signOutRequests: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("/sign-out")) signOutRequests.push(request.url());
  });
  await page.getByTitle("Profile settings").click();
  await cancel(() => page.getByRole("menuitem", { name: "Sign out", exact: true }).click());
  await expect(displayName).toHaveValue("Unsaved workspace draft");
  expect(signOutRequests).toEqual([]);
});
