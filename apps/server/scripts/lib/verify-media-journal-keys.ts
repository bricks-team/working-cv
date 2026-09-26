import { encryptedCvDocumentKeyId, type CvDocumentCipher } from "../../src/cv-document-crypto";
import { forEachBatch } from "./for-each-batch";

export const MEDIA_JOURNAL_PREFIX = "working-cv:media-write:";

export async function verifyMediaJournalKeys({
  activeKeyId,
  cipher,
  entries,
}: {
  activeKeyId: string;
  cipher: CvDocumentCipher;
  entries: readonly { name: string; payload: string }[];
}) {
  await forEachBatch(entries, async ({ name, payload }) => {
    if (!name.startsWith(MEDIA_JOURNAL_PREFIX)) throw new Error("Invalid media journal key");
    if (encryptedCvDocumentKeyId(payload) !== activeKeyId) {
      throw new Error(
        "Pending media cleanup still requires an inactive key; retain previous keys until cleanup is reconciled",
      );
    }
    await cipher.decrypt(payload, `media-write:${name.slice(MEDIA_JOURNAL_PREFIX.length)}`, 1);
  });
  return entries.length;
}
