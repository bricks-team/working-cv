import { expect, test } from "@playwright/test";

const LOGIN_URL_PATTERN = /\/login$/;
const DASHBOARD_URL_PATTERN = /\/dashboard$/;
const MAX_CLS = 0.1;
const SUBPIXEL_TOLERANCE_PX = 0.1;
type DialogTransitionPhase = "enter" | "exit";

function expectPixel(actual: number | null | undefined, expected: number) {
  expect(actual).toBeDefined();
  expect(Math.abs((actual ?? Number.NaN) - expected)).toBeLessThanOrEqual(SUBPIXEL_TOLERANCE_PX);
}

async function installDialogTransitionObserver(page: import("@playwright/test").Page) {
  await page.evaluate(() => {
    const transitions = { enter: 0, exit: 0 };
    document.addEventListener("transitionrun", (event) => {
      const target = event.target as HTMLElement;
      if (target.getAttribute("role") === "dialog") {
        transitions[target.hasAttribute("data-ending-style") ? "exit" : "enter"] += 1;
      }
    });
    Object.defineProperty(window, "workingCvDialogTransitions", {
      configurable: true,
      get: () => transitions,
    });
  });
}

async function readDialogTransitionCount(
  page: import("@playwright/test").Page,
  phase: DialogTransitionPhase,
) {
  return page.evaluate(
    (transitionPhase) =>
      (
        window as Window & {
          workingCvDialogTransitions?: Record<DialogTransitionPhase, number>;
        }
      ).workingCvDialogTransitions?.[transitionPhase] ?? 0,
    phase,
  );
}

async function expectDialogTransitionAfter(
  page: import("@playwright/test").Page,
  phase: DialogTransitionPhase,
  previousCount: number,
) {
  await expect.poll(() => readDialogTransitionCount(page, phase)).toBeGreaterThan(previousCount);
}

async function installSnackbarTransitionObserver(page: import("@playwright/test").Page) {
  await page.evaluate(() => {
    let transitions = 0;
    document.addEventListener("transitionrun", (event) => {
      if ((event.target as HTMLElement).hasAttribute("data-snackbar")) transitions += 1;
    });
    Object.defineProperty(window, "workingCvSnackbarTransitions", {
      configurable: true,
      get: () => transitions,
    });
  });
}

async function setVisibility(page: import("@playwright/test").Page, option: string) {
  const visibility = page.getByRole("combobox", { name: "Who can see it" });
  await expect(visibility).toBeVisible();
  if ((await visibility.textContent())?.trim() === option) return;
  await visibility.click();
  await page.getByRole("option", { name: option, exact: true }).click();
  await expect(visibility).toHaveText(option);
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

  await page.route("https://cdn.jsdelivr.net/**", (route) => route.abort());
  await page.reload();
  await expect(page.getByRole("heading")).toBeVisible();
  expect(await readLayoutShift(page)).toBeLessThanOrEqual(MAX_CLS);

  await context.close();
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
  const conversionCta = page.getByRole("link", { name: "Create your w.cv" });
  await expect(conversionCta).toHaveAttribute("href", "https://www.working.cv");
  await expect(conversionCta).toHaveAttribute("target", "_blank");
  await expect(conversionCta).toHaveAttribute("rel", "noopener noreferrer");
  await expect(conversionCta.locator("img")).toHaveAttribute("src", /^data:image\/svg\+xml,/);
  const ctaGaps = await conversionCta.evaluate((element) => {
    const [create, your, logo] = Array.from(element.children).map((child) =>
      child.getBoundingClientRect(),
    );
    if (!create || !your || !logo) throw new Error("Public CV CTA is incomplete");
    return {
      createToYour: your.left - create.right,
      yourToLogo: logo.left - your.right,
    };
  });
  expect(Math.abs(ctaGaps.createToYour - ctaGaps.yourToLogo)).toBeLessThanOrEqual(0.5);
  await context.close();
});

