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

export function sqlString(value: string): string {
  return `'${value.replaceAll("'", "''")}'`;
}

export function rotationCompareAndSwapSql(
  target: (typeof rotationTargets)[number],
  document: RotationDocument,
  payload: string,
) {
  return `UPDATE ${target.table} SET payload = ${sqlString(payload)} WHERE ${target.identity} = ${sqlString(document.id)} AND version = ${document.version} AND payload = ${sqlString(document.payload)} RETURNING ${target.identity} AS id;`;
}

export function rotationCompareAndSwapQuery(
  target: (typeof rotationTargets)[number],
  document: RotationDocument,
  payload: string,
) {
  return {
    sql: `UPDATE ${target.table} SET payload = ? WHERE ${target.identity} = ? AND version = ? AND payload = ? RETURNING ${target.identity} AS id;`,
    params: [payload, document.id, document.version, document.payload],
  };
}

interface RotationDependencies {
  activeKeyId: string;
  cipher: {
    decrypt: (payload: string, userId: string, version: number) => Promise<string>;
    encrypt: (payload: string, userId: string, version: number) => Promise<string>;
  };
  compareAndSwap: (document: RotationDocument, payload: string) => Promise<boolean>;
  keyId: (payload: string) => string | null;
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
    if (!currentKeyId) throw new Error("A CV document is not encrypted");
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
    await Promise.all(documents.map((document) => visit(document)));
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
