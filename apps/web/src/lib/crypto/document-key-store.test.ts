import { afterEach, describe, expect, it, vi } from "vitest";
import { createDocumentKey, exportDocumentKey } from "./cv-document";
import { loadDocumentKey } from "./document-key-store";

function successfulRequest<T>(result: T) {
  return {
    addEventListener: (type: string, listener: EventListener) => {
      if (type === "success") queueMicrotask(() => listener(new Event("success")));
    },
    error: null,
    result,
  };
}

describe("document key storage", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("loads legacy string keys as extractable for one-time recovery backfill", async () => {
    const storedValue = await exportDocumentKey(await createDocumentKey());
    const readRequest = successfulRequest(storedValue);
    const database = {
      close: vi.fn(),
      transaction: () => ({ objectStore: () => ({ get: () => readRequest }) }),
    };
    vi.stubGlobal("indexedDB", { open: () => successfulRequest(database) });

    const key = await loadDocumentKey("user-1");

    expect(key?.extractable).toBe(true);
    await expect(exportDocumentKey(key as CryptoKey)).resolves.toBe(storedValue);
    expect(database.close).toHaveBeenCalledOnce();
  });
});
