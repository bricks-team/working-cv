import { expect, test } from "@playwright/test";

const publicCvPayload = JSON.stringify({
  certificationOrder: ["certification-1"],
  certifications: [
    {
      id: "certification-1",
      issuer: "Learning Guild",
      name: "Service Design",
      startDate: "2025-03",
    },
  ],
  educationOrder: ["education-1"],
  educations: [
    {
      degree: "Bachelor's",
      fieldOfStudy: "Industrial Design",
      id: "education-1",
      institution: "Design University",
      location: "Seoul",
      startDate: "2020-03",
    },
  ],
  positionOrder: ["position-1", "position-2"],
  positions: [
    {
      company: "Nylon Bricks",
      employmentType: "full-time",
      id: "position-1",
      location: "Seoul",
      role: "Product Designer",
      startDate: "2022-04",
      description:
        "Engineering\n- Built accessible product experiences\n- Developed a shared design system\n- Created reliable delivery workflows",
    },
    {
      company: "Earlier Studio",
      endDate: "2022-03",
      employmentType: "full-time",
      id: "position-2",
      location: "Seoul",
      role: "Interaction Designer",
      startDate: "2020-01",
    },
  ],
  profile: {
    bio: "I shape **useful digital products** through design, research, and thoughtful collaboration.",
    displayName: "Mobile Reader",
    headline: "Product designer focused on clear, accessible experiences",
    links: [{ label: "Portfolio", url: "https://example.com/portfolio" }],
    location: "Seoul, South Korea",
    showExperienceTimeline: true,
    website: "https://example.com",
  },
  projectOrder: ["project-1"],
  projects: [
    {
      description: "A public roadmap that makes product decisions easier to understand.",
      id: "project-1",
      startDate: "2024-01",
      title: "Public roadmap",
    },
  ],
});

const galleryPublicCvPayload = JSON.stringify({
  positionOrder: ["position-gallery"],
  positions: [
    {
      company: "Gallery Studio",
      employmentType: "full-time",
      id: "position-gallery",
      images: [
        { height: 900, id: "00000000-0000-4000-8000-000000000001", width: 1600 },
        { height: 900, id: "00000000-0000-4000-8000-000000000002", width: 1600 },
        { height: 900, id: "00000000-0000-4000-8000-000000000003", width: 1600 },
      ],
      role: "Designer",
      showInCv: true,
      startDate: "2025-01",
    },
  ],
  profile: { displayName: "Gallery Reader" },
  projectOrder: [],
  projects: [],
});

async function openPublicCv(
  page: import("@playwright/test").Page,
  viewport: { height: number; width: number },
  payload = publicCvPayload,
) {
  await page.setViewportSize(viewport);
  await page.goto("/dashboard");
  await expect(page.getByRole("button", { name: "Profile" }).first()).toBeVisible({
    timeout: 20_000,
  });
  await page.route("**/api/graphql", async (route) => {
    await route.fulfill({
      contentType: "application/json",
      json: {
        data: {
          cvByUsername: {
            avatarUrl: "/favicon.svg",
            id: "mobile-reader",
            publicSnapshot: { payload },
          },
        },
      },
    });
  });
  const sessionResponse = page.waitForResponse((response) =>
    response.url().endsWith("/api/auth/get-session"),
  );
  await page.evaluate(() => {
    window.history.pushState({}, "", "/mobile-reader");
    window.dispatchEvent(new PopStateEvent("popstate"));
  });
  await expect(page.locator("[data-public-cv]")).toBeVisible();
  await sessionResponse;
}

test("opens image galleries full screen and supports keyboard and drag navigation", async ({
  page,
}) => {
  await page.route("**/cv-images/**", async (route) => {
    await route.fulfill({
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900"><rect width="100%" height="100%" fill="navy"/></svg>',
      contentType: "image/svg+xml",
    });
  });
  await openPublicCv(page, { height: 900, width: 1280 }, galleryPublicCvPayload);

  await page.getByRole("button", { name: "Open image 1 for Gallery Studio" }).click();
  const dialog = page.getByRole("dialog", { name: "Gallery Studio" });
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveCSS("width", "1280px");
  await expect(dialog).toHaveCSS("height", "900px");

  await page.keyboard.press("ArrowRight");
  await expect(dialog).toContainText("Image 2 of 3");
  await page.keyboard.press("ArrowLeft");
  await expect(dialog).toContainText("Image 1 of 3");
  await page.getByRole("button", { name: "Close image gallery" }).click();

  await page.setViewportSize({ height: 844, width: 390 });
  await page.getByRole("button", { name: "Open image 1 for Gallery Studio" }).click();
  const viewport = page.locator("[data-cv-gallery-viewport]");
  const box = await viewport.boundingBox();
  if (!box) throw new Error("Gallery viewport geometry is unavailable");
  await page.mouse.move(box.x + box.width * 0.8, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.2, box.y + box.height / 2, { steps: 10 });
  await page.mouse.up();
  await expect(page.getByRole("dialog", { name: "Gallery Studio" })).toContainText("Image 2 of 3");
});

