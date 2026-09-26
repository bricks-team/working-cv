import { describe, expect, it } from "vitest";
import {
  createCvDocumentCipher,
  encryptedCvDocumentKeyId,
  parseCvDocumentKeyring,
} from "./cv-document-crypto";

const keyring = {
  activeKeyId: "v1",
  keys: { v1: "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA" },
};

describe("CV document encryption", () => {
  it("round-trips a document without storing its plaintext", async () => {
    const cipher = await createCvDocumentCipher(keyring);
    const plaintext = '{"profile":{"displayName":"Ada Lovelace"}}';

    const storedPayload = await cipher.encrypt(plaintext, "user-1", 1);

    expect(storedPayload).not.toContain("Ada Lovelace");
    expect(JSON.parse(storedPayload)).toMatchObject({ keyId: "v1", version: 1 });
    await expect(cipher.decrypt(storedPayload, "user-1", 1)).resolves.toBe(plaintext);
  });

  it("uses a fresh nonce for every write", async () => {
    const cipher = await createCvDocumentCipher(keyring);

    const first = await cipher.encrypt("{}", "user-1", 1);
    const second = await cipher.encrypt("{}", "user-1", 1);

    expect(first).not.toBe(second);
  });

  it.each([
    ["another user", "user-2", 1],
    ["another document version", "user-1", 2],
  ])("rejects ciphertext rebound to %s", async (_label, userId, documentVersion) => {
    const cipher = await createCvDocumentCipher(keyring);
    const storedPayload = await cipher.encrypt("{}", "user-1", 1);

    await expect(cipher.decrypt(storedPayload, userId, documentVersion)).rejects.toThrow(
      "CV document could not be decrypted",
    );
  });

  it("rejects tampered ciphertext", async () => {
    const cipher = await createCvDocumentCipher(keyring);
    const storedPayload = await cipher.encrypt("{}", "user-1", 1);
    const envelope = JSON.parse(storedPayload) as Record<string, string | number>;
    const ciphertext = String(envelope.ciphertext);
    envelope.ciphertext = `${ciphertext.startsWith("A") ? "B" : "A"}${ciphertext.slice(1)}`;

    await expect(cipher.decrypt(JSON.stringify(envelope), "user-1", 1)).rejects.toThrow(
      "CV document could not be decrypted",
    );
  });

  it("decrypts documents written with retained rotation keys", async () => {
    const oldCipher = await createCvDocumentCipher(keyring);
    const storedPayload = await oldCipher.encrypt("{}", "user-1", 1);
    const rotatedCipher = await createCvDocumentCipher({
      activeKeyId: "v2",
      keys: {
        v1: "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA",
        v2: "AQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQE",
      },
    });

    expect(encryptedCvDocumentKeyId(storedPayload)).toBe("v1");
    await expect(rotatedCipher.decrypt(storedPayload, "user-1", 1)).resolves.toBe("{}");
    expect(JSON.parse(await rotatedCipher.encrypt("{}", "user-1", 1))).toMatchObject({
      keyId: "v2",
    });
  });

  it.each([
    {},
    { profile: { displayName: "Private document content" } },
    { keyId: "v1", profile: { displayName: "Private document content" } },
  ])("rejects non-envelope key inspection without exposing the document", (plaintext) => {
    expect(() => encryptedCvDocumentKeyId(JSON.stringify(plaintext))).toThrow(
      new Error("Invalid encrypted CV document"),
    );
  });
});

describe("CV document keyring validation", () => {
  it.each([
    {} as never,
    { activeKeyId: "missing", keys: {} },
    { activeKeyId: "v1", keys: { v1: "too-short" } },
    {
      activeKeyId: "v1",
      extra: true,
      keys: { v1: "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA" },
    },
  ])("rejects an invalid keyring without exposing it", (invalidKeyring) => {
    expect(() => parseCvDocumentKeyring(invalidKeyring as never)).toThrow(
      "Invalid environment variables: CV document encryption keys",
    );
  });
});
