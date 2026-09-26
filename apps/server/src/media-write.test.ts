import { describe, expect, it, vi } from "vitest";
import { createCvDocumentCipher } from "./cv-document-crypto";
import { createGuardedMediaBucket, createMediaWriteService } from "./media-write";
import { createTestKv } from "./testing/test-kv";
import { createTestR2 } from "./testing/test-r2";

function setup() {
  const values = new Map<string, string>();
  const journal = createTestKv();
  journal.get.mockImplementation(async (key) => values.get(key) ?? null);
  journal.put.mockImplementation(async (key, value) => {
    values.set(key, value);
  });
  journal.delete.mockImplementation(async (key) => {
    values.delete(key);
  });
  journal.list.mockImplementation(async () => ({
    list_complete: true,
    cacheStatus: null,
    keys: [...values.keys()]
      .filter((key) => key.startsWith("working-cv:media-write:"))
      .map((name) => ({ name })),
  }));
  const accountIsActive = vi.fn().mockResolvedValue(true);
  const deleteObject = vi.fn().mockResolvedValue(undefined);
  const service = createMediaWriteService({
    journal,
    cipher: createCvDocumentCipher({
      activeKeyId: "v1",
      keys: { v1: "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA" },
    }),
    shouldKeepObject: accountIsActive,
    deleteObject,
  });
  return { values, journal, accountIsActive, deleteObject, service };
}

