import { createCvDocumentCipher } from "./cv-document-crypto";
import { cvDocumentKeyringFromEnv, parseServerEnv, type ServerBindings } from "./env";

/** Progress can restart safely after key rotation; it never authorizes or completes a deletion. */
export function createCleanupProgress(bindings: ServerBindings, key: string) {
  const namespace = bindings.OAUTH_KV;
  if (!namespace) throw new Error("Cleanup progress storage is unavailable");
  const cipher = () => createCvDocumentCipher(cvDocumentKeyringFromEnv(parseServerEnv(bindings)));
  return {
    async get() {
      const stored = await namespace.get(key);
      if (!stored) return null;
      try {
        return await (await cipher()).decrypt(stored, key, 1);
      } catch {
        return null;
      }
    },
    async set(value: string) {
      await namespace.put(key, await (await cipher()).encrypt(value, key, 1), {
        expirationTtl: 24 * 60 * 60,
      });
    },
    delete: () => namespace.delete(key),
  };
}
