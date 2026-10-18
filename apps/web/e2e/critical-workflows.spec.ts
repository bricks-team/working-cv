import { expect, test } from "./fixtures";

const LOGIN_URL_PATTERN = /\/login$/;
const DASHBOARD_URL_PATTERN = /\/dashboard$/;
const MAX_CLS = 0.1;

async function setVisibility(page: import("@playwright/test").Page, option: string) {
  const visibility = page.getByRole("combobox", { name: "Who can see it" });
  await expect(visibility).toBeVisible();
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

async function exportPdf(page: import("@playwright/test").Page) {
  await page.getByRole("button", { name: "Save as PDF" }).click();
  const dialog = page.getByRole("dialog", { name: "Choose PDF content" });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Create PDF" }).click();
}

async function awaitDashboard(page: import("@playwright/test").Page) {
  const profileButton = page.getByRole("button", { name: "Profile" }).first();
  if (await profileButton.isVisible().catch(() => false)) return;
  await expect(profileButton).toBeVisible({
    timeout: 20_000,
  });
}

async function installLayoutShiftObserver(page: import("@playwright/test").Page) {
  await page.addInitScript(() => {
    let cumulativeLayoutShift = 0;
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        const shift = entry as PerformanceEntry & { hadRecentInput: boolean; value: number };
        if (!shift.hadRecentInput) {
          cumulativeLayoutShift += shift.value;
        }
      }
    }).observe({ buffered: true, type: "layout-shift" });
    Object.defineProperty(window, "workingCvCls", {
      get: () => cumulativeLayoutShift,
    });
  });
}

async function readLayoutShift(page: import("@playwright/test").Page) {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(250);
  return page.evaluate(() => (window as Window & { workingCvCls?: number }).workingCvCls ?? 0);
}

async function expectCenteredHeading(page: import("@playwright/test").Page) {
  const heading = page.getByRole("heading").first();
  const headingBox = await heading.boundingBox();
  const viewport = page.viewportSize();
  const mainBox = await page.locator("main").boundingBox();
  const layoutCenter = (mainBox?.x ?? 0) + (mainBox?.width ?? 0) / 2;
  expect(headingBox).not.toBeNull();
  expect(mainBox).not.toBeNull();
  expect(viewport).not.toBeNull();
  expect(
    Math.abs((headingBox?.x ?? 0) + (headingBox?.width ?? 0) / 2 - layoutCenter),
  ).toBeLessThanOrEqual(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    viewport?.width ?? 0,
  );
}

test("keeps public font delivery within the layout-shift budget", async ({ browser }) => {
  const context = await browser.newContext({ storageState: { cookies: [], origins: [] } });
  const page = await context.newPage();
  await installLayoutShiftObserver(page);

  await page.goto("/");
  await expect(page.getByRole("heading").first()).toBeVisible();
  await expectCenteredHeading(page);
  expect(await readLayoutShift(page)).toBeLessThanOrEqual(MAX_CLS);

  await page.setViewportSize({ width: 390, height: 844 });
  await expectCenteredHeading(page);
  await page.reload();
  expect(await readLayoutShift(page)).toBeLessThanOrEqual(MAX_CLS);

  await context.close();
});

