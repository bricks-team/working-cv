import { describe, expect, it } from "vitest";
import {
  createEmptyCvDocument,
  createPublicCvDocument,
  parseCvDocument,
  parseCvDocumentPayload,
  cvDocumentMaxBytes,
  cvPdfOptionsSchema,
} from "./index";

const position = {
  id: "role-1",
  company: "Example",
  role: "Engineer",
  employmentType: "full-time" as const,
  showInCv: true,
  startDate: "2024-01",
};

function sizedDocument(bytes: number, withImages = false) {
  const projects = Array.from({ length: 20 }, (_, index) => ({
    id: String(index),
    title: "Project",
    showInCv: true,
    description: index < 19 ? "a".repeat(50_000) : "",
    ...(withImages
      ? {
          images: [{ id: "00000000-0000-4000-8000-000000000001", width: 1000, height: 1000 }],
        }
      : {}),
  }));
  const document = { profile: null, positions: [], positionOrder: [], projectOrder: [], projects };
  const tail = projects.at(-1);
  if (!tail) throw new Error("Missing document padding target");
  tail.description = "a".repeat(
    bytes - new TextEncoder().encode(JSON.stringify(document)).byteLength,
  );
  return document;
}

describe("CV document trust boundary", () => {
  it("uses one stored version and UTF-8 size contract", () => {
    const document = createEmptyCvDocument();
    expect(parseCvDocumentPayload(JSON.stringify(document), 1)).toEqual(document);
    expect(() => parseCvDocumentPayload(JSON.stringify(document), 2)).toThrow(
      "Unsupported CV document",
    );
    const large = JSON.stringify({
      ...document,
      projects: Array.from({ length: 7 }, (_, index) => ({
        id: String(index),
        title: "Project",
        showInCv: true,
        description: "界".repeat(50_000),
      })),
    });
    expect(large.length).toBeLessThan(cvDocumentMaxBytes);
    expect(() => parseCvDocumentPayload(large, 1)).toThrow("Unsupported CV document");
  });

  it("rejects numeric shorthand whose canonical stored JSON exceeds the limit", () => {
    const canonical = JSON.stringify(sizedDocument(cvDocumentMaxBytes + 30, true));
    const raw = canonical.replaceAll(":1000", ":1e3");
    expect(new TextEncoder().encode(raw).byteLength).toBe(cvDocumentMaxBytes - 10);
    expect(() => parseCvDocumentPayload(raw, 1)).toThrow("Unsupported CV document");
  });

  it("keeps a maximum-sized public projection valid without adding omitted optional fields", () => {
    const document = sizedDocument(cvDocumentMaxBytes);
    const parsed = parseCvDocumentPayload(JSON.stringify(document), 1);
    const snapshot = createPublicCvDocument(parsed);
    const payload = JSON.stringify(snapshot);
    expect(new TextEncoder().encode(payload).byteLength).toBe(cvDocumentMaxBytes);
    expect(snapshot).not.toHaveProperty("educations");
    expect(snapshot).not.toHaveProperty("educationOrder");
    expect(snapshot).not.toHaveProperty("certifications");
    expect(snapshot).not.toHaveProperty("certificationOrder");
    expect(parseCvDocumentPayload(payload, 1)).toEqual(snapshot);
  });

  it("rejects an oversized public projection at its creation boundary", () => {
    expect(() => createPublicCvDocument(sizedDocument(cvDocumentMaxBytes + 1))).toThrow(
      "Unsupported CV document",
    );
  });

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
      doubleMajor: "Computer Science",
      showInCv: true,
    };
    const document = { ...createEmptyCvDocument(), educations: [education] };
    expect(parseCvDocument(document)).toEqual(document);
    expect(createPublicCvDocument(document).educations).toEqual([education]);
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

describe("PDF export options trust boundary", () => {
  const options = {
    appearance: { background: "white" },
    certificationIds: [],
    educationIds: [],
    includeAvatar: false,
    positionIds: ["role-1"],
    projectIds: [],
  };

  it.each(["white", "sand", "mist", "blush", "lavender"])(
    "accepts the %s paper color without decorative settings",
    (background) => {
      const value = { ...options, appearance: { background } };
      expect(cvPdfOptionsSchema.parse(value)).toEqual(value);
    },
  );

  it.each([
    { background: "navy" },
    { background: "white", decoration: "none" },
    { background: "sand", decoration: "dots" },
    { background: "mist", decoration: "frame" },
  ])("rejects unsupported PDF appearance fields and colors", (appearance) => {
    expect(cvPdfOptionsSchema.safeParse({ ...options, appearance }).success).toBe(false);
  });
});

it("validates papers and excludes hidden entries and their order from public documents", () => {
  const paper = {
    id: "paper-1",
    title: "Reliable systems",
    authors: "A. Researcher",
    venue: "Systems Conference",
    startDate: "2026-10",
    url: "https://example.com/paper",
    description: "Research summary",
    showInCv: true,
  };
  const document = {
    ...createEmptyCvDocument(),
    papers: [paper, { ...paper, id: "private", showInCv: false }],
    paperOrder: ["private", "paper-1"],
  };
  expect(parseCvDocumentPayload(JSON.stringify(document), 1)).toEqual(document);
  expect(createPublicCvDocument(document)).toMatchObject({
    papers: [paper],
    paperOrder: ["paper-1"],
  });
  for (const invalid of [
    { papers: [paper, paper] },
    { paperOrder: ["missing"] },
    { paperOrder: ["paper-1", "paper-1"] },
    { papers: [{ ...paper, title: "" }] },
    { papers: [{ ...paper, startDate: "2026-13" }] },
    { papers: [{ ...paper, url: "javascript:alert(1)" }] },
    { papers: Array.from({ length: 201 }, (_, index) => ({ ...paper, id: String(index) })) },
  ])
    expect(() => parseCvDocument({ ...document, ...invalid })).toThrow(
      "Malformed document payload",
    );
  expect(
    parseCvDocument({
      profile: null,
      positions: [],
      projects: [],
      positionOrder: [],
      projectOrder: [],
    }).papers,
  ).toBeUndefined();
});
