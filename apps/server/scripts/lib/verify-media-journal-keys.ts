import { encryptedCvDocumentKeyId, type CvDocumentCipher } from "../../src/cv-document-crypto";
import { forEachBatch } from "./for-each-batch";

export const MEDIA_JOURNAL_PREFIX = "working-cv:media-write:";

export async function verifyMediaJournalKeys({
  activeKeyId,
  cipher,
  keys,
  read,
}: {
  activeKeyId: string;
  cipher: CvDocumentCipher;
  keys: readonly { name: string }[];
  read: (name: string) => Promise<string | null>;
}) {
  await forEachBatch(keys, async ({ name }) => {
    if (!name.startsWith(MEDIA_JOURNAL_PREFIX)) throw new Error("Invalid media journal key");
    const payload = await read(name);
    if (!payload || encryptedCvDocumentKeyId(payload) !== activeKeyId) {
      throw new Error(
        "Pending media cleanup still requires an inactive key; retain previous keys until cleanup is reconciled",
      );
    }
    await cipher.decrypt(payload, `media-write:${name.slice(MEDIA_JOURNAL_PREFIX.length)}`, 1);
  });
  return keys.length;
}
