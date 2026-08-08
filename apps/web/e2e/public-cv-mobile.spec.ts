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
  positionOrder: ["position-1"],
  positions: [
    {
      company: "Nylon Bricks",
      id: "position-1",
      location: "Seoul",
      role: "Product Designer",
      startDate: "2022-04",
      summary:
        "Designed accessible product experiences across mobile and desktop while working closely with engineering and research.",
    },
  ],
  profile: {
    bio: "I shape useful digital products through design, research, and thoughtful collaboration.",
    displayName: "Mobile Reader",
    headline: "Product designer focused on clear, accessible experiences",
    links: [{ label: "Portfolio", url: "https://example.com/portfolio" }],
    location: "Seoul, South Korea",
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

test("keeps the public CV readable without horizontal overflow on mobile", async ({ page }) => {
  await page.setViewportSize({ height: 844, width: 390 });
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
  const cv = page.locator("[data-public-cv]");
  await expect(cv).toBeVisible();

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
  expect(geometry.gap).toBe("48px");

  const firstEntry = page.locator("[data-public-cv-entry]").first();
  const metadata = firstEntry.locator(".tabular-nums");
  const title = firstEntry.getByRole("heading", { level: 3 });
  const metadataRect = await metadata.boundingBox();
  const titleRect = await title.boundingBox();

  expect(metadataRect).not.toBeNull();
  expect(titleRect).not.toBeNull();
  if (!metadataRect || !titleRect) throw new Error("Public CV entry geometry is unavailable");
  expect(titleRect.y).toBeGreaterThan(metadataRect.y);
  await expect(firstEntry.locator('span[aria-hidden="true"]')).toHaveText("·");
});