test("keeps the public CV readable without horizontal overflow on mobile", async ({ page }) => {
  await openPublicCv(page, { height: 844, width: 390 });
  const cv = page.locator("[data-public-cv]");

  const geometry = await cv.evaluate((element) => {
    const styles = getComputedStyle(element);
    return {
      documentWidth: document.documentElement.scrollWidth,
      gap: styles.rowGap,
      paddingLeft: styles.paddingLeft,
      viewportWidth: document.documentElement.clientWidth,
    };
  });

  expect(geometry.documentWidth).toBeLessThanOrEqual(geometry.viewportWidth);
  expect(geometry.paddingLeft).toBe("24px");
  expect(geometry.gap).toBe("40px");

  const identity = page.locator("[data-public-cv-identity]");
  const identityGeometry = await identity.evaluate((element) => {
    const avatar = element.querySelector("img")?.parentElement;
    const heading = element.querySelector("h1");
    const headline = element.querySelector("p");
    if (!avatar || !heading || !headline) throw new Error("Public CV identity is incomplete");
    const avatarRect = avatar.getBoundingClientRect();
    const headingRect = heading.getBoundingClientRect();
    const headlineRect = headline.getBoundingClientRect();
    return {
      avatarBottom: avatarRect.bottom,
      avatarCenter: avatarRect.y + avatarRect.height / 2,
      avatarSize: avatarRect.width,
      headingX: headingRect.x,
      headlineGap: headlineRect.y - headingRect.bottom,
      headlineX: headlineRect.x,
      identityBottom: element.getBoundingClientRect().bottom,
      identityCenter:
        element.getBoundingClientRect().y + element.getBoundingClientRect().height / 2,
    };
  });
  expect(identityGeometry.avatarSize).toBe(56);
  expect(identityGeometry.headingX).toBe(identityGeometry.headlineX);
  expect(
    Math.abs(identityGeometry.avatarCenter - identityGeometry.identityCenter),
  ).toBeLessThanOrEqual(0.5);
  expect(identityGeometry.headlineGap).toBeLessThanOrEqual(1);
  expect(identityGeometry.avatarBottom).toBeLessThanOrEqual(identityGeometry.identityBottom);
  await expect(page.locator("[data-public-cv-conversion-cta]")).toHaveCount(0);

  await expect(page.getByRole("heading", { level: 2, name: "Links" })).toHaveCount(0);
  await expect(page.getByText("useful digital products")).toHaveCSS("font-weight", "600");
  const profileMetadata = page.locator("[data-public-cv-profile-metadata]");
  await expect(profileMetadata).toContainText("Seoul, South Korea");
  const metadataColors = await profileMetadata.evaluate((element) => {
    const location = element.querySelector("span:not([aria-hidden])");
    if (!location) throw new Error("Public CV profile metadata is incomplete");
    return {
      location: getComputedStyle(location).color,
      locationOpacity: getComputedStyle(location).opacity,
    };
  });
  expect(metadataColors.locationOpacity).toBe("0.8");

  const publicLink = page.getByRole("link", {
    name: "Portfolio: example.com/portfolio, opens in a new tab",
  });
  const linkGeometry = await publicLink.evaluate((element) => {
    const externalIcon = element.querySelector("[data-public-cv-external-icon]");
    const label = element.querySelector("[data-public-cv-link-label]");
    if (!externalIcon || !label) {
      throw new Error("Public CV link content is incomplete");
    }
    return {
      externalIconSize: externalIcon.getBoundingClientRect().width,
      height: element.getBoundingClientRect().height,
      label: label.textContent,
    };
  });
  await expect(publicLink).toHaveAccessibleName(
    "Portfolio: example.com/portfolio, opens in a new tab",
  );
  await expect(publicLink.locator("img")).toHaveCount(0);
  expect(linkGeometry.externalIconSize).toBe(12);
  expect(linkGeometry.height).toBe(24);
  expect(linkGeometry.label).toBe("example.com");
  await publicLink.hover();
  await expect(page.getByRole("tooltip")).toContainText("Portfolio · example.com/portfolio");

  const experienceMarkdown = page
    .locator("[data-resume-markdown]")
    .filter({ hasText: "Engineering" });
  const listSpacing = await experienceMarkdown.evaluate((element) => {
    const list = element.querySelector("ul");
    const secondItem = element.querySelector("li:nth-child(2)");
    if (!list || !secondItem) throw new Error("Experience Markdown list is missing");
    return {
      itemGap: getComputedStyle(secondItem).marginTop,
      listGap: getComputedStyle(list).marginTop,
    };
  });
  expect(listSpacing.listGap).toBe("4px");
  expect(listSpacing.itemGap).toBe("2px");

  const timeline = page.getByRole("figure", { name: "Experience timeline" });
  await expect(timeline).toBeVisible();
  await expect(timeline).toContainText("Nylon Bricks");
  await expect(timeline).toContainText("Earlier Studio");
  const timelineCompanyRect = await timeline
    .getByText("Nylon Bricks", { exact: true })
    .boundingBox();
  const timelineDateRect = await timeline
    .getByText(/^2022-04 – Present \(\d+ yr(?: \d+ mos)?\)$/)
    .boundingBox();
  if (!timelineCompanyRect || !timelineDateRect) {
    throw new Error("Experience timeline caption geometry is unavailable");
  }
  expect(timelineDateRect.y).toBeGreaterThan(timelineCompanyRect.y);
  const timelineWidth = await timeline.evaluate((element) => element.getBoundingClientRect().width);
  expect(timelineWidth).toBeLessThanOrEqual(358);

  const firstEntry = page.locator("[data-public-cv-entry]").first();
  const entryHeading = firstEntry.locator("[data-public-cv-entry-heading]");
  const mobileMetadata = firstEntry.locator("[data-public-cv-entry-mobile-metadata]");
  const metadata = mobileMetadata.locator(".tabular-nums");
  const duration = firstEntry.locator("[data-public-cv-entry-duration]");
  const entryLocation = mobileMetadata.getByText("Seoul", { exact: true });
  const title = firstEntry.getByRole("heading", { level: 3 });
  const role = firstEntry.getByText("Product Designer · Full-time", { exact: true });
  const metadataRect = await metadata.boundingBox();
  const durationRect = await duration.boundingBox();
  const locationRect = await entryLocation.boundingBox();
  const titleRect = await title.boundingBox();
  const roleRect = await role.boundingBox();

  expect(metadataRect).not.toBeNull();
  expect(durationRect).toBeNull();
  expect(titleRect).not.toBeNull();
  expect(locationRect).not.toBeNull();
  expect(roleRect).not.toBeNull();
  if (!metadataRect || !locationRect || !titleRect || !roleRect) {
    throw new Error("Public CV entry geometry is unavailable");
  }
  expect(locationRect.y).toBe(metadataRect.y);
  expect(titleRect.y).toBeGreaterThan(metadataRect.y);
  expect(Math.abs(roleRect.y - titleRect.y)).toBeLessThanOrEqual(1);
  await expect(entryHeading).toHaveText("Nylon Bricks · Product Designer · Full-time");
  await expect(entryHeading).toHaveCSS("white-space", "nowrap");
  await expect(mobileMetadata).toHaveText(/^2022-04 - Present \(\d+ yr(?: \d+ mos)?\)·Seoul$/);
  await expect(
    firstEntry.locator('[data-public-cv-entry-heading] span[aria-hidden="true"]'),
  ).toBeVisible();
});

