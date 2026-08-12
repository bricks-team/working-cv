import { describe, expect, it } from "vitest";
import {
  createDocumentKey,
  decryptDocument,
  encryptDocument,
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
      endDate: null,
      employmentType: "full-time",
      highlights: ["Designed a program"],
      id: "position-1",
      location: "London",
      role: "Programmer",
      startDate: "1843-01",
      summary: "Worked on computation.",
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

  it("fills the required employment type when parsing a legacy position", () => {
    const legacyDocument: CvDocument = structuredClone(document);
    Reflect.deleteProperty(legacyDocument.positions[0] ?? {}, "employmentType");

    expect(parseCvDocument(legacyDocument)).toMatchObject({
      positions: [{ employmentType: "full-time" }],
    });
  });

  it("rejects an unsupported employment type", () => {
    const invalidDocument = structuredClone(document);
    Reflect.set(invalidDocument.positions[0] ?? {}, "employmentType", "volunteer");

    expect(() => parseCvDocument(invalidDocument)).toThrow("Malformed document payload");
  });

  it("rejects an empty directory company identifier", () => {
    const invalidDocument = structuredClone(document);
    Reflect.set(invalidDocument.positions[0] ?? {}, "companyId", "");

    expect(() => parseCvDocument(invalidDocument)).toThrow("Malformed document payload");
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
});