test("keeps home content visible when same-origin fonts fail", async ({ browser, baseURL }) => {
  if (!baseURL) throw new Error("Browser checks require a base URL");
  const context = await browser.newContext({
    locale: "en-US",
    storageState: { cookies: [], origins: [] },
  });
  try {
    let abortedFonts = 0;
    const origin = new URL(baseURL).origin;
    await context.route("**/*", (route) => {
      const request = route.request();
      if (request.resourceType() === "font" && new URL(request.url()).origin === origin) {
        abortedFonts += 1;
        return route.abort();
      }
      return route.continue();
    });
    const page = await context.newPage();
    await installLayoutShiftObserver(page);
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByRole("link", { name: "Get started" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Explore" })).toBeVisible();
    await expect.poll(() => abortedFonts).toBeGreaterThan(0);
    expect(await readLayoutShift(page)).toBeLessThanOrEqual(MAX_CLS);
  } finally {
    await context.close();
  }
});

test("@smoke shows home content and links without JavaScript", async ({ browser }) => {
  const context = await browser.newContext({
    javaScriptEnabled: false,
    locale: "en-US",
    storageState: { cookies: [], origins: [] },
  });
  try {
    const page = await context.newPage();
    await page.goto("/");

    const heading = page.getByRole("heading", {
      level: 1,
      name: "Create a professional CV in minutes.",
    });
    const startLink = page.getByRole("link", { name: "Get started" });
    const exploreLink = page.getByRole("link", { name: "Explore" });
    await Promise.all(
      [heading, startLink, exploreLink].map(async (content) => {
        await expect(content).toBeVisible();
        await expect
          .poll(() =>
            content.evaluate((element) =>
              element.checkVisibility({ opacityProperty: true, visibilityProperty: true }),
            ),
          )
          .toBe(true);
      }),
    );
    await expect(startLink).toHaveAttribute("href", "/dashboard");
    await expect(exploreLink).toHaveAttribute("href", "/explore");
    await exploreLink.click();
    await expect(page).toHaveURL(/\/explore$/);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  } finally {
    await context.close();
  }
});

test("@smoke opens Explore from the home page", async ({ browser }) => {
  const context = await browser.newContext({ storageState: { cookies: [], origins: [] } });
  const page = await context.newPage();

  await page.goto("/");
  await page.getByRole("link", { name: "Explore" }).click();

  await expect(page).toHaveURL(/\/explore$/);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.getByRole("link", { name: /Explore User/ }).click();
  await expect(page).toHaveURL(/\/explore-user$/);
  await expect(page.getByRole("heading", { level: 1, name: "Explore User" })).toBeVisible();
  await context.close();
});

test("@smoke answers service and security questions", async ({ page }) => {
  await page.goto("/faq");

  await expect(page).toHaveTitle("Frequently asked questions | working.cv");
  await expect(
    page.getByRole("heading", { level: 1, name: "Frequently asked questions" }),
  ).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "Using the Service" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "Security and privacy" })).toBeVisible();

  const serviceQuestion = page.getByRole("button", { name: "What is working.cv?" });
  await expect(async () => {
    await serviceQuestion.click();
    await expect(serviceQuestion).toHaveAttribute("aria-expanded", "true");
  }).toPass();

  const servicePanelId = await serviceQuestion.getAttribute("aria-controls");
  expect(servicePanelId).toBeTruthy();
  const servicePanel = page.locator(`#${servicePanelId}`);
  await expect(servicePanel).toContainText(/helps you create and manage a CV/);

  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect
    .poll(() => servicePanel.evaluate((element) => getComputedStyle(element).transitionDuration))
    .toBe("0s");

  const privateCvQuestion = page.getByRole("button", { name: "How is a private CV protected?" });
  await privateCvQuestion.click();
  await expect(page.getByText(/provided only after checking/)).toBeVisible();

  await expect(page.getByRole("navigation", { name: "Information pages" })).toContainText("FAQ");
});

for (const [browserLocale, documentLocale, heading] of [
  ["ja-JP", "ja", "数分でプロフェッショナルな履歴書を作成。"],
  ["zh-CN", "zh-Hans", "几分钟内创建专业简历。"],
  ["zh-TW", "zh-Hant", "幾分鐘內建立專業履歷。"],
] as const) {
  test(`negotiates the ${documentLocale} browser locale`, async ({ browser }) => {
    const context = await browser.newContext({
      locale: browserLocale,
      storageState: { cookies: [], origins: [] },
    });
    const page = await context.newPage();

    await page.goto("/");

    await expect(page.locator("html")).toHaveAttribute("lang", documentLocale);
    await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
    await context.close();
  });
}

test("keeps a document language override local to that page", async ({ browser }) => {
  const context = await browser.newContext({
    locale: "en-US",
    storageState: { cookies: [], origins: [] },
  });
  const page = await context.newPage();

  await page.goto("/faq");
  await expect(page.locator("[data-document-page-ready]")).toBeAttached();
  const globalLanguageCookie = (await context.cookies()).find(
    ({ name }) => name === "PARAGLIDE_LOCALE",
  )?.value;
  await page.getByRole("combobox", { name: "Document language" }).click();
  await page.getByRole("option", { name: "한국어" }).click();

  await expect(page).toHaveURL(/\/faq\?lang=ko$/);
  await expect(page).toHaveTitle("자주 묻는 질문 | working.cv");
  await expect(page.getByRole("heading", { level: 1, name: "자주 묻는 질문" })).toBeVisible();
  expect((await context.cookies()).find(({ name }) => name === "PARAGLIDE_LOCALE")?.value).toBe(
    globalLanguageCookie,
  );

  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(
    page.getByRole("heading", { level: 1, name: "Create a professional CV in minutes." }),
  ).toBeVisible();
  await context.close();
});

test("@smoke redirects unauthenticated users to login", async ({ browser }) => {
  const context = await browser.newContext({
    storageState: { cookies: [], origins: [] },
  });
  const page = await context.newPage();

  await page.goto("/dashboard");

  await expect(page).toHaveURL(LOGIN_URL_PATTERN);
  await context.close();
});

