import { cvDocumentImageIds, parseCvDocumentPayload } from "@working-cv/cv-document";
import type { CvDocumentCipher } from "../../src/cv-document-crypto";
import { MAX_CV_IMAGES_PER_USER } from "../../src/cv-image-lifecycle";

export const documentVerificationTargets = [
  { table: "cv_document", identity: "user_id", encrypted: true },
  { table: "cv_document_revision", identity: "json_array(user_id, revision)", encrypted: true },
  { table: "cv_variant", identity: "id", encrypted: true },
  { table: "public_cv", identity: "user_id", encrypted: false },
] as const;
export type DocumentVerificationTarget = (typeof documentVerificationTargets)[number]["table"];
export const documentVerificationPageSize = 5;

interface StoredDocument {
  id: string;
  userId: string;
  payload: string;
  version: number;
}

export async function verifyStoredDocuments({
  database,
  cipher,
  verifyImage,
  assertActive,
  target: table,
  cursor,
}: {
  database: Pick<D1Database, "prepare">;
  cipher: Pick<CvDocumentCipher, "decrypt">;
  verifyImage: (userId: string, imageId: string) => Promise<void>;
  assertActive: () => void;
  target: DocumentVerificationTarget;
  cursor: string;
}) {
  const target = documentVerificationTargets.find((entry) => entry.table === table);
  if (!target) throw new Error("Unknown document verification target");
  assertActive();
  const page = await database
    .prepare(
      "SELECT " +
        target.identity +
        " AS id, user_id AS userId, payload, version FROM " +
        target.table +
        " WHERE " +
        target.identity +
        " > ? ORDER BY " +
        target.identity +
        " LIMIT " +
        documentVerificationPageSize,
    )
    .bind(cursor)
    .all<StoredDocument>();
  if (!page.success) throw new Error("Stored document query failed");
  const checkedImages = new Set<string>();
  await page.results.reduce<Promise<void>>(async (prior, stored) => {
    await prior;
    assertActive();
    const payload = target.encrypted
      ? await cipher.decrypt(stored.payload, stored.userId, stored.version)
      : stored.payload;
    const document = parseCvDocumentPayload(payload, stored.version);
    const images = [...cvDocumentImageIds(document)];
    if (images.length > MAX_CV_IMAGES_PER_USER)
      throw new Error("Stored document exceeds the image limit");
    await images.reduce<Promise<void>>(async (priorImage, id) => {
      await priorImage;
      assertActive();
      const identity = JSON.stringify([stored.userId, id]);
      if (checkedImages.has(identity)) return;
      await verifyImage(stored.userId, id);
      checkedImages.add(identity);
    }, Promise.resolve());
  }, Promise.resolve());
  assertActive();
  const last = page.results.at(-1);
  if (last && last.id <= cursor) throw new Error("Stored document cursor did not advance");
  return {
    count: page.results.length,
    cursor: last?.id ?? cursor,
    done: page.results.length < documentVerificationPageSize,
  };
}
