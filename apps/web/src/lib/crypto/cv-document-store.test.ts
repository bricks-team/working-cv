import { describe, expect, it } from "vitest";
import {
  addCertificationToDocument,
  addEducationToDocument,
  addPositionToDocument,
  addProjectToDocument,
  createEmptyCvDocument,
  deletePositionFromDocument,
  reorderCvDocument,
  serializePublicCv,
  updateProfileInDocument,
} from "./cv-document-store";
import type { CvDocument } from "./cv-document";

describe("CV document state", () => {
  it("creates an empty document with stable ordering arrays", () => {
    expect(createEmptyCvDocument()).toEqual({
      certificationOrder: [],
      certifications: [],
      educationOrder: [],
      educations: [],
      positionOrder: [],
      positions: [],
      profile: null,
      projectOrder: [],
      projects: [],
    });
  });

  it("updates profile and position ordering without mutating the previous document", () => {
    const initial = createEmptyCvDocument();
    const withProfile = updateProfileInDocument(initial, { displayName: "Ada" });
    const withPosition = addPositionToDocument(withProfile, {
      company: "Engine Co",
      employmentType: "full-time",
      id: "position-1",
      role: "Engineer",
      startDate: "2024",
    });
    const reordered = reorderCvDocument(withPosition, "positions", ["position-1"]);
    const withoutPosition = deletePositionFromDocument(reordered, "position-1");

    expect(initial).toEqual(createEmptyCvDocument());
    expect(withoutPosition).toMatchObject({ profile: { displayName: "Ada" }, positions: [] });
    expect(withoutPosition.positionOrder).toEqual([]);
  });

  it("serializes the decrypted document for an explicit public publication", () => {
    const document = updateProfileInDocument(createEmptyCvDocument(), {
      displayName: "Public name",
    });

    expect(JSON.parse(serializePublicCv(document))).toEqual(document);
  });

  it("inserts new experience and projects into their latest date position", () => {
    const document: CvDocument = {
      ...createEmptyCvDocument(),
      positionOrder: ["current", "older"],
      positions: [
        {
          company: "Current",
          endDate: null,
          employmentType: "full-time",
          id: "current",
          role: "Lead",
          startDate: "2023-01",
        },
        {
          company: "Older",
          endDate: "2022-12",
          employmentType: "full-time",
          id: "older",
          role: "Engineer",
          startDate: "2020-01",
        },
      ],
      projectOrder: ["recent", "older-project"],
      projects: [
        {
          endDate: "2024-12",
          id: "recent",
          startDate: "2024-01",
          title: "Recent",
        },
        {
          endDate: "2022-12",
          id: "older-project",
          startDate: "2021-01",
          title: "Older project",
        },
      ],
    };

    const withPosition = addPositionToDocument(document, {
      company: "Middle",
      endDate: "2024-03",
      employmentType: "full-time",
      id: "middle",
      role: "Builder",
      startDate: "2023-06",
    });
    const withProject = addProjectToDocument(withPosition, {
      endDate: "2023-12",
      id: "middle-project",
      startDate: "2023-01",
      title: "Middle project",
    });

    expect(withProject.positionOrder).toEqual(["current", "middle", "older"]);
    expect(withProject.projectOrder).toEqual(["recent", "middle-project", "older-project"]);
  });

  it("inserts education and certifications by their latest date", () => {
    const initial = {
      ...createEmptyCvDocument(),
      certificationOrder: ["older-certification"],
      certifications: [
        {
          endDate: "2022-12",
          id: "older-certification",
          issuer: "Older issuer",
          name: "Older course",
          startDate: "2022-01",
        },
      ],
      educationOrder: ["older-education"],
      educations: [
        {
          endDate: "2020-02",
          id: "older-education",
          institution: "Older school",
          startDate: "2016-03",
        },
      ],
    };
    const withEducation = addEducationToDocument(initial, {
      endDate: "2024-02",
      id: "recent-education",
      institution: "Recent school",
      startDate: "2020-03",
    });
    const withCertification = addCertificationToDocument(withEducation, {
      id: "current-certification",
      issuer: "Current issuer",
      name: "Current course",
      startDate: "2025-01",
    });

    expect(withCertification.educationOrder).toEqual(["recent-education", "older-education"]);
    expect(withCertification.certificationOrder).toEqual([
      "current-certification",
      "older-certification",
    ]);
  });
});