test("@smoke establishes and consumes a development session across localhost origins", async ({
  browser,
}) => {
  const context = await browser.newContext({
    storageState: { cookies: [], origins: [] },
  });
  const page = await context.newPage();

  await page.goto("/login");
  const agreementCheckbox = page.getByRole("checkbox");
  await expect(agreementCheckbox).toHaveAttribute("aria-labelledby", /.+/);
  await agreementCheckbox.click();
  await expect(agreementCheckbox).toBeChecked();
  await page.getByRole("button", { name: "Dev login" }).click();

  await expect(page).toHaveURL(DASHBOARD_URL_PATTERN);
  await expect(page.getByRole("button", { name: "Profile" }).first()).toBeVisible();
  await context.close();
});

test("adds a localized directory experience and persists its visibility", async ({
  browser,
}, testInfo) => {
  const context = await browser.newContext({
    locale: "ko-KR",
    storageState: testInfo.project.use.storageState,
  });
  const page = await context.newPage();
  await page.goto("/dashboard");
  await expect(page.getByRole("button", { name: "프로필" }).first()).toBeVisible();

  const sections = page.locator('nav[aria-label="이력서 구성"]:visible');
  await sections.getByRole("button", { name: "경력" }).click();
  await page.getByRole("button", { name: "경력 추가" }).click();

  const dialog = page.getByRole("dialog", { name: "경력 추가" });
  await expect(dialog.locator('[aria-busy="true"]')).toHaveCount(0);

  const companyInput = dialog.getByRole("combobox", { name: "회사" });
  const roleInput = dialog.getByRole("textbox", { name: "직무" });
  const employmentTypeInput = dialog.getByRole("combobox", { name: "고용 형태" });

  await companyInput.fill("당근");
  const companyOption = page.getByRole("option", { name: "당근 Daangn" });
  await expect(companyOption).toBeVisible();
  await expect(companyOption.locator("img")).toHaveCount(0);
  await companyOption.click();
  await expect(companyInput).toHaveValue("당근");

  await roleInput.fill("디렉터리 엔지니어");
  const employmentType = employmentTypeInput;
  await expect(employmentType).toHaveText("정규직");
  await employmentType.click();
  await page.getByRole("option", { name: "인턴십" }).click();
  await expect(employmentType).toHaveText("인턴십");
  const itemVisibility = dialog.getByRole("checkbox", { name: "이력서에 표시" });
  await expect(itemVisibility).toBeChecked();
  await itemVisibility.click();
  await expect(itemVisibility).not.toBeChecked();
  await dialog.getByRole("button", { name: "경력 추가" }).click();
  await expect(page.getByText("이력서에서 숨김")).toBeVisible();
  await expect(
    page.getByRole("button", { name: /디렉터리 엔지니어.*당근 · 인턴십/ }),
  ).toBeVisible();

  await page.reload();
  await expect(page.getByRole("button", { name: "프로필" }).first()).toBeVisible();
  await sections.getByRole("button", { name: "경력" }).click();
  await expect(page.getByText("이력서에서 숨김")).toBeVisible();
  await expect(
    page.getByRole("button", { name: /디렉터리 엔지니어.*당근 · 인턴십/ }),
  ).toBeVisible();
  await context.close();
});

test("suggests a localized directory school without requiring selection", async ({
  browser,
}, testInfo) => {
  const context = await browser.newContext({
    locale: "ko-KR",
    storageState: testInfo.project.use.storageState,
  });
  const page = await context.newPage();
  await page.goto("/dashboard");
  await expect(page.getByRole("button", { name: "프로필" }).first()).toBeVisible();

  const sections = page.locator('nav[aria-label="이력서 구성"]:visible');
  await sections.getByRole("button", { name: "학력·교육" }).click();
  await page.getByRole("button", { name: "학력·교육 추가" }).click();

  const dialog = page.getByRole("dialog", { name: "학력·교육 추가" });
  const institution = dialog.getByRole("combobox", { name: "학교 또는 교육 기관" });
  await institution.fill("42경산");
  await expect(page.getByRole("option", { name: /42경산.*42 Gyeongsan/ })).toBeVisible();
  await expect(institution).toHaveValue("42경산");

  await context.close();
});

