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
      id: "position-1",
      location: "Seoul",
      role: "Product Designer",
      startDate: "2022-04",
      summary:
        "Engineering\n- Built accessible product experiences\n- Developed a shared design system\n- Created reliable delivery workflows",
    },
    {
      company: "Earlier Studio",
      endDate: "2022-03",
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
    skills: ["preset:research", "Service design"],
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

async function openPublicCv(
  page: import("@playwright/test").Page,
  viewport: { height: number; width: number },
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
            avatarUrl: null,
            id: "mobile-reader",
            publicSnapshot: { payload: publicCvPayload },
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
  expect(geometry.paddingLeft).toBe("16px");
  expect(geometry.gap).toBe("40px");

  await expect(page.getByRole("heading", { level: 2, name: "Links" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "Skills" })).toBeVisible();
  await expect(page.getByText("useful digital products")).toHaveCSS("font-weight", "600");
  const profileMetadata = page.locator("[data-public-cv-profile-metadata]");
  await expect(profileMetadata).toContainText("Seoul, South Korea");
  await expect(profileMetadata).toContainText("example.com");
  await expect(profileMetadata.locator('span[aria-hidden="true"]')).toHaveText("·");
  await expect(profileMetadata.locator("[data-public-cv-website]")).toHaveAttribute(
    "href",
    "https://example.com",
  );
  const metadataColors = await profileMetadata.evaluate((element) => {
    const location = element.querySelector("span:not([aria-hidden])");
    const website = element.querySelector("[data-public-cv-website]");
    if (!location || !website) throw new Error("Public CV profile metadata is incomplete");
    return {
      location: getComputedStyle(location).color,
      locationOpacity: getComputedStyle(location).opacity,
      website: getComputedStyle(website).color,
      websiteOpacity: getComputedStyle(website).opacity,
    };
  });
  expect(metadataColors.locationOpacity).toBe("0.8");
  expect(metadataColors.websiteOpacity).toBe("1");

  const publicLink = page.locator("[data-public-cv-link]");
  const linkGeometry = await publicLink.evaluate((element) => {
    const [label, destination] = element.querySelectorAll("span");
    if (!label || !destination) throw new Error("Public CV link content is incomplete");
    const labelRect = label.getBoundingClientRect();
    const destinationRect = destination.getBoundingClientRect();
    return {
      contentGap: destinationRect.left - labelRect.right,
      height: element.getBoundingClientRect().height,
    };
  });
  expect(linkGeometry.contentGap).toBeLessThanOrEqual(8);
  expect(linkGeometry.height).toBeGreaterThanOrEqual(44);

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
    .getByText("2022-04 – Present", { exact: true })
    .boundingBox();
  if (!timelineCompanyRect || !timelineDateRect) {
    throw new Error("Experience timeline caption geometry is unavailable");
  }
  expect(timelineDateRect.y).toBeGreaterThan(timelineCompanyRect.y);
  const timelineWidth = await timeline.evaluate((element) => element.getBoundingClientRect().width);
  expect(timelineWidth).toBeLessThanOrEqual(358);

  const firstEntry = page.locator("[data-public-cv-entry]").first();
  const metadata = firstEntry.locator(".tabular-nums");
  const title = firstEntry.getByRole("heading", { level: 3 });
  const role = firstEntry.getByText("Product Designer", { exact: true });
  const metadataRect = await metadata.boundingBox();
  const titleRect = await title.boundingBox();
  const roleRect = await role.boundingBox();

  expect(metadataRect).not.toBeNull();
  expect(titleRect).not.toBeNull();
  expect(roleRect).not.toBeNull();
  if (!metadataRect || !titleRect || !roleRect) {
    throw new Error("Public CV entry geometry is unavailable");
  }
  expect(titleRect.y).toBeGreaterThan(metadataRect.y);
  expect(roleRect.y).toBeGreaterThan(titleRect.y);
  await expect(
    firstEntry.locator('[data-public-cv-entry-heading] span[aria-hidden="true"]'),
  ).toBeHidden();
});

test("aligns public CV supporting sections with entry content on desktop", async ({ page }) => {
  await openPublicCv(page, { height: 900, width: 1280 });

  const firstEntry = page.locator("[data-public-cv-entry]").first();
  const entryContent = firstEntry.locator("[data-public-cv-entry-content]");
  const publicLinkLabel = page.locator("[data-public-cv-link] span").first();
  const firstSkill = page.locator('[title="Research"]');
  const company = firstEntry.getByRole("heading", { level: 3 });
  const role = firstEntry.getByText("Product Designer", { exact: true });

  const [entryRect, linkRect, skillRect, companyRect, roleRect] = await Promise.all([
    entryContent.boundingBox(),
    publicLinkLabel.boundingBox(),
    firstSkill.boundingBox(),
    company.boundingBox(),
    role.boundingBox(),
  ]);
  if (!entryRect || !linkRect || !skillRect || !companyRect || !roleRect) {
    throw new Error("Public CV desktop geometry is unavailable");
  }

  expect(Math.abs(linkRect.x - entryRect.x)).toBeLessThanOrEqual(0.5);
  expect(Math.abs(skillRect.x - entryRect.x)).toBeLessThanOrEqual(0.5);
  expect(Math.abs(companyRect.y - roleRect.y)).toBeLessThanOrEqual(2);
});
