import { describe, expect, it } from "vitest";
import {
  createDocumentKey,
  decryptDocument,
  encryptDocument,
  exportDocumentKey,
  importDocumentKey,
  parseCvDocument,
  type CvDocument,
} from "./cv-document";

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

describe("encrypted CV documents", () => {
  it("round-trips a document with its owner-bound envelope", async () => {
    const key = await createDocumentKey();
    const envelope = await encryptDocument(document, key, "user-1");

    await expect(decryptDocument(envelope, key, "user-1")).resolves.toEqual(document);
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

  it("rejects a document encrypted for another owner", async () => {
    const key = await createDocumentKey();
    const envelope = await encryptDocument(document, key, "user-1");

    await expect(decryptDocument(envelope, key, "user-2")).rejects.toThrow(
      "Envelope owner does not match the requested owner",
    );
  });

  it("rejects modified ciphertext", async () => {
    const key = await createDocumentKey();
    const envelope = await encryptDocument(document, key, "user-1");
    const tampered = { ...envelope, ciphertext: `${envelope.ciphertext.slice(0, -2)}aa` };

    await expect(decryptDocument(tampered, key, "user-1")).rejects.toThrow(/.+/);
  });

  it("rejects an unsupported envelope version", async () => {
    const key = await createDocumentKey();
    const envelope = await encryptDocument(document, key, "user-1");

    await expect(decryptDocument({ ...envelope, version: 2 as 1 }, key, "user-1")).rejects.toThrow(
      "Unsupported envelope version",
    );
  });

  it("uses a fresh nonce for every encryption", async () => {
    const key = await createDocumentKey();
    const first = await encryptDocument(document, key, "user-1");
    const second = await encryptDocument(document, key, "user-1");

    expect(second.nonce).not.toBe(first.nonce);
  });

  it("imports persisted keys as non-extractable", async () => {
    const exported = await exportDocumentKey(await createDocumentKey());
    const imported = await importDocumentKey(exported);

    expect(imported.extractable).toBe(false);
    await expect(crypto.subtle.exportKey("raw", imported)).rejects.toThrow(/.+/);
  });
});