test("loads a server-managed document and manages a project", async ({ page }) => {
  test.setTimeout(60_000);
  await page.goto("/dashboard");
  await awaitDashboard(page);

  const sections = page.locator('nav[aria-label="CV content"]:visible');
  await sections.getByTitle("Profile settings").click();
  await page.getByRole("menuitem", { name: "Profile settings" }).click();
  await page.getByRole("tab", { name: "Theme" }).click();
  await page.getByRole("radio", { name: "Sand" }).click();
  await expect(page.locator('[data-snackbar-content][role="status"]')).toHaveText(
    "CV theme updated.",
  );

  await page.reload();
  await awaitDashboard(page);
  await page.getByRole("tab", { name: "Theme" }).click();
  await expect(page.getByRole("radio", { name: "Sand" })).toBeChecked();
  await page.getByRole("radio", { name: "White" }).click();
  await expect(page.locator('[data-snackbar-content][role="status"]')).toHaveText(
    "CV theme updated.",
  );
  await page.getByRole("button", { name: "Close notification" }).click();
  await page.getByRole("tab", { name: "Profile settings" }).click();
  const discoverabilitySwitch = page.getByRole("switch", { name: "Show in Explore" });
  await setVisibility(page, "Only me");
  await expect(discoverabilitySwitch).not.toBeChecked();
  await expect(discoverabilitySwitch).toHaveAttribute("aria-disabled", "true");
  await sections.getByRole("button", { name: "Profile" }).click();

  let rejectNextProfileSave = true;
  await page.route("**/api/graphql", async (route) => {
    const payload = route.request().postData() ?? "";
    if (payload.includes("useCvMutationsSaveMutation") && rejectNextProfileSave) {
      rejectNextProfileSave = false;
      await route.fulfill({
        contentType: "application/json",
        json: {
          data: { saveDocument: null },
          errors: [{ message: "Temporary save failure" }],
        },
        status: 200,
      });
      return;
    }
    await route.continue();
  });

  await page.getByLabel("Display name").fill("E2E Engineer");
  await page.getByLabel("Headline").fill("Harness Specialist");
  await page
    .getByLabel("Bio")
    .fill("Builds reliable delivery systems. 안정적인 전달 시스템을 만듭니다.");
  await page.getByLabel("Location").fill("Seoul, South Korea");
  await page.getByLabel("Website").fill("https://example.com");
  await page.getByRole("button", { name: "Save profile" }).click();
  const saveError = page.locator("[data-dashboard-fetch-error]");
  await expect(saveError).toHaveText("Couldn't save profile. Please try again.");

  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(saveError).toHaveCount(0);
  const profileSnackbar = page.locator('[data-snackbar-content][role="status"]');
  await expect(profileSnackbar).toHaveText("Profile saved.");
  await page.getByRole("button", { name: "Close notification" }).click();
  await expect(page.getByText("Profile saved.")).toHaveCount(0);

  await page.reload();
  await awaitDashboard(page);
  await expect(page.getByLabel("Display name")).toHaveValue("E2E Engineer");
  await expect(page.getByLabel("Bio")).toHaveValue(
    "Builds reliable delivery systems. 안정적인 전달 시스템을 만듭니다.",
  );

  await page.getByRole("button", { name: "Add link" }).click();
  const linkDialog = page.getByRole("dialog", { name: "Add link" });
  await expect(linkDialog).toBeVisible();
  await linkDialog.getByRole("button", { name: "Cancel" }).click();
  await expect(linkDialog).toHaveCount(0);

  await sections.getByTitle("Profile settings").click();
  await page.getByRole("menuitem", { name: "Profile settings" }).click();
  await setVisibility(page, "Only me");
  await page.evaluate(() => document.documentElement.setAttribute("data-theme", "dark"));
  const pdfDownloadPromise = page.waitForEvent("download");
  await exportPdf(page);
  const pdfDownload = await pdfDownloadPromise;
  expect(pdfDownload.suggestedFilename()).toMatch(/^e2e-user-working\.cv-\d{14}\.pdf$/);
  const pdfStream = await pdfDownload.createReadStream();
  const [pdfHeader] = await pdfStream.toArray();
  expect(pdfHeader.subarray(0, 5).toString()).toBe("%PDF-");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.getByText("PDF downloaded.")).toBeVisible();
  await page.evaluate(() => {
    Object.defineProperty(navigator, "maxTouchPoints", { configurable: true, value: 1 });
    Object.defineProperty(navigator, "platform", { configurable: true, value: "iPhone" });
    Object.defineProperty(navigator, "userAgent", {
      configurable: true,
      value: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)",
    });
    Object.defineProperty(navigator, "canShare", {
      configurable: true,
      value: (data: ShareData) => data.files?.[0]?.type === "application/pdf",
    });
    Object.defineProperty(navigator, "share", {
      configurable: true,
      value: async (data: ShareData) => {
        const file = data.files?.[0];
        if (!file) throw new Error("Shared PDF is missing");
        Reflect.set(window, "__mobilePdfShare", {
          header: await file.slice(0, 5).text(),
          name: file.name,
          type: file.type,
        });
      },
    });
  });
  await exportPdf(page);
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          Reflect.get(window, "__mobilePdfShare") as
            | { header: string; name: string; type: string }
            | undefined,
      ),
    )
    .toEqual({
      header: "%PDF-",
      name: expect.stringMatching(/^e2e-user-working\.cv-\d{14}\.pdf$/),
      type: "application/pdf",
    });
  await expect(page.getByText("PDF is ready to save or share.")).toBeVisible();
  await page.evaluate(() => {
    Object.defineProperty(navigator, "maxTouchPoints", { configurable: true, value: 5 });
    Object.defineProperty(navigator, "platform", { configurable: true, value: "Linux armv8l" });
    Object.defineProperty(navigator, "userAgent", {
      configurable: true,
      value:
        "Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 Chrome/140.0 Mobile Safari/537.36",
    });
    Object.defineProperty(navigator, "canShare", {
      configurable: true,
      value: () => {
        Reflect.set(window, "__androidShareAttempted", true);
        throw new DOMException("Unsupported file", "TypeError");
      },
    });
    Object.defineProperty(navigator, "share", {
      configurable: true,
      value: () => {
        Reflect.set(window, "__androidShareAttempted", true);
        throw new DOMException("Share should not run", "NotAllowedError");
      },
    });
  });
  const androidDownloadPromise = page.waitForEvent("download");
  await exportPdf(page);
  const androidDownload = await androidDownloadPromise;
  expect(androidDownload.suggestedFilename()).toMatch(/^e2e-user-working\.cv-\d{14}\.pdf$/);
  expect(await page.evaluate(() => Reflect.get(window, "__androidShareAttempted"))).toBeUndefined();
  let rejectNextPublication = true;
  await page.route("**/api/graphql", async (route) => {
    const payload = route.request().postData() ?? "";
    if (rejectNextPublication && payload.includes("useCvMutationsPublishMutation")) {
      rejectNextPublication = false;
      await route.fulfill({
        contentType: "application/json",
        json: {
          data: { publishCv: null },
          errors: [{ message: "Temporary publication failure" }],
        },
        status: 200,
      });
      return;
    }
    await route.continue();
  });

  // A failed publish has to leave the control on the value the server still holds.
  await page.getByRole("combobox", { name: "Who can see it" }).click();
  await page.getByRole("option", { name: "Anyone", exact: true }).click();
  const publicationPreview = page.getByRole("dialog", { name: "Preview CV", exact: true });
  await publicationPreview.getByRole("button", { name: "Publish CV", exact: true }).click();
  await expect(publicationPreview.getByRole("alert")).toBeVisible();
  await publicationPreview
    .getByRole("button", { name: "Close preview", exact: true })
    .last()
    .click();
  const publicationError = page
    .locator('[data-snackbar-content][role="alert"]')
    .filter({ hasText: "Couldn't publish the CV. Please try again." });
  await expect(publicationError).toBeVisible();
  await expect(page.getByRole("combobox", { name: "Who can see it" })).toHaveText("Only me");
  await expect(page.locator("[data-dashboard-fetch-error]")).toHaveCount(0);
  await expect(publicationError).toHaveCount(0, { timeout: 10_000 });

  await setVisibility(page, "Anyone");
  await expect(discoverabilitySwitch).not.toHaveAttribute("aria-disabled", "true");
  await discoverabilitySwitch.click();
  await expect(discoverabilitySwitch).toBeChecked();

  await sections.getByRole("button", { name: "Projects" }).click();
  await page.setViewportSize({ width: 390, height: 600 });
  await page.getByRole("button", { name: "Add project" }).click();
  const projectDialog = page.getByRole("dialog", { name: "Add project" });
  await expect(projectDialog).toBeVisible();
  const startDateTrigger = projectDialog.getByRole("button", { name: "Start date 2024-01" });
  await page.getByLabel("Type").fill("Open source");
  const projectStartYear = 2024;
  const projectEndYear = new Date().getFullYear();
  await startDateTrigger.click();
  await page.locator(`[data-calendar-month="${projectStartYear}-01"]`).click();
  await projectDialog.getByRole("button", { name: "End date Present" }).click();
  await page.locator(`[data-calendar-month="${projectEndYear}-07"]`).click();
  const projectTitle = `D1 Harness ${Date.now()}`;
  const updatedProjectTitle = `${projectTitle} Integration`;
  await page.getByLabel("Title").fill(projectTitle);
  await page
    .getByLabel("Description")
    .fill("Verifies **isolated migrations**.\nAcross environments.");
  const tagsInput = projectDialog.getByRole("combobox", { name: "Tags" });
  await tagsInput.click();
  const tagListbox = page.getByRole("listbox");
  await expect(tagListbox).toBeVisible();
  await page.getByRole("option", { name: "React" }).click();
  await expect(projectDialog.getByRole("button", { name: "Remove React" })).toBeVisible();
  await tagsInput.fill("Workflow tooling");
  await expect(page.getByRole("option", { name: 'Add "Workflow tooling"' })).toBeVisible();
  await tagsInput.press("Enter");
  await expect(
    projectDialog.getByRole("button", { name: "Remove Workflow tooling" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Add project" }).click();
  await expect(projectDialog).toHaveCount(0);
  await expect(page.getByText(projectTitle, { exact: true })).toBeVisible();
  await page.setViewportSize({ width: 1280, height: 800 });
  const projectRow = page
    .getByText(projectTitle, { exact: true })
    .locator("xpath=ancestor::*[@data-sortable-row]");
  const projectDurationMonths = (projectEndYear - projectStartYear) * 12 + 7;
  const projectDurationYears = Math.floor(projectDurationMonths / 12);
  const projectRemainingMonths = projectDurationMonths % 12;
  await expect(
    projectRow.getByText(
      `${projectStartYear}-01 – ${projectEndYear}-07 (${projectDurationYears} yr ${projectRemainingMonths} mos)`,
      { exact: true },
    ),
  ).toBeVisible();
  await projectRow.getByRole("button", { name: `Delete ${projectTitle}` }).click();
  const confirmDialog = page.getByRole("dialog", { name: "Confirm" });
  await expect(confirmDialog).toBeVisible();
  await confirmDialog.getByRole("button", { name: "Cancel" }).click();
  await expect(confirmDialog).toHaveCount(0);
  await projectRow.getByRole("button", { name: `Edit ${projectTitle}`, exact: true }).click();
  await page.getByLabel("Title").fill(updatedProjectTitle);
  await page.getByRole("button", { name: "Update project" }).click();
  await expect(page.getByText(updatedProjectTitle, { exact: true })).toBeVisible();

  const publicHref = await page.getByRole("link", { name: "View public CV" }).getAttribute("href");
  if (!publicHref) throw new Error("Published profile link is missing");
  await page.goto("/explore");
  await expect(page.getByRole("link", { name: /E2E Engineer/ })).toHaveAttribute(
    "href",
    publicHref,
  );
  await page.goto(publicHref);
  await expect(page).toHaveTitle("E2E Engineer | working.cv");
  await expect(page.getByText(updatedProjectTitle, { exact: true })).toBeVisible();
  const publicProject = page
    .getByText(updatedProjectTitle, { exact: true })
    .locator("xpath=ancestor::*[@data-public-cv-entry]");
  const publicBadge = publicProject
    .getByText("React", { exact: true })
    .locator("xpath=parent::span");
  await expect(publicBadge).toBeVisible();
  const projectDescription = publicProject.locator("[data-resume-markdown]");
  await expect(projectDescription).toContainText("isolated migrations.\nAcross environments.");
  await expect(publicProject.getByText("Workflow tooling", { exact: true })).toBeVisible();
  const publicProfileMetadata = page.locator("[data-public-cv-profile-metadata]");
  const publicLinks = page.locator("[data-public-cv-supporting-details]");
  await expect(
    publicProfileMetadata.getByText("Seoul, South Korea", { exact: true }),
  ).toBeVisible();
  await expect(publicLinks.getByRole("link", { name: /Website: example\.com/ })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "Links" })).toHaveCount(0);
});

