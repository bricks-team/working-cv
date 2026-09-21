import { expect, test } from "@playwright/test";
import { makeSignature } from "better-auth/crypto";

const serverUrl = `http://localhost:${process.env.E2E_SERVER_PORT ?? "8787"}`;
const webUrl = `http://localhost:${process.env.E2E_WEB_PORT ?? "3000"}`;
const query = `query { viewer { viewStats(hours:24) { totalViews windowUniques breakdown { dimension value views } } } cvByUsername(username:"insights-owner") { viewStats { totalViews breakdown { value } } } }`;

test("collects minimized browser visits, protects owner stats, and honors opt-out", async ({
  browser,
  request,
}) => {
  const token = "working-cv-insights-session";
  const signature = await makeSignature(token, "working-cv-e2e-secret-with-32-characters");
  const headers = { cookie: `better-auth.session_token=${token}.${signature}`, origin: webUrl };
  const read = async () => {
    const response = await request.post(`${serverUrl}/api/graphql`, { data: { query }, headers });
    const body = await response.json();
    expect(body.errors).toBeUndefined();
    return body.data.viewer.viewStats;
  };
  const before = await read();
  const context = await browser.newContext({ storageState: { cookies: [], origins: [] } });
  const page = await context.newPage();
  const beacon = page.waitForRequest((beaconRequest) =>
    beaconRequest.url().endsWith("/api/cv-views"),
  );
  const accepted = page.waitForResponse((response) => response.url().endsWith("/api/cv-views"));
  await page.goto(`${webUrl}/insights-owner`, {
    referer: "https://www.linkedin.com/jobs?secret=not-for-analytics",
  });
  expect((await beacon).postDataJSON()).toEqual({
    username: "insights-owner",
    referrer: "https://www.linkedin.com",
  });
  expect((await accepted).status()).toBe(204);
  const after = await read();
  expect(after.totalViews).toBe(before.totalViews + 1);
  expect(after.breakdown).toEqual(
    expect.arrayContaining([
      { dimension: "source", value: "linkedin.com", views: 1 },
      { dimension: "browser", value: "Chrome", views: 1 },
      { dimension: "device", value: "desktop", views: 1 },
    ]),
  );
  const outsider = await request.post(`${serverUrl}/api/graphql`, {
    data: { query },
    headers: { origin: webUrl },
  });
  const outsiderData = (await outsider.json()).data;
  expect(outsiderData.cvByUsername.viewStats).toBeNull();
  const ignored = await context.request.post(`${serverUrl}/api/cv-views`, {
    data: { username: "insights-owner", referrer: "https://example.com" },
    headers: {
      origin: webUrl,
      "sec-gpc": "1",
      "user-agent": await page.evaluate(() => navigator.userAgent),
    },
  });
  expect(ignored.status()).toBe(204);
  expect((await read()).totalViews).toBe(after.totalViews);
  await page.evaluate(() => {
    history.pushState({}, "", "/explore");
  });
  await expect(page.getByRole("heading", { level: 1, name: "EXPLORE" })).toBeVisible();
  const internalBeacon = page.waitForResponse((response) =>
    response.url().endsWith("/api/cv-views"),
  );
  await page.evaluate(() => {
    history.pushState({}, "", "/insights-owner");
  });
  expect((await internalBeacon).status()).toBe(204);
  const internal = await read();
  expect(internal.totalViews).toBe(after.totalViews + 1);
  expect(internal.windowUniques).toBe(after.windowUniques);
  expect(internal.breakdown).toContainEqual({ dimension: "source", value: "internal", views: 1 });
  await context.close();
});
