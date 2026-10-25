import { describe, expect, it, vi } from "vitest";
import { getRouter } from "~/router";
import { parsePublicCvPayload } from "~/lib/public-cv";
import { getActiveSection } from "~/routes/_workspace.dashboard";

vi.mock("~/routes/dashboard/-components/dashboard-root", () => ({
  DashboardRoot: () => null,
}));

describe("public route tree", () => {
  it("rejects malformed dashboard sections", () => {
    expect(getActiveSection("profile")).toBe("profile");
    expect(getActiveSection("education")).toBeUndefined();
    expect(getActiveSection("experience")).toBeUndefined();
    expect(getActiveSection("anything-else")).toBeUndefined();
  });

  it("builds the public and legal URLs through TanStack Router", () => {
    const router = getRouter();
    expect(router.buildLocation({ to: "/" }).pathname).toBe("/");
    expect(router.buildLocation({ to: "/login" }).pathname).toBe("/login");
    expect(router.buildLocation({ to: "/faq" }).pathname).toBe("/faq");
    expect(router.buildLocation({ to: "/support" }).pathname).toBe("/support");
    expect(router.buildLocation({ to: "/explore" }).pathname).toBe("/explore");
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

  it("parses a valid public CV payload for the client view", () => {
    const data = parsePublicCvPayload(
      JSON.stringify({
        positionOrder: ["position-1"],
        positions: [
          {
            company: "Acme",
            employmentType: "full-time",
            id: "position-1",
            showInCv: true,
            role: "Engineer",
          },
        ],
        profile: {
          address: "123 Main St, London",
          displayName: "Ada",
          links: [],
          phone: "+44 20 1234 5678",
          showExperienceTimeline: true,
        },
        projectOrder: [],
        projects: [],
      }),
    );

    expect(data.profile).toMatchObject({
      address: "123 Main St, London",
      displayName: "Ada",
      links: [],
      phone: "+44 20 1234 5678",
      showExperienceTimeline: true,
    });
    expect(data.positions).toHaveLength(1);
    expect(data.positions[0]?.employmentType).toBe("full-time");
    expect(data.appearance).toEqual({ backgroundColor: "#FFFFFF" });
  });

  it("keeps a saved theme in the public CV payload", () => {
    const data = parsePublicCvPayload(
      JSON.stringify({
        appearance: { backgroundColor: "#123456" },
        positionOrder: [],
        positions: [],
        profile: null,
        projectOrder: [],
        projects: [],
      }),
    );

    expect(data.appearance).toEqual({ backgroundColor: "#123456" });
  });

  it("renders every list section in the dashboard-configured order", () => {
    const data = parsePublicCvPayload(
      JSON.stringify({
        certificationOrder: ["certification-second", "certification-first"],
        certifications: [
          { id: "certification-first", showInCv: true, issuer: "Issuer", name: "First" },
          { id: "certification-second", showInCv: true, issuer: "Issuer", name: "Second" },
        ],
        educationOrder: ["education-second", "education-first"],
        educations: [
          { id: "education-first", showInCv: true, institution: "First" },
          { id: "education-second", showInCv: true, institution: "Second" },
        ],
        positionOrder: ["position-current", "position-old"],
        positions: [
          {
            company: "Old",
            employmentType: "full-time",
            id: "position-old",
            showInCv: true,
            role: "Engineer",
            startDate: "2020-01",
          },
          {
            company: "Current",
            employmentType: "full-time",
            id: "position-current",
            showInCv: true,
            role: "Engineer",
            startDate: "2025-01",
          },
        ],
        profile: null,
        projectOrder: ["project-second", "project-first"],
        projects: [
          { id: "project-first", showInCv: true, title: "First" },
          { id: "project-second", showInCv: true, title: "Second" },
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

  it("does not expose items marked as hidden in a public payload", () => {
    const data = parsePublicCvPayload(
      JSON.stringify({
        positionOrder: ["private-position", "public-position"],
        positions: [
          {
            company: "Internal",
            employmentType: "full-time",
            id: "private-position",
            role: "Engineer",
            showInCv: false,
            startDate: "2024-01",
          },
          {
            company: "Public",
            employmentType: "full-time",
            id: "public-position",
            role: "Engineer",
            showInCv: true,
            startDate: "2025-01",
          },
        ],
        profile: null,
        projectOrder: [],
        projects: [],
      }),
    );

    expect(data.positions.map(({ id }) => id)).toEqual(["public-position"]);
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
              showInCv: true,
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
