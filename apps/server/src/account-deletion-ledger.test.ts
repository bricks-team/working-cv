import { describe, expect, it } from "vitest";
import type { ServerBindings } from "./env";
import { createTestKv } from "./testing/test-kv";
import { isAccountDeletionRecorded, recordAccountDeletion } from "./account-deletion-ledger";

describe("account deletion recovery ledger", () => {
  it("stores only a hashed user identifier and deletion time for 35 days", async () => {
    const kv = createTestKv();
    const put = kv.put;
    const bindings: ServerBindings = { OAUTH_KV: kv };
    const now = new Date("2026-09-26T10:00:00.000Z");
    await recordAccountDeletion(bindings, "owner", now);
    const [key, value, options] = put.mock.calls[0] ?? [];
    expect(key).toMatch(/^working-cv:account-deletion:[a-f0-9]{64}$/);
    expect(key).not.toContain("owner");
    expect(value).toBe(now.toISOString());
    expect(options).toEqual({ expirationTtl: 3_024_000 });
  });

  it("recognizes a deleted identity even after its database row is restored", async () => {
    const records = new Map<string, string>();
    const kv = createTestKv();
    kv.put.mockImplementation(async (key: string, value: string) => {
      records.set(key, value);
    });
    kv.get.mockImplementation(async (key: string) => records.get(key) ?? null);
    const bindings: ServerBindings = { OAUTH_KV: kv };
    await recordAccountDeletion(bindings, "owner");
    expect(await isAccountDeletionRecorded(bindings, "owner")).toBe(true);
    expect(await isAccountDeletionRecorded(bindings, "different-owner")).toBe(false);
  });

  it("fails closed when the deletion ledger cannot be read", async () => {
    await expect(isAccountDeletionRecorded({}, "owner")).rejects.toThrow("unavailable");
  });
});
