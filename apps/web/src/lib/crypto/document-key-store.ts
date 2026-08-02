const DATABASE_NAME = "working-cv";
const STORE_NAME = "document-keys";

function openDatabase() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, 1);
    request.addEventListener("upgradeneeded", () => request.result.createObjectStore(STORE_NAME));
    request.addEventListener("success", () => resolve(request.result));
    request.addEventListener("error", () => reject(request.error));
  });
}

export async function loadDocumentKey(userId: string): Promise<CryptoKey | null> {
  if (typeof indexedDB === "undefined") return null;
  const database = await openDatabase();
  return new Promise<CryptoKey | null>((resolve, reject) => {
    const request = database
      .transaction(STORE_NAME, "readonly")
      .objectStore(STORE_NAME)
      .get(userId);
    request.addEventListener("success", () =>
      resolve((request.result as CryptoKey | undefined) ?? null),
    );
    request.addEventListener("error", () => reject(request.error));
  }).finally(() => database.close());
}

export async function saveDocumentKey(userId: string, key: CryptoKey) {
  if (typeof indexedDB === "undefined") return;
  const database = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const request = database
      .transaction(STORE_NAME, "readwrite")
      .objectStore(STORE_NAME)
      .put(key, userId);
    request.addEventListener("success", () => resolve());
    request.addEventListener("error", () => reject(request.error));
  }).finally(() => database.close());
}