test("uploads and removes a profile image through R2", async ({ page }) => {
  const pdfWarnings: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "warning") pdfWarnings.push(message.text());
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/dashboard");
  await awaitDashboard(page);

  const markdownHelp = page.getByRole("button", { name: "Markdown formatting help" }).first();
  await markdownHelp.click();
  await expect(
    page.getByRole("dialog", { name: "Supports line breaks, **bold**, lists, and links." }),
  ).toBeVisible();
  await markdownHelp.click();

  const avatarPng = await page.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 1200;
    canvas.height = 800;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas is unavailable");
    context.fillStyle = "#8a63d2";
    context.fillRect(0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/png").split(",")[1];
  });
  if (!avatarPng) throw new Error("Avatar fixture could not be encoded");

  await page.locator("[data-avatar-file-input]").setInputFiles({
    buffer: Buffer.from(avatarPng, "base64"),
    mimeType: "image/png",
    name: "avatar.png",
  });

  const cropDialog = page.getByRole("dialog", { name: "Adjust profile image" });
  await expect(cropDialog).toBeVisible();
  await expect(cropDialog.getByRole("slider", { name: "Zoom" })).toHaveValue("1");
  await cropDialog.getByRole("button", { name: "Apply image" }).click();

  const profileImage = page.getByRole("img", { name: "Profile image" });
  await expect(profileImage).toHaveAttribute("src", /\/avatars\/e2e-user\?v=/);
  await expect(page.locator('[data-snackbar-content][role="status"]')).toHaveText(
    "Profile image updated.",
  );
  const uploadedImageUrl = await profileImage.getAttribute("src");
  if (!uploadedImageUrl) throw new Error("Uploaded avatar URL is missing");
  const uploadedImageResponse = await page.request.get(uploadedImageUrl);
  const uploadedImage = await profileImage.evaluate((element) => {
    const image = element as HTMLImageElement;
    return {
      contentType: null as string | null,
      height: image.naturalHeight,
      width: image.naturalWidth,
    };
  });
  uploadedImage.contentType = uploadedImageResponse.headers()["content-type"] ?? null;
  expect(uploadedImage).toEqual({ contentType: "image/webp", height: 512, width: 512 });
  expect((await uploadedImageResponse.body()).byteLength).toBeLessThanOrEqual(1024 * 1024);

  await page.goto("/dashboard?section=settings");
  const exportPdfButton = page.getByRole("button", { name: "Save as PDF" });
  await expect(exportPdfButton).toBeVisible({ timeout: 20_000 });
  let avatarRequestsDuringExport = 0;
  await page.route("**/avatars/**", async (route) => {
    avatarRequestsDuringExport += 1;
    await route.continue();
  });
  const pdfDownloadPromise = page.waitForEvent("download");
  await exportPdf(page);
  const pdfDownload = await pdfDownloadPromise;
  expect(pdfDownload.suggestedFilename()).toMatch(/^e2e-user-working\.cv-\d{14}\.pdf$/);
  expect(avatarRequestsDuringExport).toBe(1);
  const pdfStream = await pdfDownload.createReadStream();
  const pdfBytes = Buffer.concat(await pdfStream.toArray());
  expect(pdfBytes.toString("latin1")).toContain("/Subtype /Image");
  expect(pdfWarnings).not.toContain("Buffer is not defined");
  await page.unroute("**/avatars/**");

  await page.goto("/dashboard");
  await awaitDashboard(page);

  await page.getByRole("button", { name: "Remove", exact: true }).click();
  await expect(profileImage).toHaveCount(0);
  await expect(
    page
      .locator('[data-snackbar-content][role="status"]')
      .filter({ hasText: "Profile image removed." }),
  ).toBeVisible();
});

