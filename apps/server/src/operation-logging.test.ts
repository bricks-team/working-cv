import { afterEach, describe, expect, it, vi } from "vitest";
import { observeOperation } from "./operation-logging";

afterEach(() => vi.restoreAllMocks());

describe("operation outcome logs", () => {
  it("records the outcome and elapsed time without serializing account data", async () => {
    const log = vi.spyOn(console, "info").mockImplementation(() => undefined);
    const value = { status: "pending", userId: "private-user", payload: "private-cv" };
    expect(
      await observeOperation(
        "account.delete",
        async () => value,
        () => "pending",
      ),
    ).toBe(value);
    expect(log).toHaveBeenCalledWith({
      event: "operation",
      operation: "account.delete",
      outcome: "pending",
      durationMs: expect.any(Number),
    });
    expect(JSON.stringify(log.mock.calls)).not.toMatch(/private-user|private-cv/);
  });

  it("preserves failures without writing exception contents into logs", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const error = new Error("private-token-in-database-error");
    await expect(
      observeOperation("cv.save", async () => {
        throw error;
      }),
    ).rejects.toBe(error);
    expect(log).toHaveBeenCalledWith({
      event: "operation",
      operation: "cv.save",
      outcome: "failure",
      durationMs: expect.any(Number),
    });
    expect(JSON.stringify(log.mock.calls)).not.toContain("private-token");
  });
});
