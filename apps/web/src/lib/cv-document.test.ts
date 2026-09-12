import { describe, expect, it } from "vitest";
import { parseCvDocument, type CvDocument } from "./cv-document";

const document: CvDocument = {
  profile: {
    address: "123 Main St, London",
    bio: "Builds useful tools",
    displayName: "Ada Lovelace",
    headline: "Engineer",
    links: [{ label: "Website", url: "https://example.com" }],
    location: "London",
    phone: "+44 20 1234 5678",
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
  it("accepts a custom theme background and rejects invalid values", () => {
    expect(
      parseCvDocument({
        ...structuredClone(document),
        appearance: { backgroundColor: "#123456" },
      }).appearance,
    ).toEqual({ backgroundColor: "#123456" });

    expect(() =>
      parseCvDocument({
        ...structuredClone(document),
        appearance: { backgroundColor: "navy" },
      }),
    ).toThrow("Malformed document payload");
  });

  it.each([
    ["white", "none", "#FFFFFF"],
    ["sand", "dots", "#FFF8ED"],
    ["mist", "frame", "#F3F8FA"],
    ["blush", "none", "#FFF5F5"],
    ["lavender", "dots", "#F8F5FF"],
  ])("migrates the previous %s theme", (background, decoration, backgroundColor) => {
    expect(
      parseCvDocument({
        ...structuredClone(document),
        appearance: { background, decoration },
      }).appearance,
    ).toEqual({ backgroundColor });
  });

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

  it("drops keys that are not part of the document contract", () => {
    const withUnknownKeys = {
      ...structuredClone(document),
      unknownGroupOrder: ["group-1"],
      unknownGroups: [{ id: "group-1", name: "Languages" }],
    };

    expect(parseCvDocument(withUnknownKeys)).not.toHaveProperty("unknownGroups");
    expect(parseCvDocument(withUnknownKeys)).not.toHaveProperty("unknownGroupOrder");
  });
});