test("persists a display language preference across a reload", async ({ browser }, testInfo) => {
  const context = await browser.newContext({
    locale: "en-US",
    storageState: testInfo.project.use.storageState,
  });
  const page = await context.newPage();
  await page.goto("/dashboard?section=settings");

  const language = page.getByRole("combobox", { name: "Display language" });
  await expect(language).toHaveText("Automatic (browser language)");
  await language.click();
  await page.getByRole("option", { name: "한국어" }).click();

  await page.waitForURL(/\/dashboard\?section=settings$/);
  await expect(page.getByRole("button", { name: "프로필" }).first()).toBeVisible({
    timeout: 20_000,
  });
  await expect(page.getByRole("combobox", { name: "표시 언어" })).toHaveText("한국어");
  expect(
    (await context.cookies()).find(({ name }) => name === "WORKING_CV_LANGUAGE_PREFERENCE")?.value,
  ).toBe("ko");

  await page.reload();
  await expect(page.getByRole("button", { name: "프로필" }).first()).toBeVisible({
    timeout: 20_000,
  });
  await expect(page.getByRole("combobox", { name: "표시 언어" })).toHaveText("한국어");

  // The preference is stored on the account, so leaving it set would relabel every later run.
  await page.getByRole("combobox", { name: "표시 언어" }).click();
  await page.getByRole("option", { name: "자동 (브라우저 언어)" }).click();
  await expect(page.getByRole("button", { name: "Profile" }).first()).toBeVisible({
    timeout: 20_000,
  });
  await context.close();
});

