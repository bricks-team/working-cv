import { afterEach, describe, expect, it, vi } from "vitest";
import { resumePendingAccountDeletions, deleteRuntimeUserData } from "./account";
import { revokeRuntimeOAuthGrants, resumeOrphanedOAuthState } from "./oauth-connections";
import { createDocumentTestContext } from "./testing/local-d1";
import { createTestR2 } from "./testing/test-r2";
import { createTestKv } from "./testing/test-kv";

afterEach(() => vi.restoreAllMocks());

async function setup() {
  const fixture = await createDocumentTestContext();
  const kv = createTestKv();
  const values = new Map<string, string>();
  let operations = 0;
  kv.get.mockImplementation(async (key) => {
    operations++;
    return values.get(key) ?? null;
  });
  kv.put.mockImplementation(async (key, value) => {
    operations++;
    values.set(key, value);
  });
  kv.delete.mockImplementation(async (key) => {
    operations++;
    values.delete(key);
  });
  kv.list.mockImplementation(async ({ prefix = "", limit = 1000, cursor } = {}) => {
    operations++;
    const keys = [...values.keys()]
      .filter((key) => key.startsWith(prefix ?? "") && (!cursor || key > cursor))
      .sort();
    const selected = keys.slice(0, limit);
    return keys.length > limit
      ? {
          keys: selected.map((name) => ({ name })),
          list_complete: false,
          cursor: selected.at(-1) ?? "",
          cacheStatus: null,
        }
      : { keys: selected.map((name) => ({ name })), list_complete: true, cacheStatus: null };
  });
  const bindings = {
    ...fixture.context.bindings,
    OAUTH_KV: kv,
    AVATARS: createTestR2(),
    BETTER_AUTH_SECRET: "test-secret-at-least-thirty-two-characters",
    BETTER_AUTH_URL: "https://api.example.test",
    WEB_ORIGINS: "https://example.test",
    CV_DOCUMENT_ACTIVE_KEY_ID: "v1",
    CV_DOCUMENT_KEY_V1: "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA",
  };
  vi.spyOn(console, "info").mockImplementation(() => {});
  return { ...fixture, bindings, kv, values, operations: () => operations };
}

function seedPending(sqlite: Awaited<ReturnType<typeof setup>>["sqlite"], count: number) {
  const insert = sqlite.prepare(
    "INSERT INTO user(id,name,email,deletion_requested_at) VALUES (?, 'Owner', ?, 1)",
  );
  for (let index = 0; index < count; index++) {
    const id = `pending-${String(index).padStart(4, "0")}`;
    insert.run(id, `${id}@example.test`);
  }
}

