import assert from "node:assert/strict";
import { test } from "node:test";
import { createCvDocumentCipher } from "../../src/cv-document-crypto";
import { MEDIA_JOURNAL_PREFIX, verifyMediaJournalKeys } from "./verify-media-journal-keys";

test("does not approve retiring keys still needed by unfinished media cleanup", async () => {
  const keys = {
    v1: Buffer.alloc(32, 1).toString("base64url"),
    v2: Buffer.alloc(32, 2).toString("base64url"),
  };
  const previous = await createCvDocumentCipher({ activeKeyId: "v1", keys });
  const cipher = await createCvDocumentCipher({ activeKeyId: "v2", keys });
  const name = `${MEDIA_JOURNAL_PREFIX}intent-id`;
  const plaintext = JSON.stringify({
    userId: "private-owner",
    objectKey: "avatars/private-owner",
    createdAt: new Date().toISOString(),
  });
  const previousPayload = await previous.encrypt(plaintext, "media-write:intent-id", 1);
  await assert.rejects(
    () =>
      verifyMediaJournalKeys({
        activeKeyId: "v2",
        cipher,
        entries: [{ name, payload: previousPayload }],
      }),
    /Pending media cleanup still requires an inactive key/,
  );
  const payload = await cipher.encrypt(plaintext, "media-write:intent-id", 1);
  assert.equal(
    await verifyMediaJournalKeys({ activeKeyId: "v2", cipher, entries: [{ name, payload }] }),
    1,
  );
  await assert.rejects(() =>
    verifyMediaJournalKeys({
      activeKeyId: "v2",
      cipher,
      entries: [{ name: `${MEDIA_JOURNAL_PREFIX}other-id`, payload }],
    }),
  );
});
