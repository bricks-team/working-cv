import { expect, test, type Page } from "./fixtures";

const SETTINGS_URL = "/dashboard?section=settings";
const E2E_USERNAME = "e2e-user";
const SHARE_LINK_PATTERN = /\/s\/[A-Za-z0-9_-]{22}$/;

async function openSettings(page: Page) {
  await page.goto(SETTINGS_URL);
  await expect(page.getByRole("button", { name: "Save username" })).toBeVisible({
    timeout: 20_000,
  });
}

async function chooseVisibility(page: Page, option: string) {
  const visibility = page.getByRole("combobox", { name: "Who can see it" });
  if ((await visibility.textContent())?.trim() === option) return;
  await visibility.click();
  await page.getByRole("option", { name: option, exact: true }).click();
  if (option !== "Only me") {
    await page
      .getByRole("dialog", { name: "Preview CV", exact: true })
      .getByRole("button", { name: "Publish CV", exact: true })
      .click();
  }
  await expect(visibility).toHaveText(option);
}

function shareLinkField(page: Page) {
  return page.getByRole("textbox", { name: "Share link" });
}

test("keeps session navigation reads outside the credential-attempt limit", async ({ request }) => {
  const responses = await Promise.all(Array.from({ length: 32 }, () => request.get(SETTINGS_URL)));
  expect(responses.map((response) => response.status())).toEqual(
    Array.from({ length: 32 }, () => 200),
  );
});

/** The visibility control updates optimistically, so only the served page proves the change landed. */
async function expectPageServes(page: Page, url: string, text: string) {
  await expect(async () => {
    await page.goto(url);
    await expect(page.getByText(text)).toBeVisible({ timeout: 2_000 });
  }).toPass({ timeout: 15_000 });
}

test.describe("data export", () => {
  test("@smoke downloads an archive without server-only identifiers", async ({ page }) => {
    await openSettings(page);

    const download = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: "Download JSON" }).click(),
    ]).then(([event]) => event);

    const stream = await download.createReadStream();
    const chunks: Buffer[] = [];
    for await (const chunk of stream) chunks.push(chunk as Buffer);
    const archive = JSON.parse(Buffer.concat(chunks).toString("utf8")) as Record<string, unknown>;

    expect(download.suggestedFilename()).toMatch(/\.json$/);
    expect(archive).toHaveProperty("account");
    expect(archive.account).not.toHaveProperty("id");
    expect(archive).toMatchObject({ format: "working-cv-account-export", version: 2 });
    if (archive.cvDocument) expect(archive.cvDocument).toHaveProperty("version", 1);
    expect(archive).toHaveProperty("images");
    expect(JSON.stringify(archive)).not.toContain('"userId"');
  });
});

test.describe("account deletion", () => {
  test("only unlocks once the exact username is confirmed", async ({ page }) => {
    await openSettings(page);
    await page.getByRole("button", { name: "Delete account" }).click();

    const dialog = page.getByRole("dialog");
    await expect(dialog.getByText("This cannot be undone.")).toBeVisible();
    const confirmButton = dialog.getByRole("button", { name: "Delete permanently" });
    await expect(confirmButton).toBeDisabled();

    const confirmField = dialog.getByRole("textbox");
    await confirmField.fill("e2e-use");
    await expect(confirmButton).toBeDisabled();

    await confirmField.fill(E2E_USERNAME);
    await expect(confirmButton).toBeEnabled();

    await dialog.getByRole("button", { name: "Cancel" }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByRole("button", { name: "Save username" })).toBeVisible();
  });
});

test.describe("share link visibility", () => {
  // Earlier specs publish this account, so each case starts from a known private state.
  test.beforeEach(async ({ page }) => {
    await openSettings(page);
    await chooseVisibility(page, "Only me");
    await expect(shareLinkField(page)).toHaveValue("Publish your CV to create a share link");
  });

  test.afterEach(async ({ page }) => {
    await openSettings(page);
    await chooseVisibility(page, "Only me");
  });

  test("mints a working link when publishing and revokes it when going private", async ({
    browser,
    page,
  }) => {
    await chooseVisibility(page, "Anyone with the link");
    await expect(shareLinkField(page)).toHaveValue(SHARE_LINK_PATTERN, { timeout: 10_000 });
    const shareLink = await shareLinkField(page).inputValue();

    // A share link has to work for someone who is not signed in.
    const visitor = await browser.newContext({ storageState: { cookies: [], origins: [] } });
    const visitorPage = await visitor.newPage();
    await visitorPage.goto(shareLink);
    await expect(visitorPage.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(visitorPage.getByText("This link is no longer valid")).toBeHidden();

    // The public address stays closed while the CV is unlisted.
    await expectPageServes(visitorPage, `/${E2E_USERNAME}`, "CV not found");

    await chooseVisibility(page, "Only me");
    await expect(shareLinkField(page)).toHaveValue("Publish your CV to create a share link");

    await expectPageServes(visitorPage, shareLink, "This link is no longer valid");
    await visitor.close();
  });

  test("titles a shared CV the same way as its public address", async ({ browser, page }) => {
    await chooseVisibility(page, "Anyone with the link");
    await expect(shareLinkField(page)).toHaveValue(SHARE_LINK_PATTERN, { timeout: 10_000 });
    const shareLink = await shareLinkField(page).inputValue();

    const visitor = await browser.newContext({ storageState: { cookies: [], origins: [] } });
    const visitorPage = await visitor.newPage();
    await visitorPage.goto(shareLink);
    const shareTitle = await visitorPage.title();

    await chooseVisibility(page, "Anyone");
    await expect(async () => {
      await visitorPage.goto(`/${E2E_USERNAME}`);
      await expect(visitorPage.getByText("CV not found")).toBeHidden({ timeout: 2_000 });
    }).toPass({ timeout: 15_000 });

    expect(shareTitle).toBe(await visitorPage.title());
    expect(shareTitle).toMatch(/ \| working\.cv$/);
    await visitor.close();
  });

  test("regenerating a link revokes the previous one", async ({ browser, page }) => {
    await chooseVisibility(page, "Anyone with the link");
    await expect(shareLinkField(page)).toHaveValue(SHARE_LINK_PATTERN, { timeout: 10_000 });
    const firstLink = await shareLinkField(page).inputValue();

    await page.getByRole("button", { name: "Regenerate" }).click();
    await expect(shareLinkField(page)).not.toHaveValue(firstLink, { timeout: 10_000 });
    const secondLink = await shareLinkField(page).inputValue();
    expect(secondLink).toMatch(SHARE_LINK_PATTERN);

    const visitor = await browser.newContext({ storageState: { cookies: [], origins: [] } });
    const visitorPage = await visitor.newPage();
    await expectPageServes(visitorPage, firstLink, "This link is no longer valid");

    await visitorPage.goto(secondLink);
    await expect(visitorPage.getByText("This link is no longer valid")).toBeHidden();
    await visitor.close();
  });
});