describe("bounded account cleanup", () => {
  it("processes one bounded account page instead of exhausting a 600-account invocation", async () => {
    const { sqlite, binding, bindings, values, operations } = await setup();
    try {
      seedPending(sqlite, 600);
      const prepare = binding.prepare.bind(binding);
      let queries = 0;
      binding.prepare = ((sql: string) => {
        queries++;
        if (queries > 1000) throw new Error("Invocation query limit exceeded");
        return prepare(sql);
      }) as D1Database["prepare"];
      await resumePendingAccountDeletions(bindings);
      expect(
        sqlite
          .prepare("SELECT count(*) AS count FROM user WHERE deletion_requested_at IS NOT NULL")
          .get()?.count,
      ).toBe(595);
      expect(queries).toBeLessThan(25);
      expect(operations()).toBeLessThan(50);
      expect(values.get("working-cv:account-cleanup-cursor")).not.toContain("pending-");
    } finally {
      sqlite.close();
    }
  });

  it("advances beyond a failing first account and returns to retry it after the last page", async () => {
    const { sqlite, bindings, kv, values } = await setup();
    try {
      seedPending(sqlite, 6);
      const remove = kv.delete.getMockImplementation();
      if (!remove) throw new Error("Missing cleanup implementation");
      values.set("token:pending-0000:grant:token", "private");
      kv.delete.mockImplementation(async (key) => {
        if (key.startsWith("token:pending-0000:")) throw new Error("Unavailable");
        await remove(key);
      });
      await resumePendingAccountDeletions(bindings);
      expect(
        sqlite.prepare("SELECT deletion_requested_at AS at FROM user WHERE id='pending-0000'").get()
          ?.at,
      ).toBe(1);
      await resumePendingAccountDeletions(bindings);
      expect(sqlite.prepare("SELECT id FROM user WHERE id='pending-0005'").get()).toBeUndefined();
      expect(values.has("working-cv:account-cleanup-cursor")).toBe(false);
      kv.delete.mockImplementation(remove);
      await resumePendingAccountDeletions(bindings);
      expect(sqlite.prepare("SELECT id FROM user WHERE id='pending-0000'").get()).toBeUndefined();
    } finally {
      sqlite.close();
    }
  });

  it("keeps the account marker while OAuth and media pages remain", async () => {
    const { sqlite, bindings, values } = await setup();
    try {
      sqlite.exec(
        "INSERT INTO session(id,user_id,token,expires_at) VALUES ('session','owner','session-token',9999999999)",
      );
      for (let index = 0; index < 6; index++)
        values.set(`token:owner:grant:token-${index}`, "token");
      expect(await deleteRuntimeUserData(bindings, "owner")).toEqual({ status: "pending" });
      expect(
        sqlite.prepare("SELECT count(*) AS count FROM session WHERE user_id='owner'").get()?.count,
      ).toBe(0);
      expect(
        sqlite.prepare("SELECT deletion_requested_at AS at FROM user WHERE id='owner'").get()?.at,
      ).toBeTypeOf("number");
      expect([...values.keys()].filter((key) => key.startsWith("token:owner:"))).toHaveLength(1);
      bindings.AVATARS.list.mockResolvedValueOnce({
        objects: [{ key: "cv-images/owner/one" }] as R2Object[],
        truncated: true,
        cursor: "more",
        delimitedPrefixes: [],
      });
      expect(await deleteRuntimeUserData(bindings, "owner")).toEqual({ status: "pending" });
      expect(bindings.AVATARS.list).toHaveBeenCalledTimes(1);
      expect(await deleteRuntimeUserData(bindings, "owner")).toEqual({ status: "deleted" });
    } finally {
      sqlite.close();
    }
  });

  it("sweeps KV records that become visible only after their account was deleted and preserves active owners", async () => {
    const { sqlite, bindings, values } = await setup();
    try {
      expect(await deleteRuntimeUserData(bindings, "owner")).toEqual({ status: "deleted" });
      values.set("token:owner:late:token", "late token");
      values.set("grant:owner:late", "late grant");
      values.set("working-cv:oauth-usage:owner:late", "late usage");
      values.set("token:other:active:token", "active token");
      await resumeOrphanedOAuthState(bindings);
      await resumeOrphanedOAuthState(bindings);
      await resumeOrphanedOAuthState(bindings);
      expect(values.has("token:owner:late:token")).toBe(false);
      expect(values.has("grant:owner:late")).toBe(false);
      expect(values.has("working-cv:oauth-usage:owner:late")).toBe(false);
      expect(values.get("token:other:active:token")).toBe("active token");
      expect(values.get("working-cv:oauth-orphan-cursor")).not.toContain("token:");
    } finally {
      sqlite.close();
    }
  });

  it("follows an empty KV continuation page and preserves other owners' OAuth records", async () => {
    const { sqlite, bindings, kv, values } = await setup();
    try {
      values.set("token:other:grant:token", "other");
      kv.list.mockResolvedValueOnce({
        keys: [],
        list_complete: false,
        cursor: "empty-page",
        cacheStatus: null,
      });
      expect(await revokeRuntimeOAuthGrants(bindings, "owner")).toBe(false);
      expect(await revokeRuntimeOAuthGrants(bindings, "owner")).toBe(true);
      expect(kv.list).toHaveBeenNthCalledWith(2, {
        prefix: "token:owner:",
        limit: 5,
        cursor: "empty-page",
      });
      expect(values.get("token:other:grant:token")).toBe("other");
    } finally {
      sqlite.close();
    }
  });
});
