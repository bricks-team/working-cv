import { afterEach, describe, expect, it, vi } from "vitest";
import { encryptedCvDocumentKeyId } from "./cv-document-crypto";
import { createGuardedOAuthNamespace } from "./auth-storage";
import { createRuntimeMediaWriteService } from "./media-write";
import { createDocumentTestContext } from "./testing/local-d1";
import { createTestKv } from "./testing/test-kv";
import { createTestR2 } from "./testing/test-r2";
import { isActiveUser } from "./auth";

function gate() {
  let release: () => void = () => undefined;
  const promise = new Promise<void>((resolve) => {
    release = resolve;
  });
  return { promise, release };
}
const databases: Array<Awaited<ReturnType<typeof createDocumentTestContext>>> = [];
afterEach(() => {
  for (const database of databases.splice(0)) database.sqlite.close();
});
async function setup() {
  const database = await createDocumentTestContext();
  databases.push(database);
  const namespace = createTestKv();
  const values = new Map<string, string>();
  namespace.get.mockImplementation(async (key) => values.get(key) ?? null);
  const put = async (key: string, value: string) => {
    values.set(key, value);
  };
  namespace.put.mockImplementation(put);
  namespace.delete.mockImplementation(async (key) => {
    values.delete(key);
  });
  namespace.list.mockImplementation(async (options) => ({
    list_complete: true,
    cacheStatus: null,
    keys: [...values.keys()]
      .filter((name) => name.startsWith(options?.prefix ?? ""))
      .slice(0, options?.limit)
      .map((name) => ({ name })),
  }));
  const bindings = {
    ...database.context.bindings,
    OAUTH_KV: namespace,
    AVATARS: createTestR2(),
    BETTER_AUTH_SECRET: "valid-test-secret-at-least-32-characters",
    BETTER_AUTH_URL: "https://api.example.com",
    WEB_ORIGINS: "https://example.com",
    CV_DOCUMENT_ACTIVE_KEY_ID: "v1",
    CV_DOCUMENT_KEY_V1: "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA",
  };
  const active = (userId: string) => isActiveUser(bindings, userId);
  return {
    ...database,
    namespace,
    values,
    put,
    active,
    bindings,
    guarded: createGuardedOAuthNamespace(bindings, active),
  };
}

describe("OAuth KV writes during account deletion", () => {
  it.each(["grant:owner:grant-id", "token:owner:token-id"])(
    "compensates a late %s write after cleanup removed the user",
    async (key) => {
      const fixture = await setup();
      const entered = gate();
      const resume = gate();
      fixture.namespace.put.mockImplementation(async (storedKey, value) => {
        if (storedKey === key) {
          entered.release();
          await resume.promise;
        }
        await fixture.put(storedKey, value);
      });
      const writing = fixture.guarded.put(key, "private value");
      const outcome = writing.catch((error: Error) => error);
      await entered.promise;
      fixture.sqlite.exec("DELETE FROM user WHERE id='owner'");
      resume.release();
      expect(await outcome).toEqual(new Error("Account is unavailable"));
      expect(fixture.values.size).toBe(0);
    },
  );
  it("does not begin a grant or token write for an inactive owner", async () => {
    const fixture = await setup();
    fixture.sqlite.exec("UPDATE user SET deletion_requested_at=1 WHERE id='owner'");
    await expect(fixture.guarded.put("grant:owner:grant-id", "private value")).rejects.toThrow(
      "Account is unavailable",
    );
    expect(fixture.namespace.put).not.toHaveBeenCalled();
  });
  it("retains failed compensation in the encrypted journal for bounded cron cleanup", async () => {
    const fixture = await setup();
    fixture.namespace.put.mockImplementation(async (key, value) => {
      await fixture.put(key, value);
      if (key === "token:owner:token-id") fixture.sqlite.exec("DELETE FROM user WHERE id='owner'");
    });
    fixture.namespace.delete.mockRejectedValueOnce(new Error("Cleanup unavailable"));
    await expect(fixture.guarded.put("token:owner:token-id", "private value")).rejects.toThrow(
      "Cleanup unavailable",
    );
    expect(fixture.values.get("token:owner:token-id")).toBe("private value");
    const intent = [...fixture.values.entries()].find(([key]) =>
      key.startsWith("working-cv:media-write:"),
    )?.[1];
    expect(intent).toBeDefined();
    expect(encryptedCvDocumentKeyId(String(intent))).toBe("v1");
    await createRuntimeMediaWriteService(fixture.bindings, fixture.active).resume();
    expect(fixture.values.size).toBe(0);
  });
  it("passes unrelated OAuth, auth verification and cleanup keys through without an ownership lookup", async () => {
    const fixture = await setup();
    const active = vi.fn<(userId: string) => Promise<boolean>>().mockResolvedValue(false);
    const guarded = createGuardedOAuthNamespace(fixture.bindings, active);
    await Promise.all(
      [
        "verification:hashed-state",
        "client:registered",
        "working-cv:media-write:job",
        "working-cv:oauth-usage:owner:grant",
      ].map((key) => guarded.put(key, "opaque non-JSON value", { expirationTtl: 60 })),
    );
    expect(active).not.toHaveBeenCalled();
    expect(fixture.namespace.put).toHaveBeenCalledTimes(4);
    expect(await guarded.get("client:registered")).toBe("opaque non-JSON value");
  });
});
