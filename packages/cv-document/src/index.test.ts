import { describe, expect, it } from "vitest";
import { createEmptyCvDocument, createPublicCvDocument, parseCvDocument } from "./index";

const position = {
  id: "role-1",
  company: "Example",
  role: "Engineer",
  employmentType: "full-time" as const,
  showInCv: true,
  startDate: "2024-01",
};

describe("CV document trust boundary", () => {
  it.each([
    {},
    null,
    [],
    {
      ...createEmptyCvDocument(),
      profile: { links: [{ label: "Unsafe", url: "javascript:alert(1)" }] },
    },
    { ...createEmptyCvDocument(), secret: "not a document field" },
    { ...createEmptyCvDocument(), profile: { skills: ["TypeScript"] } },
    { ...createEmptyCvDocument(), skillGroups: [], skillGroupOrder: [] },
    { ...createEmptyCvDocument(), appearance: { background: "sand", decoration: "dots" } },
  ])("rejects malformed or unsupported data", (value) => {
    expect(() => parseCvDocument(value)).toThrow("Malformed document payload");
  });

  it.each([
    { ...position, employmentType: "other" },
    { ...position, employmentType: undefined },
    { ...position, startDate: "2024-13" },
    { ...position, endDate: "2023-12" },
    { ...position, role: 5 },
    { ...position, showInCv: undefined },
    { ...position, showInCv: null },
    { ...position, companyId: "" },
    { ...position, images: [{ id: "not-a-uuid", width: 2000, height: 0 }] },
  ])("rejects invalid section values", (item) => {
    expect(() => parseCvDocument({ ...createEmptyCvDocument(), positions: [item] })).toThrow(
      "Malformed document payload",
    );
  });

  it("accepts a custom theme color and rejects invalid color values", () => {
    const document = { ...createEmptyCvDocument(), appearance: { backgroundColor: "#123456" } };
    expect(parseCvDocument(document)).toEqual(document);
    expect(() => parseCvDocument({ ...document, appearance: { backgroundColor: "navy" } })).toThrow(
      "Malformed document payload",
    );
  });

  it("accepts a linked school and rejects an empty school identifier", () => {
    const education = {
      id: "education-1",
      institution: "서울대학교",
      institutionId: "seoul-national-university",
      showInCv: true,
    };
    const document = { ...createEmptyCvDocument(), educations: [education] };
    expect(parseCvDocument(document)).toEqual(document);
    expect(() =>
      parseCvDocument({ ...document, educations: [{ ...education, institutionId: "" }] }),
    ).toThrow("Malformed document payload");
  });

  it("accepts three gallery images and rejects more than three", () => {
    const images = Array.from({ length: 4 }, (_, index) => ({
      height: 900,
      id: `00000000-0000-4000-8000-00000000000${index + 1}`,
      width: 1600,
    }));
    const document = {
      ...createEmptyCvDocument(),
      positions: [{ ...position, images: images.slice(0, 3) }],
    };
    expect(parseCvDocument(document)).toEqual(document);
    expect(() => parseCvDocument({ ...document, positions: [{ ...position, images }] })).toThrow(
      "Malformed document payload",
    );
  });

  it("rejects duplicate and dangling order references", () => {
    const document = { ...createEmptyCvDocument(), positions: [position] };
    expect(() => parseCvDocument({ ...document, positions: [position, position] })).toThrow(
      "Malformed document payload",
    );
    expect(() => parseCvDocument({ ...document, positionOrder: ["missing"] })).toThrow(
      "Malformed document payload",
    );
    expect(() => parseCvDocument({ ...document, positionOrder: ["role-1", "role-1"] })).toThrow(
      "Malformed document payload",
    );
  });

  it("projects only visible items and their matching order without changing the private document", () => {
    const document = {
      ...createEmptyCvDocument(),
      positions: [position, { ...position, id: "private", showInCv: false }],
      positionOrder: ["private", "role-1"],
    };
    const snapshot = createPublicCvDocument(document);
    expect(snapshot.positions.map((item) => item.id)).toEqual(["role-1"]);
    expect(snapshot.positionOrder).toEqual(["role-1"]);
    expect(document.positions).toHaveLength(2);
  });

  it("keeps bounded gallery assets and multilingual text", () => {
    const document = {
      ...createEmptyCvDocument(),
      profile: { displayName: "김민수 山田" },
      positions: [
        {
          ...position,
          images: [{ id: "00000000-0000-4000-8000-000000000001", width: 1600, height: 900 }],
        },
      ],
    };
    expect(parseCvDocument(document)).toEqual(document);
  });
});
