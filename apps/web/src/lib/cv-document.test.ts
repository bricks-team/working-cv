import { describe, expect, it } from "vitest";
import { parseCvDocument, type CvDocument } from "./cv-document";

const document: CvDocument = {
  profile: {
    bio: "Builds useful tools",
    displayName: "Ada Lovelace",
    headline: "Engineer",
    links: [{ label: "Website", url: "https://example.com" }],
    location: "London",
    website: "https://example.com",
  },
  positions: [
    {
      company: "Analytical Engines",
      description: "Worked on computation.\n\n- Designed a program",
      endDate: null,
      employmentType: "full-time",
      id: "position-1",
      location: "London",
      role: "Programmer",
      showInCv: true,
      startDate: "1843-01",
    },
  ],
  projects: [],
  positionOrder: ["position-1"],
  projectOrder: [],
};

describe("CV documents", () => {
  it("rejects a position without the required employment type", () => {
    const invalidDocument: CvDocument = structuredClone(document);
    Reflect.deleteProperty(invalidDocument.positions[0] ?? {}, "employmentType");

    expect(() => parseCvDocument(invalidDocument)).toThrow("Malformed document payload");
  });

  it("rejects an unsupported employment type", () => {
    const invalidDocument = structuredClone(document);
    Reflect.set(invalidDocument.positions[0] ?? {}, "employmentType", "volunteer");

    expect(() => parseCvDocument(invalidDocument)).toThrow("Malformed document payload");
  });

  it("keeps existing items visible when normalizing documents without visibility fields", () => {
    const previousDocument = structuredClone(document);
    Reflect.deleteProperty(previousDocument.positions[0] ?? {}, "showInCv");

    expect(parseCvDocument(previousDocument).positions[0]?.showInCv).toBe(true);
  });

  it("rejects an explicit non-boolean item visibility", () => {
    const invalidDocument = structuredClone(document);
    Reflect.set(invalidDocument.positions[0] ?? {}, "showInCv", null);

    expect(() => parseCvDocument(invalidDocument)).toThrow("Malformed document payload");
  });

  it("rejects an empty directory company identifier", () => {
    const invalidDocument = structuredClone(document);
    Reflect.set(invalidDocument.positions[0] ?? {}, "companyId", "");

    expect(() => parseCvDocument(invalidDocument)).toThrow("Malformed document payload");
  });

  it("accepts a linked school and rejects an empty school identifier", () => {
    const linkedDocument: CvDocument = {
      ...structuredClone(document),
      educations: [
        {
          id: "education-1",
          institution: "서울대학교",
          institutionId: "seoul-national-university",
          showInCv: true,
        },
      ],
    };
    expect(parseCvDocument(linkedDocument)).toEqual(linkedDocument);

    Reflect.set(linkedDocument.educations?.[0] ?? {}, "institutionId", "");
    expect(() => parseCvDocument(linkedDocument)).toThrow("Malformed document payload");
  });

  it("accepts up to three gallery images with bounded dimensions", () => {
    const withImages = structuredClone(document);
    const position = withImages.positions[0];
    if (!position) throw new Error("Position fixture is missing");
    position.images = Array.from({ length: 3 }, (_, index) => ({
      height: 900,
      id: `00000000-0000-4000-8000-00000000000${index + 1}`,
      width: 1600,
    }));

    expect(parseCvDocument(withImages).positions[0]?.images).toHaveLength(3);
  });

  it("rejects more than three gallery images", () => {
    const withImages = structuredClone(document);
    const position = withImages.positions[0];
    if (!position) throw new Error("Position fixture is missing");
    position.images = Array.from({ length: 4 }, (_, index) => ({
      height: 900,
      id: `00000000-0000-4000-8000-00000000000${index + 1}`,
      width: 1600,
    }));

    expect(() => parseCvDocument(withImages)).toThrow("Malformed document payload");
  });
  it("accepts skill groups and defaults their visibility", () => {
    const withSkills = structuredClone(document);
    withSkills.skillGroups = [{ id: "languages", name: "Languages", skills: ["Go"] }] as never;
    withSkills.skillGroupOrder = ["languages"];

    expect(parseCvDocument(withSkills).skillGroups?.[0]?.showInCv).toBe(true);
  });

  it("rejects skill groups with unknown keys, blank names, or non-string skills", () => {
    const withUnknownKey = structuredClone(document);
    withUnknownKey.skillGroups = [
      { id: "languages", level: "expert", name: "Languages", showInCv: true, skills: [] },
    ] as never;
    expect(() => parseCvDocument(withUnknownKey)).toThrow("Malformed document payload");

    const withBlankName = structuredClone(document);
    withBlankName.skillGroups = [{ id: "languages", name: "", showInCv: true, skills: [] }];
    expect(() => parseCvDocument(withBlankName)).toThrow("Malformed document payload");

    const withInvalidSkill = structuredClone(document);
    withInvalidSkill.skillGroups = [
      { id: "languages", name: "Languages", showInCv: true, skills: [1] },
    ] as never;
    expect(() => parseCvDocument(withInvalidSkill)).toThrow("Malformed document payload");
  });

  it("rejects skill groups that exceed the per-group limit", () => {
    const withTooManySkills = structuredClone(document);
    withTooManySkills.skillGroups = [
      {
        id: "languages",
        name: "Languages",
        showInCv: true,
        skills: Array.from({ length: 41 }, (_, index) => `skill-${index}`),
      },
    ];

    expect(() => parseCvDocument(withTooManySkills)).toThrow("Malformed document payload");
  });
});