test("@smoke keeps the authenticated dashboard stable across responsive layouts", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await installLayoutShiftObserver(page);
  await page.goto("/dashboard");
  await awaitDashboard(page);

  const desktopNavigation = page.locator('nav[aria-label="CV content"]').first();
  const responsiveHeader = page
    .getByRole("button", { name: "Open navigation" })
    .locator("xpath=ancestor::header");
  await expect(desktopNavigation).toBeVisible();
  await expect(responsiveHeader).toBeHidden();
  expect(await readLayoutShift(page)).toBeLessThanOrEqual(MAX_CLS);

  await page.setViewportSize({ width: 390, height: 844 });
  await expect(desktopNavigation).toBeHidden();
  await expect(responsiveHeader).toBeVisible();
  await expect(page.getByRole("button", { name: "Open navigation" })).toBeVisible();
  expect(await readLayoutShift(page)).toBeLessThanOrEqual(MAX_CLS);
});

test("keeps dashboard scrolling on the document across responsive layouts", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 600 });
  await page.goto("/dashboard");
  await awaitDashboard(page);

  const dashboardContent = page.locator("[data-dashboard-content]");
  await dashboardContent.evaluate((content) => {
    if (!(content instanceof HTMLElement)) throw new Error("Dashboard content is not HTML");
    const spacer = document.createElement("div");
    spacer.style.height = "1200px";
    content.appendChild(spacer);
  });

  const readScrollOwnership = () =>
    page.evaluate(() => {
      const content = document.querySelector<HTMLElement>("[data-dashboard-content]");
      if (!content?.parentElement) throw new Error("Dashboard content container is missing");
      return {
        documentCanScroll: document.documentElement.scrollHeight > window.innerHeight,
        insetOverflowY: getComputedStyle(content.parentElement).overflowY,
        insetScrollTop: content.parentElement.scrollTop,
        scrollingElementIsDocument: document.scrollingElement === document.documentElement,
      };
    });

  await expect.poll(async () => (await readScrollOwnership()).documentCanScroll).toBe(true);
  expect(await readScrollOwnership()).toMatchObject({
    insetOverflowY: "visible",
    insetScrollTop: 0,
    scrollingElementIsDocument: true,
  });
  await page.evaluate(() => window.scrollTo({ top: 300 }));
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  expect((await readScrollOwnership()).insetScrollTop).toBe(0);

  const desktopNavigation = page.locator('nav[aria-label="CV content"]').first();
  await expect.poll(async () => (await desktopNavigation.boundingBox())?.y).toBe(0);

  await page.setViewportSize({ width: 390, height: 600 });
  await page.evaluate(() => window.scrollTo({ top: 0 }));
  await expect.poll(async () => (await readScrollOwnership()).documentCanScroll).toBe(true);
  expect(await readScrollOwnership()).toMatchObject({
    insetOverflowY: "visible",
    insetScrollTop: 0,
    scrollingElementIsDocument: true,
  });
});