test("@smoke answers service and security questions without overstating protection", async ({
  page,
}) => {
  await page.goto("/faq");

  await expect(page).toHaveTitle("Frequently asked questions | working.cv");
  await expect(
    page.getByRole("heading", { level: 1, name: "Frequently asked questions" }),
  ).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "Using the Service" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "Security and privacy" })).toBeVisible();

  const serviceQuestion = page.getByRole("button", { name: "What is working.cv?" });
  await expect
    .poll(() =>
      serviceQuestion.evaluate((element) =>
        Object.keys(element).some((key) => key.startsWith("__reactProps")),
      ),
    )
    .toBe(true);
  await page.evaluate(() => {
    document.documentElement.dataset.faqTransitions = "";
    document.addEventListener("transitionrun", (event) => {
      if (
        !(event.target instanceof HTMLElement) ||
        !event.target.hasAttribute("data-accordion-panel")
      )
        return;
      document.documentElement.dataset.faqTransitions += `${event.propertyName},`;
    });
  });

  await serviceQuestion.click();
  await expect(page.getByText(/helps you create and manage a CV/)).toBeVisible();

  const servicePanelId = await serviceQuestion.getAttribute("aria-controls");
  expect(servicePanelId).toBeTruthy();
  const servicePanel = page.locator(`#${servicePanelId}`);
  await expect
    .poll(() => page.locator("html").getAttribute("data-faq-transitions"))
    .toContain("grid-template-rows");
  await expect
    .poll(() => servicePanel.evaluate((element) => getComputedStyle(element).transitionProperty))
    .toContain("grid-template-rows");

  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect
    .poll(() => servicePanel.evaluate((element) => getComputedStyle(element).transitionDuration))
    .toBe("0s");

  const databaseQuestion = page.getByText("Can someone read my CV from the database alone?", {
    exact: true,
  });
  await databaseQuestion.click();
  await expect(
    page.getByText(/No security measure, however, can guarantee absolute protection/),
  ).toBeVisible();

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

test("falls back to the profile editor for malformed dashboard sections", async ({ page }) => {
  await page.goto("/dashboard?section=anything-else");

  await expect(page.getByRole("region", { name: "Edit profile" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 1, name: "CV editor" })).toBeAttached();
  await expect(page.getByRole("main")).toBeVisible();
});

