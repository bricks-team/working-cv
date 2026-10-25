import { expect, test as base } from "./fixtures";

const test = base.extend<{ hydrationErrors: string[] }>({
  hydrationErrors: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on("pageerror", (error) => {
        if (/hydration/i.test(error.message)) errors.push(error.message);
      });
      page.on("console", (message) => {
        if (message.type() === "error" && /hydration/i.test(message.text()))
          errors.push(message.text());
      });
      await use(errors);
      expect(errors).toEqual([]);
    },
    { auto: true },
  ],
});

const publicCvPayload = JSON.stringify({
  certificationOrder: ["certification-1"],
  certifications: [
    {
      id: "certification-1",
      showInCv: true,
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
      showInCv: true,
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
      showInCv: true,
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
      showInCv: true,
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
      showInCv: true,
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
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-theme", /^(light|dark)$/);
  await expect
    .poll(() => page.evaluate(() => document.documentElement.style.backgroundColor))
    .toBe("");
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
  await page.evaluate(() => {
    window.history.pushState({}, "", "/mobile-reader");
    window.dispatchEvent(new PopStateEvent("popstate"));
  });
  await expect(page.locator("[data-public-cv]")).toBeVisible();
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

  expect(await cv.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await expect(page.locator("[data-public-cv-conversion-cta]")).toHaveCount(0);

  await expect(page.getByRole("heading", { level: 2, name: "Links" })).toHaveCount(0);
  const profileMetadata = page.locator("[data-public-cv-profile-metadata]");
  await expect(profileMetadata).toContainText("Seoul, South Korea");

  const publicLink = page.getByRole("link", {
    name: "Portfolio: example.com/portfolio, opens in a new tab",
  });
  await expect(publicLink).toHaveAccessibleName(
    "Portfolio: example.com/portfolio, opens in a new tab",
  );
  await expect(publicLink).toHaveAttribute("href", "https://example.com/portfolio");
  await expect(publicLink.locator("img")).toHaveCount(0);
  await publicLink.hover();
  await expect(page.getByRole("tooltip")).toContainText("Portfolio · example.com/portfolio");

  await expect(
    page.locator("[data-resume-markdown]").filter({ hasText: "Engineering" }),
  ).toContainText("Built accessible product experiences");

  const timeline = page.getByRole("figure", { name: "Experience timeline" });
  await expect(timeline).toBeVisible();
  await expect(timeline).toContainText("Nylon Bricks");
  await expect(timeline).toContainText("Earlier Studio");

  const firstEntry = page.locator("[data-public-cv-entry]").first();
  const entryHeading = firstEntry.locator("[data-public-cv-entry-heading]");
  const mobileMetadata = firstEntry.locator("[data-public-cv-entry-mobile-metadata]");
  await expect(entryHeading).toHaveText("Nylon Bricks · Product Designer · Full-time");
  await expect(mobileMetadata).toHaveText(/^2022-04 - Present \(\d+ yr(?: \d+ mos)?\)·Seoul$/);
});