test("keeps the account menu reachable in expanded and collapsed navigation", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/dashboard");
  await awaitDashboard(page);

  const navigation = page.locator('nav[aria-label="CV content"]').first();
  const accountTrigger = navigation.getByTitle("Profile settings");
  await expect(accountTrigger).toBeVisible();

  await accountTrigger.click();
  await expect(page.getByRole("menuitem", { name: "Profile settings" })).toBeVisible();
  await expect(page.getByRole("menuitem", { name: "Sign out" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(accountTrigger).toBeFocused();

  await page.getByRole("button", { name: "Collapse navigation" }).click();
  await expect(navigation).toHaveAttribute("data-side-navigation-state", "collapsed");
  await accountTrigger.press("Enter");
  await expect(page.getByRole("menuitem", { name: "Profile settings" })).toBeVisible();
});

test("keeps the mobile navigation drawer interruptible and reduced-motion safe", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/dashboard");
  await awaitDashboard(page);

  const openButton = page.getByRole("button", { name: "Open navigation" });
  await openButton.click();
  const dialog = page.getByRole("dialog", { name: "CV content" });
  await expect(dialog).toBeVisible();
  await page.mouse.click(300, 422);
  await expect(dialog).toBeHidden();

  await openButton.click();
  await page.getByRole("button", { name: "Close navigation" }).click();
  await expect(dialog).toBeHidden();
  await openButton.click();
  await expect(dialog).toBeVisible();

  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.getByRole("button", { name: "Close navigation" }).click();
  await openButton.click();
  await expect(dialog).toBeVisible();
  await expect
    .poll(() => dialog.evaluate((element) => getComputedStyle(element).transitionDuration))
    .toBe("0s");
});

test("keeps navigation items reachable by keyboard on the dashboard", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page).toHaveURL(DASHBOARD_URL_PATTERN);
  await awaitDashboard(page);

  const profile = page.getByRole("button", { name: "Profile" }).first();
  await profile.focus();
  await page.keyboard.press("Tab");

  await expect(page.getByRole("button", { name: "Experience" }).first()).toBeFocused();
});
