import { forEachBatch } from "./for-each-batch";

export interface RotationDocument {
  id: string;
  payload: string;
  userId: string;
  version: number;
}

export const rotationTargets = [
  { table: "cv_document", identity: "user_id" },
  { table: "cv_document_revision", identity: "json_array(user_id, revision)" },
  { table: "cv_variant", identity: "id" },
] as const;

interface RotationDependencies {
  activeKeyId: string;
  cipher: {
    decrypt: (payload: string, userId: string, version: number) => Promise<string>;
    encrypt: (payload: string, userId: string, version: number) => Promise<string>;
  };
  compareAndSwap: (document: RotationDocument, payload: string) => Promise<boolean>;
  keyId: (payload: string) => string;
  list: (afterId: string) => Promise<RotationDocument[]>;
  load: (id: string) => Promise<RotationDocument | null>;
  maxAttempts?: number;
}

export async function rotateCvDocuments(dependencies: RotationDependencies) {
  const { activeKeyId, cipher, compareAndSwap, keyId, list, load, maxAttempts = 5 } = dependencies;
  let conflicts = 0;
  let rotated = 0;
  let verified = 0;

  async function rotate(document: RotationDocument | null, attempt = 0): Promise<void> {
    if (!document) return;
    if (attempt >= maxAttempts)
      throw new Error("CV key rotation conflicted repeatedly; retry after writes have settled");
    const currentKeyId = keyId(document.payload);
    const plaintext = await cipher.decrypt(document.payload, document.userId, document.version);
    if (currentKeyId === activeKeyId) return;
    const payload = await cipher.encrypt(plaintext, document.userId, document.version);
    if (keyId(payload) !== activeKeyId) throw new Error("Cipher did not use the active key");
    if (await compareAndSwap(document, payload)) {
      rotated += 1;
      return;
    }
    conflicts += 1;
    await rotate(await load(document.id), attempt + 1);
  }

  async function scan(
    visit: (document: RotationDocument) => Promise<void>,
    cursor = "",
  ): Promise<void> {
    const documents = await list(cursor);
    if (documents.length === 0) return;
    await forEachBatch(documents, visit);
    const last = documents[documents.length - 1];
    if (!last || last.id <= cursor) throw new Error("CV rotation cursor did not advance");
    await scan(visit, last.id);
  }

  await scan(rotate);
  await scan(async (document) => {
    if (keyId(document.payload) !== activeKeyId) {
      throw new Error("A CV document still uses an inactive key; retain previous keys and retry");
    }
    await cipher.decrypt(document.payload, document.userId, document.version);
    verified += 1;
  });
  return { conflicts, rotated, verified };
}