test("keeps profile settings usable at a narrow mobile width", async ({ page }) => {
  await page.setViewportSize({ height: 700, width: 320 });
  await page.goto("/dashboard?section=settings");

  await expect(
    page.locator('p[aria-hidden="true"]', { hasText: "Profile settings" }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Choose file" })).toHaveCount(1);
  await expect(page.locator('input[type="file"]')).toHaveAttribute("aria-hidden", "true");
  expect(
    await page.evaluate(() => ({
      documentOverflows:
        document.documentElement.scrollWidth > document.documentElement.clientWidth,
      overflowingRows: [...document.querySelectorAll("[data-dashboard-settings-row]")].filter(
        (row) => row.scrollWidth > row.clientWidth,
      ).length,
    })),
  ).toEqual({ documentOverflows: false, overflowingRows: 0 });
});

test("keeps localized experience controls aligned with the design system", async ({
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
  const dialogHeader = dialog.locator("[data-dialog-header]");
  const dialogBody = dialog.locator("[data-dialog-body]");
  const headerGeometry = await dialogHeader.evaluate((element) => {
    const rect = element.getBoundingClientRect();
    const dialogRect = element.closest("[role=dialog]")?.getBoundingClientRect();
    const styles = getComputedStyle(element);
    return {
      borderBottomColor: styles.borderBottomColor,
      borderBottomWidth: styles.borderBottomWidth,
      paddingBottom: styles.paddingBottom,
      relativeY: dialogRect ? rect.y - dialogRect.y : rect.y,
    };
  });
  const bodyGeometry = await dialogBody.evaluate((element) => {
    const styles = getComputedStyle(element);
    return {
      clientHeight: element.clientHeight,
      overflowY: styles.overflowY,
      paddingTop: styles.paddingTop,
      scrollHeight: element.scrollHeight,
    };
  });
  expect(dialogHeader).not.toHaveAttribute("data-scrolled");
  expect(headerGeometry.borderBottomColor).toBe("rgba(0, 0, 0, 0)");
  expect(headerGeometry.borderBottomWidth).toBe("1px");
  expect(headerGeometry.paddingBottom).toBe("16px");
  expect(bodyGeometry.paddingTop).toBe("0px");
  expect(bodyGeometry.overflowY).toBe("auto");
  expect(bodyGeometry.scrollHeight).toBeGreaterThan(bodyGeometry.clientHeight);
  await dialogBody.evaluate((element) => element.scrollTo({ top: element.scrollHeight }));
  await expect.poll(() => dialogBody.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
  await expect(dialogHeader).toHaveAttribute("data-scrolled", "");
  const scrolledHeaderGeometry = await dialogHeader.evaluate((element) => {
    const rect = element.getBoundingClientRect();
    const dialogRect = element.closest("[role=dialog]")?.getBoundingClientRect();
    return {
      borderBottomColor: getComputedStyle(element).borderBottomColor,
      relativeY: dialogRect ? rect.y - dialogRect.y : rect.y,
    };
  });
  expect(scrolledHeaderGeometry.borderBottomColor).not.toBe(headerGeometry.borderBottomColor);
  expectPixel(scrolledHeaderGeometry.relativeY, headerGeometry.relativeY);

  const companyInput = dialog.getByRole("combobox", { name: "회사" });
  const roleInput = dialog.getByRole("textbox", { name: "직무" });
  const employmentTypeInput = dialog.getByRole("combobox", { name: "고용 형태" });
  const startDateInput = dialog.getByRole("button", { name: /시작일/ });
  const controlGeometry = await Promise.all(
    [companyInput, roleInput, employmentTypeInput, startDateInput].map((control) =>
      control.evaluate((element) => {
        const styles = getComputedStyle(element);
        return {
          backgroundColor: styles.backgroundColor,
          borderColor: styles.borderColor,
          borderRadius: styles.borderRadius,
          height: element.getBoundingClientRect().height,
          paddingLeft: styles.paddingLeft,
        };
      }),
    ),
  );
  const referenceControl = controlGeometry[0];
  if (!referenceControl) throw new Error("Experience controls are missing");
  for (const control of controlGeometry.slice(1)) {
    expect({ ...control, height: referenceControl.height }).toEqual(referenceControl);
    expectPixel(control.height, referenceControl.height);
  }

  await companyInput.fill("당근");
  const companyOption = page.getByRole("option", { name: "당근 Daangn" });
  await expect(companyOption).toBeVisible();
  await expect(companyOption.locator("img")).toHaveCount(0);
  const popupInsets = await companyOption.evaluate((option) => {
    const listbox = option.parentElement;
    const popup = listbox?.parentElement;
    if (!listbox || !popup) throw new Error("Company suggestions popup is incomplete");
    const popupRect = popup.getBoundingClientRect();
    const optionRect = option.getBoundingClientRect();
    return {
      bottom: popupRect.bottom - optionRect.bottom,
      top: optionRect.top - popupRect.top,
    };
  });
  expect(Math.abs(popupInsets.top - popupInsets.bottom)).toBeLessThanOrEqual(0.5);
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
  const visibility = page.getByRole("combobox", { name: "Who can see it" });
  const discoverabilitySwitch = page.getByRole("switch", { name: "Show in Explore" });
  await setVisibility(page, "Only me");
  await expect(discoverabilitySwitch).not.toBeChecked();
  await expect(discoverabilitySwitch).toHaveAttribute("aria-disabled", "true");
  await page.evaluate(() => {
    for (let index = localStorage.length - 1; index >= 0; index -= 1) {
      const key = localStorage.key(index);
      if (key?.startsWith("working-cv:profile-publication-nudge:")) localStorage.removeItem(key);
    }
  });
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
  const saveErrorGeometry = await saveError.evaluate((element) => {
    const panel = element.nextElementSibling;
    if (!(panel instanceof HTMLElement)) throw new Error("Dashboard panel is missing");
    const alertRect = element.getBoundingClientRect();
    const panelRect = panel.getBoundingClientRect();
    const styles = getComputedStyle(element);
    return {
      backgroundColor: styles.backgroundColor,
      borderRadius: styles.borderRadius,
      borderWidth: styles.borderTopWidth,
      gap: panelRect.top - alertRect.bottom,
    };
  });
  expect(saveErrorGeometry).toMatchObject({ borderRadius: "16px", borderWidth: "1px" });
  expectPixel(saveErrorGeometry.gap, 12);
  expect(saveErrorGeometry.backgroundColor).not.toBe("rgba(0, 0, 0, 0)");

  await installSnackbarTransitionObserver(page);
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(saveError).toHaveCount(0);
  const publicationNudge = page.getByRole("dialog", { name: "Your CV is still private" });
  await expect(publicationNudge).toContainText(
    "Open Profile settings from the account menu at the bottom of the dashboard sidebar.",
  );
  await publicationNudge.getByRole("button", { name: "Go to Profile settings" }).click();
  await expect(publicationNudge).toHaveCount(0);
  await expect(page).toHaveURL(/section=settings/);
  await expect(visibility).toBeVisible();

  await sections.getByRole("button", { name: "Profile" }).click();

  await page.getByRole("button", { name: "Save profile" }).click();
  const profileSnackbar = page.getByRole("status");
  await expect(profileSnackbar).toHaveText("Profile saved.");
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          (window as Window & { workingCvSnackbarTransitions?: number })
            .workingCvSnackbarTransitions ?? 0,
      ),
    )
    .toBeGreaterThan(0);
  const snackbarGeometry = await profileSnackbar.evaluate((element) => {
    if (!(element instanceof HTMLElement)) throw new Error("Snackbar content is not HTML");
    const closeButton = element.querySelector<HTMLButtonElement>("button");
    const root = element.closest<HTMLElement>("[data-snackbar]");
    if (!closeButton) throw new Error("Snackbar close button is missing");
    if (!root) throw new Error("Snackbar motion root is missing");
    const styles = getComputedStyle(root);
    const closeHitArea = getComputedStyle(closeButton, "::before");
    return {
      closeHeight: closeButton.offsetHeight,
      closeHitAreaInset: closeHitArea.inset,
      height: element.offsetHeight,
      transitionDuration: styles.transitionDuration,
      transitionProperty: styles.transitionProperty,
      transitionTimingFunction: styles.transitionTimingFunction,
      transformOrigin: styles.transformOrigin,
      willChange: styles.willChange,
    };
  });
  expectPixel(snackbarGeometry.height, 44);
  expectPixel(snackbarGeometry.closeHeight, 28);
  expect(snackbarGeometry.closeHitAreaInset).toBe("-8px");
  expect(snackbarGeometry.transitionDuration).toContain("0.22s");
  expect(snackbarGeometry.transitionProperty).toContain("opacity");
  expect(snackbarGeometry.transitionProperty).toContain("transform");
  expect(snackbarGeometry.transitionTimingFunction).toContain("cubic-bezier(0.16, 1, 0.3, 1)");
  expect(snackbarGeometry.transformOrigin.split(" ")[1]).toBe("0px");
  expect(snackbarGeometry.willChange).toContain("opacity");
  expect(snackbarGeometry.willChange).toContain("transform");
  await page.getByRole("button", { name: "Close notification" }).click();
  const exitingSnackbar = page
    .getByText("Profile saved.")
    .locator("xpath=ancestor::*[@data-snackbar]");
  await expect(exitingSnackbar).toHaveAttribute("data-state", "closed");
  expect(
    await exitingSnackbar.evaluate((element) => getComputedStyle(element).transitionDuration),
  ).toContain("0.18s");
  await expect(page.getByText("Profile saved.")).toHaveCount(0);

  await page.reload();
  await awaitDashboard(page);
  await expect(page.getByLabel("Display name")).toHaveValue("E2E Engineer");
  await expect(page.getByLabel("Bio")).toHaveValue(
    "Builds reliable delivery systems. 안정적인 전달 시스템을 만듭니다.",
  );

  await installDialogTransitionObserver(page);
  await page.getByRole("button", { name: "Add link" }).click();
  const linkDialog = page.getByRole("dialog", { name: "Add link" });
  await expect(linkDialog).toBeVisible();
  await expectDialogTransitionAfter(page, "enter", 0);
  const linkExitCount = await readDialogTransitionCount(page, "exit");
  await linkDialog.getByRole("button", { name: "Cancel" }).click();
  await expect(linkDialog).toHaveAttribute("data-ending-style");
  await expect(linkDialog.getByRole("heading", { name: "Add link" })).toBeAttached();
  await expectDialogTransitionAfter(page, "exit", linkExitCount);
  await expect(linkDialog).toHaveCount(0);

  await sections.getByTitle("Profile settings").click();
  await page.getByRole("menuitem", { name: "Profile settings" }).click();
  await setVisibility(page, "Only me");
  await page.evaluate(() => document.documentElement.setAttribute("data-theme", "dark"));
  const webAppearancePreview = page.getByRole("figure", { name: "Web CV appearance preview" });
  await expect(webAppearancePreview).toBeVisible();
  await page.getByRole("radio", { name: "Sand", exact: true }).first().click();
  await expect(page.getByRole("radio", { name: "Sand", exact: true }).first()).toBeChecked();
  await expect(
    page.getByRole("status").filter({ hasText: "CV appearance updated." }).last(),
  ).toBeVisible();
  await page.getByRole("radio", { name: "Dots", exact: true }).first().click();
  await expect(page.getByRole("radio", { name: "Dots", exact: true }).first()).toBeChecked();
  await expect(
    page.getByRole("status").filter({ hasText: "CV appearance updated." }).last(),
  ).toBeVisible();
  await page.getByRole("button", { name: "Save as PDF" }).click();
  const pdfOptions = page.getByRole("dialog", { name: "Choose PDF content" });
  await expect(pdfOptions).toBeVisible();
  await expect(pdfOptions.getByRole("figure", { name: "PDF appearance preview" })).toBeVisible();
  await pdfOptions.getByRole("radio", { name: "Sand" }).click();
  await pdfOptions.getByRole("radio", { name: "Dots" }).click();
  await expect(pdfOptions.getByRole("radio", { name: "Sand" })).toBeChecked();
  await expect(pdfOptions.getByRole("radio", { name: "Dots" })).toBeChecked();
  const pdfDownloadPromise = page.waitForEvent("download");
  await pdfOptions.getByRole("button", { name: "Create PDF" }).click();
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
  await page.getByRole("button", { name: "Save as PDF" }).click();
  await expect(pdfOptions).toBeVisible();
  await pdfOptions.getByRole("button", { name: "Create PDF" }).click();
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
  await page.getByRole("button", { name: "Save as PDF" }).click();
  await expect(pdfOptions).toBeVisible();
  await pdfOptions.getByRole("button", { name: "Create PDF" }).click();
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
  const projectEnterCount = await readDialogTransitionCount(page, "enter");
  await page.getByRole("button", { name: "Add project" }).click();
  const projectDialog = page.getByRole("dialog", { name: "Add project" });
  const dialogBody = projectDialog.locator("[data-dialog-body]");
  const dialogFooter = projectDialog.locator("[data-dialog-footer]");
  const dialogHeader = projectDialog.locator("[data-dialog-header]");
  await expect(dialogHeader).toBeVisible();
  await expect(dialogBody).toBeVisible();
  await expect(dialogFooter).toBeVisible();
  const dialogLayout = await projectDialog.evaluate((dialog) => {
    const header = dialog.querySelector<HTMLElement>("[data-dialog-header]");
    const body = dialog.querySelector<HTMLElement>("[data-dialog-body]");
    const footer = dialog.querySelector<HTMLElement>("[data-dialog-footer]");
    if (!header || !body || !footer) throw new Error("Dialog layout markers are missing");
    const dialogStyle = getComputedStyle(dialog);
    const headerStyle = getComputedStyle(header);
    const bodyStyle = getComputedStyle(body);
    const footerStyle = getComputedStyle(footer);
    return {
      bodyClientHeight: body.clientHeight,
      bodyPaddingLeft: bodyStyle.paddingLeft,
      bodyScrollHeight: body.scrollHeight,
      bodyWidth: body.getBoundingClientRect().width,
      borderWidth: dialogStyle.borderTopWidth,
      footerPaddingLeft: footerStyle.paddingLeft,
      footerPaddingTop: footerStyle.paddingTop,
      footerWidth: footer.getBoundingClientRect().width,
      headerPaddingLeft: headerStyle.paddingLeft,
      headerPaddingTop: headerStyle.paddingTop,
      overflowY: getComputedStyle(body).overflowY,
    };
  });
  expect(dialogLayout.borderWidth).toBe("1px");
  expect(dialogLayout.headerPaddingLeft).toBe("20px");
  expect(dialogLayout.headerPaddingTop).toBe("20px");
  expect(dialogLayout.bodyPaddingLeft).toBe("20px");
  expect(dialogLayout.footerPaddingLeft).toBe("20px");
  expect(dialogLayout.footerPaddingTop).toBe("16px");
  expect(dialogLayout.overflowY).toBe("auto");
  expect(dialogLayout.bodyScrollHeight).toBeGreaterThan(dialogLayout.bodyClientHeight);
  expect(dialogLayout.footerWidth).toBe(dialogLayout.bodyWidth);
  await page.mouse.move(0, 0);
  await projectDialog.getByLabel("Title").blur();
  const startDateTrigger = projectDialog.getByRole("button", { name: "Start date 2024-01" });
  const dateTriggerGeometry = await startDateTrigger.evaluate((trigger) => {
    const icon = trigger.querySelector<HTMLElement>("[data-button-icon]");
    if (!icon) throw new Error("Month trigger icon is missing");
    const triggerRect = trigger.getBoundingClientRect();
    const iconRect = icon.getBoundingClientRect();
    return {
      backgroundColor: getComputedStyle(trigger).backgroundColor,
      borderColor: getComputedStyle(trigger).borderColor,
      height: triggerRect.height,
      iconCenter: iconRect.x + iconRect.width / 2,
      triggerCenter: triggerRect.x + triggerRect.width / 2,
    };
  });
  const titleControlGeometry = await projectDialog.getByLabel("Title").evaluate((control) => ({
    backgroundColor: getComputedStyle(control).backgroundColor,
    height: control.getBoundingClientRect().height,
  }));
  expect(dateTriggerGeometry.backgroundColor).toBe(titleControlGeometry.backgroundColor);
  await expect
    .poll(() =>
      projectDialog
        .getByLabel("Title")
        .evaluate((control) => getComputedStyle(control).borderColor),
    )
    .toBe(dateTriggerGeometry.borderColor);
  expect(Math.abs(dateTriggerGeometry.height - titleControlGeometry.height)).toBeLessThanOrEqual(1);
  expect(dateTriggerGeometry.iconCenter).toBeGreaterThan(dateTriggerGeometry.triggerCenter);
  await expectDialogTransitionAfter(page, "enter", projectEnterCount);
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
  const tagPopup = tagListbox.locator("xpath=parent::*");
  await expect(tagPopup).not.toHaveAttribute("data-starting-style");
  await expect
    .poll(async () => {
      const tagPickerGeometry = await Promise.all([
        tagsInput
          .locator("xpath=ancestor::*[@role='group']")
          .evaluate((field) => field.getBoundingClientRect().width),
        tagPopup.evaluate((popup) => popup.getBoundingClientRect().width),
      ]);
      return Math.abs(tagPickerGeometry[0] - tagPickerGeometry[1]);
    })
    .toBeLessThanOrEqual(1);
  await page.getByRole("option", { name: "React" }).click();
  await expect(projectDialog.getByRole("button", { name: "Remove React" })).toBeVisible();
  await tagsInput.fill("Workflow tooling");
  await expect(page.getByRole("option", { name: 'Add "Workflow tooling"' })).toBeVisible();
  await tagsInput.press("Enter");
  await expect(
    projectDialog.getByRole("button", { name: "Remove Workflow tooling" }),
  ).toBeVisible();
  const projectExitCount = await readDialogTransitionCount(page, "exit");
  await page.getByRole("button", { name: "Add project" }).click();
  await expect(projectDialog).toHaveAttribute("data-ending-style");
  await expect(projectDialog.getByLabel("Title")).toHaveValue(projectTitle);
  await expectDialogTransitionAfter(page, "exit", projectExitCount);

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
  const confirmEnterCount = await readDialogTransitionCount(page, "enter");
  await projectRow.getByRole("button", { name: `Delete ${projectTitle}` }).click();
  const confirmDialog = page.getByRole("dialog", { name: "Confirm" });
  await expect(confirmDialog).toBeVisible();
  await expectDialogTransitionAfter(page, "enter", confirmEnterCount);
  const confirmExitCount = await readDialogTransitionCount(page, "exit");
  await confirmDialog.getByRole("button", { name: "Cancel" }).click();
  await expect(confirmDialog).toHaveAttribute("data-ending-style");
  await expect(confirmDialog.getByText("Delete this project?")).toBeAttached();
  await expectDialogTransitionAfter(page, "exit", confirmExitCount);
  await expect(confirmDialog).toHaveCount(0);
  await projectRow.hover();
  await expect
    .poll(() => projectRow.evaluate((element) => getComputedStyle(element).backgroundColor))
    .not.toBe("rgba(0, 0, 0, 0)");
  const dragHandle = projectRow.getByRole("button", { name: "Drag to reorder" });
  await dragHandle.focus();
  await dragHandle.press("Space");
  await expect(projectRow.locator("xpath=ancestor::li")).toHaveAttribute("data-dragging", "true");
  await dragHandle.press("Escape");
  await expect(projectRow.locator("xpath=ancestor::li")).not.toHaveAttribute("data-dragging");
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
  const publicCvSurface = page.locator('[data-cv-appearance="sand"]');
  await expect(publicCvSurface).toBeVisible();
  await expect(publicCvSurface).toHaveCSS("background-color", "rgb(255, 248, 237)");
  await expect(
    publicCvSurface.locator('[data-cv-appearance-decoration="dots"] > span'),
  ).toHaveCount(9);
  const publicProject = page
    .getByText(updatedProjectTitle, { exact: true })
    .locator("xpath=ancestor::*[@data-public-cv-entry]");
  const publicBadge = publicProject
    .getByText("React", { exact: true })
    .locator("xpath=parent::span");
  await expect(publicBadge).toBeVisible();
  const publicBadgeGeometry = await publicBadge.evaluate((element) => {
    const rect = element.getBoundingClientRect();
    const styles = getComputedStyle(element);
    return {
      backgroundColor: styles.backgroundColor,
      borderRadius: styles.borderRadius,
      height: rect.height,
    };
  });
  expect(publicBadgeGeometry).toMatchObject({ borderRadius: "8px" });
  expectPixel(publicBadgeGeometry.height, 24);
  expect(publicBadgeGeometry.backgroundColor).not.toBe("rgba(0, 0, 0, 0)");
  await expect(publicProject.getByText("isolated migrations")).toHaveCSS("font-weight", "600");
  const projectDescription = publicProject.locator("[data-resume-markdown]");
  await expect(projectDescription).toContainText("isolated migrations.\nAcross environments.");
  await expect(projectDescription.locator("p")).toHaveCSS("white-space", "pre-line");
  await expect(publicProject.getByText("Workflow tooling", { exact: true })).toBeVisible();
  const publicCv = page.locator("[data-public-cv]");
  const publicProfile = page.locator("[data-public-cv-profile]");
  const publicProfileMetadata = page.locator("[data-public-cv-profile-metadata]");
  const publicLinks = page.locator("[data-public-cv-supporting-details]");
  await expect(
    publicProfileMetadata.getByText("Seoul, South Korea", { exact: true }),
  ).toBeVisible();
  await expect(publicLinks.getByRole("link", { name: /Website: example\.com/ })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "Links" })).toHaveCount(0);
  const desktopPublicLayout = await Promise.all(
    [publicCv, publicProfile, publicProject].map((locator) =>
      locator.evaluate((element) => {
        const rect = element.getBoundingClientRect();
        return { width: rect.width, x: rect.x };
      }),
    ),
  );
  const desktopRoot = desktopPublicLayout[0];
  if (!desktopRoot) throw new Error("Public CV root geometry is missing");
  const desktopMain = await page.locator("#main-content").evaluate((element) => {
    const rect = element.getBoundingClientRect();
    return { width: rect.width, x: rect.x };
  });
  expectPixel(desktopRoot.width, 896);
  desktopPublicLayout.forEach(({ x }) => expectPixel(x, desktopRoot.x));
  expect(
    Math.abs(desktopRoot.x - (desktopMain.x + (desktopMain.width - desktopRoot.width) / 2)),
  ).toBeLessThanOrEqual(0.5);

  await page.setViewportSize({ width: 390, height: 844 });
  const mobilePublicLayout = await Promise.all(
    [publicProfile, publicProject].map((locator) =>
      locator.evaluate((element) => {
        const rect = element.getBoundingClientRect();
        const firstColumn = element.firstElementChild?.getBoundingClientRect();
        const secondColumn = element.children[1]?.getBoundingClientRect();
        return {
          firstColumnX: firstColumn?.x,
          secondColumnX: secondColumn?.x,
          width: rect.width,
          x: rect.x,
        };
      }),
    ),
  );
  const mobilePublicCvWidth = await publicCv.evaluate(
    (element) => element.getBoundingClientRect().width,
  );
  mobilePublicLayout.forEach(({ width, x }) => {
    expectPixel(x, 24);
    expectPixel(width, mobilePublicCvWidth - 48);
  });
  expectPixel(mobilePublicLayout[1]?.firstColumnX, 24);
  expectPixel(mobilePublicLayout[1]?.secondColumnX, 24);
});

