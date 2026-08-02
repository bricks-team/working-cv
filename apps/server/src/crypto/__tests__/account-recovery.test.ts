import { describe, expect, it } from "vitest";
import { unwrapAccountRecoveryKey, wrapAccountRecoveryKey } from "../account-recovery";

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
});