test("aligns compact public CV supporting details beneath the profile on desktop", async ({
  page,
}) => {
  await openPublicCv(page, { height: 900, width: 1280 });

  const firstEntry = page.locator("[data-public-cv-entry]").first();
  const publicLinks = page.locator("[data-public-cv-link]");
  const publicLink = publicLinks.first();
  const secondPublicLink = publicLinks.nth(1);
  const company = firstEntry.getByRole("heading", { level: 3 });
  const role = firstEntry.getByText("Product Designer · Full-time", { exact: true });

  const [linkRect, secondLinkRect, companyRect, roleRect] = await Promise.all([
    publicLink.boundingBox(),
    secondPublicLink.boundingBox(),
    company.boundingBox(),
    role.boundingBox(),
  ]);
  if (!linkRect || !secondLinkRect || !companyRect || !roleRect) {
    throw new Error("Public CV desktop geometry is unavailable");
  }

  expect(secondLinkRect.y).toBe(linkRect.y);
  expect(linkRect.height).toBe(secondLinkRect.height);
  expect(roleRect.y).toBeGreaterThan(companyRect.y);
  await expect(
    firstEntry.locator('[data-public-cv-entry-heading] span[aria-hidden="true"]'),
  ).toBeHidden();

  const entryColumns = await page.locator("[data-public-cv-entry]").evaluateAll((entries) =>
    entries.map((entry) => {
      const metadata = entry.firstElementChild?.getBoundingClientRect();
      const content = entry
        .querySelector("[data-public-cv-entry-content]")
        ?.getBoundingClientRect();
      if (!metadata || !content) throw new Error("Public CV entry columns are incomplete");
      return { contentX: content.x, metadataWidth: metadata.width };
    }),
  );
  expect(entryColumns.length).toBeGreaterThanOrEqual(3);
  const firstColumn = entryColumns[0];
  if (!firstColumn) throw new Error("Public CV entry columns are unavailable");
  for (const column of entryColumns.slice(1)) {
    expect(Math.abs(column.contentX - firstColumn.contentX)).toBeLessThanOrEqual(0.5);
    expect(Math.abs(column.metadataWidth - firstColumn.metadataWidth)).toBeLessThanOrEqual(0.5);
  }

  const supportingDetailsStyle = await page
    .locator("[data-public-cv-supporting-details]")
    .evaluate((element) => {
      const style = getComputedStyle(element);
      return { borderTopWidth: style.borderTopWidth, marginTop: style.marginTop };
    });
  expect(supportingDetailsStyle).toEqual({ borderTopWidth: "0px", marginTop: "12px" });
});