test("uploads and removes a profile image through R2", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/dashboard");
  await awaitDashboard(page);

  const avatarDescription = page.getByText("PNG, JPG, or WebP", { exact: true });
  const avatarDescriptionBox = await avatarDescription.boundingBox();
  expect(avatarDescriptionBox).not.toBeNull();
  expect(avatarDescriptionBox?.height).toBeLessThanOrEqual(18);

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
  const cropDialogBox = await cropDialog.boundingBox();
  expect(cropDialogBox).not.toBeNull();
  expect(cropDialogBox?.height).toBeLessThanOrEqual(844 - 32);
  expect(cropDialogBox?.width).toBeLessThanOrEqual(390 - 32);
  await expect(cropDialog.getByRole("slider", { name: "Zoom" })).toHaveValue("1");
  await cropDialog.getByRole("button", { name: "Apply image" }).click();

  const profileImage = page.getByRole("img", { name: "Profile image" });
  await expect(profileImage).toHaveAttribute("src", /\/avatars\/e2e-user\?v=/);
  await expect(page.getByRole("status")).toHaveText("Profile image updated.");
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
  await exportPdfButton.click();
  const pdfOptions = page.getByRole("dialog", { name: "Choose PDF content" });
  await expect(pdfOptions).toBeVisible();
  const pdfDownloadPromise = page.waitForEvent("download");
  await pdfOptions.getByRole("button", { name: "Create PDF" }).click();
  const pdfDownload = await pdfDownloadPromise;
  expect(pdfDownload.suggestedFilename()).toMatch(/^e2e-user-working\.cv-\d{14}\.pdf$/);
  expect(avatarRequestsDuringExport).toBe(1);
  await page.unroute("**/avatars/**");

  await page.goto("/dashboard");
  await awaitDashboard(page);

  await page.getByRole("button", { name: "Remove", exact: true }).click();
  await expect(profileImage).toHaveCount(0);
  await expect(
    page.getByRole("status").filter({ hasText: "Profile image removed." }),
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
  const accountChevron = accountTrigger.locator("[data-account-menu-chevron]");
  await expect(accountChevron.locator('path[d="M6 9l6 6l6 -6"]')).toHaveCount(1);
  await expect(accountChevron).toHaveCSS("rotate", "none");
  expectPixel(
    await accountTrigger.evaluate((element) => element.getBoundingClientRect().height),
    44,
  );

  await accountTrigger.click();
  await expect(page.getByRole("menuitem", { name: "Profile settings" })).toBeVisible();
  await expect(page.getByRole("menuitem", { name: "Sign out" })).toBeVisible();
  await expect(accountChevron).toHaveCSS("rotate", "180deg");
  await page.keyboard.press("Escape");
  await expect(accountTrigger).toBeFocused();

  await page.getByRole("button", { name: "Collapse navigation" }).click();
  await expect(navigation).toHaveAttribute("data-side-navigation-state", "collapsed");
  await expect
    .poll(async () => {
      const geometry = await accountTrigger.evaluate((element) => {
        const rect = element.getBoundingClientRect();
        return { height: rect.height, width: rect.width };
      });
      return Math.max(Math.abs(geometry.height - 44), Math.abs(geometry.width - 44));
    })
    .toBeLessThanOrEqual(SUBPIXEL_TOLERANCE_PX);

  await accountTrigger.press("Enter");
  await expect(page.getByRole("menuitem", { name: "Profile settings" })).toBeVisible();
});

