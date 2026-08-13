import { describe, expect, it } from "vitest";
import { unwrapAccountRecoveryKey, wrapAccountRecoveryKey } from "./account-recovery";

const kek = "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
const documentKey = "AQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQE=";

describe("account recovery envelope", () => {
  it("wraps and unwraps a document key with authenticated account context", async () => {
    const envelope = await wrapAccountRecoveryKey(documentKey, "user-1", kek);

    await expect(unwrapAccountRecoveryKey(envelope, "user-1", kek)).resolves.toBe(documentKey);
    await expect(unwrapAccountRecoveryKey(envelope, "user-2", kek)).rejects.toThrow(
      "The operation failed for an operation-specific reason",
    );
  });

  it("rejects keys that are not 256-bit values", async () => {
    await expect(wrapAccountRecoveryKey("AQI=", "user-1", kek)).rejects.toThrow(
      "Document key must be a base64-encoded 256-bit key",
    );
  });

  it("derives a user-scoped version 2 wrapping key", async () => {
    const envelope = await wrapAccountRecoveryKey(documentKey, "user-1", kek, "v2");

    expect(envelope).toMatchObject({ keyId: "v2", version: 2 });
    await expect(unwrapAccountRecoveryKey(envelope, "user-1", kek)).resolves.toBe(documentKey);
    await expect(unwrapAccountRecoveryKey(envelope, "user-2", kek)).rejects.toThrow(/.+/);
  });

  it("rejects a different KEK, key identifier, and modified ciphertext", async () => {
    const envelope = await wrapAccountRecoveryKey(documentKey, "user-1", kek, "v2");
    const differentKek = "AgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgI=";

    await expect(unwrapAccountRecoveryKey(envelope, "user-1", differentKek)).rejects.toThrow(/.+/);
    await expect(
      unwrapAccountRecoveryKey({ ...envelope, keyId: "v3" }, "user-1", kek),
    ).rejects.toThrow(/.+/);
    await expect(
      unwrapAccountRecoveryKey(
        { ...envelope, ciphertext: `${envelope.ciphertext.slice(0, -2)}AA` },
        "user-1",
        kek,
      ),
    ).rejects.toThrow(/.+/);
  });
});
