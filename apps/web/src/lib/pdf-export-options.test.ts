import { describe, expect, it } from "vitest";
import type { CvPdfData } from "./export-cv-pdf";
import { applyCvPdfExportSelection, createDefaultCvPdfExportSelection } from "./pdf-export-options";

const data: CvPdfData = {
  avatarUrl: "https://example.com/avatar.png",
  certifications: [
    { id: "certification-1", name: "Certification", issuer: "Issuer", showInCv: true },
  ],
  papers: [{ id: "paper-1", title: "Research", showInCv: true }],
  educations: [{ id: "education-1", institution: "University", showInCv: true }],
  positions: [
    {
      employmentType: "full-time",
      id: "position-1",
      company: "Company",
      role: "Engineer",
      showInCv: true,
      startDate: "2020-01",
    },
  ],
  profile: { displayName: "Ada Lovelace" },
  projects: [
    { id: "project-1", title: "Public project", showInCv: true },
    { id: "project-2", title: "Second project", showInCv: true },
  ],
  username: "ada",
};

describe("pdf export options", () => {
  it("selects every available PDF item by default", () => {
    expect(createDefaultCvPdfExportSelection(data)).toEqual({
      appearance: { background: "white" },
      paperIds: ["paper-1"],
      certificationIds: ["certification-1"],
      educationIds: ["education-1"],
      includeAvatar: true,
      positionIds: ["position-1"],
      projectIds: ["project-1", "project-2"],
    });
  });

  it("removes only the chosen items from the generated PDF data", () => {
    const selected = applyCvPdfExportSelection(data, {
      appearance: { background: "mist" },
      certificationIds: ["certification-1"],
      paperIds: [],
      educationIds: [],
      includeAvatar: false,
      positionIds: ["position-1"],
      projectIds: ["project-2"],
    });

    expect(selected.avatarUrl).toBeUndefined();
    expect(selected.appearance).toEqual({ background: "mist" });
    expect(selected.certifications).toHaveLength(1);
    expect(selected.papers).toEqual([]);
    expect(selected.educations).toHaveLength(0);
    expect(selected.positions).toHaveLength(1);
    expect(selected.projects.map((item) => item.id)).toEqual(["project-2"]);
    expect(selected.profile).toBe(data.profile);
  });
});