describe("durable media cleanup", () => {
  it("advances bounded sweeps past unsettled writes and revisits them after the last page", async () => {
    const { values, journal, accountIsActive, deleteObject, service } = setup();
    const cipher = await createCvDocumentCipher({
      activeKeyId: "v1",
      keys: { v1: "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA" },
    });
    await Promise.all(
      Array.from({ length: 60 }, async (_, index) => {
        const id = String(index).padStart(3, "0");
        values.set(
          `working-cv:media-write:${id}`,
          await cipher.encrypt(
            JSON.stringify({
              userId: "owner",
              objectKey: `avatars/owner/${id}`,
              createdAt: new Date(0).toISOString(),
            }),
            `media-write:${id}`,
            1,
          ),
        );
        if (index >= 25) values.set(`working-cv:media-write-settled:${id}`, "1");
      }),
    );
    journal.list.mockImplementation(async (options) => {
      const remaining = [...values.keys()]
        .filter((name) => name.startsWith(options?.prefix ?? "") && name > (options?.cursor ?? ""))
        .sort();
      const keys = remaining.slice(0, options?.limit).map((name) => ({ name }));
      return remaining.length > keys.length
        ? { keys, list_complete: false, cursor: keys.at(-1)?.name ?? "", cacheStatus: null }
        : { keys, list_complete: true, cacheStatus: null };
    });
    accountIsActive.mockResolvedValue(false);
    await service.resume();
    expect(deleteObject).toHaveBeenCalledTimes(25);
    await service.resume();
    expect(deleteObject).toHaveBeenCalledTimes(50);
    await service.resume();
    expect(deleteObject).toHaveBeenCalledTimes(60);
    expect(deleteObject).toHaveBeenLastCalledWith("avatars/owner/059");
    expect(values.size).toBe(25);
    await service.resume();
    expect(deleteObject).toHaveBeenCalledTimes(85);
    expect(deleteObject).toHaveBeenLastCalledWith("avatars/owner/024");
  });

  it("persists an encrypted intent before writing and clears a completed active upload", async () => {
    const { values, service } = setup();
    const put = vi.fn(async () => {
      expect(values.size).toBe(1);
      expect([...values.values()].join()).not.toContain("private-owner");
      expect([...values.values()].join()).not.toContain("avatars/");
      return "saved";
    });
    expect(await service.write("private-owner", "avatars/private-owner", put)).toBe("saved");
    expect(values.size).toBe(0);
  });

  it("does not begin a write if its durable intent cannot be persisted", async () => {
    const { journal, service } = setup();
    journal.put.mockRejectedValue(new Error("unavailable"));
    const put = vi.fn();
    await expect(service.write("owner", "avatars/owner", put)).rejects.toThrow("unavailable");
    expect(put).not.toHaveBeenCalled();
  });

  it("retains failed compensation and retries after the owner row has been deleted", async () => {
    const { accountIsActive, values, deleteObject, service } = setup();
    accountIsActive.mockResolvedValue(false);
    deleteObject.mockRejectedValueOnce(new Error("temporary R2 failure"));
    await expect(service.write("owner", "avatars/owner", async () => "saved")).rejects.toThrow(
      "temporary R2 failure",
    );
    expect(values.size).toBe(2);
    await service.resume();
    expect(deleteObject).toHaveBeenCalledTimes(2);
    expect(deleteObject).toHaveBeenLastCalledWith("avatars/owner");
    expect(values.size).toBe(0);
  });

  it("keeps a running write journal when cron cleans the deleted account before its put settles", async () => {
    const { accountIsActive, values, deleteObject, service } = setup();
    let release: (value: string) => void = () => {
      throw new Error("Write was not started");
    };
    let entered: () => void = () => undefined;
    const started = new Promise<void>((resolve) => {
      entered = resolve;
    });
    const blocked = new Promise<string>((resolve) => {
      release = resolve;
    });
    const write = service.write("owner", "avatars/owner", () => {
      entered();
      return blocked;
    });
    await started;
    accountIsActive.mockResolvedValue(false);
    await service.resume();
    expect(deleteObject).toHaveBeenCalledOnce();
    expect(values.size).toBe(1);
    release("late write");
    await write;
    expect(deleteObject).toHaveBeenCalledTimes(2);
    expect(values.size).toBe(0);
  });

  it("retains the journal when a write settles after cron deletes and compensation fails", async () => {
    const { accountIsActive, values, deleteObject, service } = setup();
    let release: (value: string) => void = () => {
      throw new Error("Write was not started");
    };
    let entered: () => void = () => undefined;
    const started = new Promise<void>((resolve) => {
      entered = resolve;
    });
    const blocked = new Promise<string>((resolve) => {
      release = resolve;
    });
    const write = service.write("owner", "avatars/owner", () => {
      entered();
      return blocked;
    });
    const outcome = write.catch((error: Error) => error);
    await started;
    accountIsActive.mockResolvedValue(false);
    deleteObject
      .mockImplementationOnce(async () => {
        release("late write after cron deletion");
        await outcome;
      })
      .mockRejectedValueOnce(new Error("Compensation failed"));
    await service.resume();
    expect(await outcome).toEqual(new Error("Compensation failed"));
    expect(values.size).toBe(2);
    await service.resume();
    expect(deleteObject).toHaveBeenCalledTimes(3);
    expect(values.size).toBe(0);
  });

  it("marks rejected R2 requests as settled and preserves the original active-owner error", async () => {
    const { values, service } = setup();
    await expect(
      service.write("owner", "avatars/owner", async () => {
        throw new Error("R2 failed");
      }),
    ).rejects.toThrow("R2 failed");
    expect(values.size).toBe(0);
  });

  it("keeps cleanup work if checking account state is unavailable", async () => {
    const { accountIsActive, values, service } = setup();
    accountIsActive.mockRejectedValueOnce(new Error("D1 failed"));
    await expect(service.write("owner", "avatars/owner", async () => "saved")).rejects.toThrow(
      "D1 failed",
    );
    expect(values.size).toBe(2);
    accountIsActive.mockResolvedValue(false);
    await service.resume();
    expect(values.size).toBe(0);
  });

  it("wraps real runtime bucket writes without exposing unrelated object namespaces", async () => {
    const bucket = createTestR2();
    const journal = createTestKv();
    const guarded = createGuardedMediaBucket(
      {
        AVATARS: bucket,
        OAUTH_KV: journal,
        BETTER_AUTH_SECRET: "valid-test-secret-at-least-32-characters",
        BETTER_AUTH_URL: "https://api.example.com",
        WEB_ORIGINS: "https://example.com",
        CV_DOCUMENT_ACTIVE_KEY_ID: "v1",
        CV_DOCUMENT_KEY_V1: "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA",
      },
      async () => false,
    );
    await guarded.put("avatars/owner/00000000-0000-4000-8000-000000000000", "image");
    expect(bucket.put).toHaveBeenCalledWith(
      "avatars/owner/00000000-0000-4000-8000-000000000000",
      "image",
      undefined,
    );
    expect(bucket.delete).toHaveBeenCalledWith(
      "avatars/owner/00000000-0000-4000-8000-000000000000",
    );
    expect(journal.put).toHaveBeenCalledTimes(2);
    expect(() => guarded.put("unrelated-object", "image")).toThrow("Invalid account media key");
  });
});
