import { describe, expect, it, vi } from "vitest";
import { getRouter } from "~/router";
import { parsePublicCvPayload } from "~/lib/public-cv";

vi.mock("~/routes/dashboard/-components/dashboard-root", () => ({
  DashboardRoot: () => null,
}));

describe("public route tree", () => {
  it("builds the public and legal URLs through TanStack Router", () => {
    const router = getRouter();
    expect(router.buildLocation({ to: "/" }).pathname).toBe("/");
    expect(router.buildLocation({ to: "/login" }).pathname).toBe("/login");
    expect(router.buildLocation({ to: "/legals/privacy" }).pathname).toBe("/legals/privacy");
    expect(router.buildLocation({ to: "/legals/terms" }).pathname).toBe("/legals/terms");
    expect(router.buildLocation({ params: { username: "ada" }, to: "/$username" }).pathname).toBe(
      "/ada",
    );
    expect(
      router.buildLocation({ search: { section: "settings" }, to: "/dashboard" }),
    ).toMatchObject({
      pathname: "/dashboard",
      search: { section: "settings" },
    });
  });

  it("normalizes a valid public CV payload for the client view", () => {
    const data = parsePublicCvPayload(
      JSON.stringify({
        positionOrder: ["position-1"],
        positions: [
          {
            company: "Acme",
            employmentType: "full-time",
            id: "position-1",
            role: "Engineer",
          },
        ],
        profile: {
          displayName: "Ada",
          links: null,
          showExperienceTimeline: true,
        },
        projectOrder: [],
        projects: [],
      }),
    );

    expect(data.profile).toMatchObject({
      displayName: "Ada",
      links: [],
      showExperienceTimeline: true,
    });
    expect(data.positions).toHaveLength(1);
    expect(data.positions[0]?.employmentType).toBe("full-time");
  });

  it("renders every list section in the dashboard-configured order", () => {
    const data = parsePublicCvPayload(
      JSON.stringify({
        certificationOrder: ["certification-second", "certification-first"],
        certifications: [
          { id: "certification-first", issuer: "Issuer", name: "First" },
          { id: "certification-second", issuer: "Issuer", name: "Second" },
        ],
        educationOrder: ["education-second", "education-first"],
        educations: [
          { id: "education-first", institution: "First" },
          { id: "education-second", institution: "Second" },
        ],
        positionOrder: ["position-current", "position-old"],
        positions: [
          { company: "Old", id: "position-old", role: "Engineer", startDate: "2020-01" },
          {
            company: "Current",
            id: "position-current",
            role: "Engineer",
            startDate: "2025-01",
          },
        ],
        profile: null,
        projectOrder: ["project-second", "project-first"],
        projects: [
          { id: "project-first", title: "First" },
          { id: "project-second", title: "Second" },
        ],
      }),
    );

    expect(data.positions.map(({ id }) => id)).toEqual(["position-current", "position-old"]);
    expect(data.positions.map(({ employmentType }) => employmentType)).toEqual([
      "full-time",
      "full-time",
    ]);
    expect(data.educations.map(({ id }) => id)).toEqual(["education-second", "education-first"]);
    expect(data.projects.map(({ id }) => id)).toEqual(["project-second", "project-first"]);
    expect(data.certifications.map(({ id }) => id)).toEqual([
      "certification-second",
      "certification-first",
    ]);
  });

  it("preserves legacy experience content as one Markdown description", () => {
    const data = parsePublicCvPayload(
      JSON.stringify({
        positionOrder: ["position-1"],
        positions: [
          {
            company: "Acme",
            highlights: ["Reduced latency", "Improved reliability"],
            id: "position-1",
            role: "Engineer",
            startDate: "2024-01",
            summary: "Owned the platform.",
          },
        ],
        profile: null,
        projectOrder: [],
        projects: [],
      }),
    );

    expect(data.positions[0]).toMatchObject({
      description: "Owned the platform.\n\n- Reduced latency\n- Improved reliability",
      employmentType: "full-time",
    });
    expect(data.positions[0]).not.toHaveProperty("summary");
    expect(data.positions[0]).not.toHaveProperty("highlights");
  });

  it("rejects malformed public CV payloads", () => {
    expect(() => parsePublicCvPayload(JSON.stringify({ profile: null }))).toThrow(
      "Invalid public CV payload",
    );
    expect(() =>
      parsePublicCvPayload(
        JSON.stringify({
          positionOrder: ["position-1"],
          positions: [
            {
              company: "Acme",
              employmentType: "volunteer",
              id: "position-1",
              role: "Engineer",
              startDate: "2024-01",
            },
          ],
          profile: null,
          projectOrder: [],
          projects: [],
        }),
      ),
    ).toThrow("Invalid public CV payload");
  });
});