test("keeps the dark dashboard surface hierarchy on semantic neutral steps", async ({ page }) => {
  await page.addInitScript(() => window.localStorage.setItem("theme", "dark"));
  await page.goto("/dashboard");
  await awaitDashboard(page);

  const colors = await page.evaluate(() => {
    const panel = document.querySelector<HTMLElement>(
      '[data-dashboard-layout-section="profile"] > section',
    );
    const footer = panel?.querySelector<HTMLElement>("[data-dialog-footer]");
    if (!panel || !footer) throw new Error("Dashboard surface markers are missing");

    const neutral1000Reference = document.createElement("span");
    const neutral950Reference = document.createElement("span");
    const neutral900Reference = document.createElement("span");
    const strokeReference = document.createElement("span");
    neutral1000Reference.style.color = "var(--color-neutral-1000)";
    neutral950Reference.style.color = "var(--color-neutral-950)";
    neutral900Reference.style.color = "var(--color-neutral-900)";
    strokeReference.style.color = "var(--stroke-neutral)";
    document.body.appendChild(neutral1000Reference);
    document.body.appendChild(neutral950Reference);
    document.body.appendChild(neutral900Reference);
    document.body.appendChild(strokeReference);
    const renderedColors = {
      border: getComputedStyle(panel).borderTopColor,
      canvas: getComputedStyle(document.body).backgroundColor,
      card: getComputedStyle(panel).backgroundColor,
      divider: getComputedStyle(footer).borderTopColor,
      footer: getComputedStyle(footer).backgroundColor,
      neutral1000: getComputedStyle(neutral1000Reference).color,
      neutral900: getComputedStyle(neutral900Reference).color,
      neutral950: getComputedStyle(neutral950Reference).color,
      strokeNeutral: getComputedStyle(strokeReference).color,
    };
    neutral1000Reference.remove();
    neutral950Reference.remove();
    neutral900Reference.remove();
    strokeReference.remove();
    return renderedColors;
  });

  expect(colors.canvas).toBe(colors.neutral1000);
  expect(colors.card).toBe(colors.neutral950);
  expect(colors.footer).toBe(colors.neutral900);
  expect(colors.border).toBe(colors.strokeNeutral);
  expect(colors.divider).toBe(colors.strokeNeutral);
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
  await expect
    .poll(() => dialog.evaluate((element) => element.classList.contains("ease-easing-drawer")))
    .toBe(true);

  await page.waitForTimeout(250);
  const dialogWidth = await dialog.evaluate((element) => element.getBoundingClientRect().width);
  const navigationWidth = await dialog
    .getByRole("navigation", { name: "CV content" })
    .evaluate((element) => element.getBoundingClientRect().width);
  expect(dialogWidth).toBe(navigationWidth);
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
